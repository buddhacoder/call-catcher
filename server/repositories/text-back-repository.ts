import { db } from "@/lib/db";
import { isMissedCall, mapTwilioCallStatus } from "@/lib/twilio";
import { normalizePhoneNumber } from "@/lib/utils";
import { acceptsDeliveryUpdate, canTextBack, openingText, optOutCommand } from "@/lib/text-back-policy";
import type { CallStatus, Prisma } from "@prisma/client";
import type { TwilioCallStatusPayload, TwilioSmsInboundPayload } from "@/server/schemas/webhooks";

async function lockCaller(tx: Prisma.TransactionClient, businessId: string, phone: string) {
  // Serialize lead/conversation creation and consent changes without a new queue service.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${businessId + ":" + phone}, 0))`;
}

export async function recordCallAndQueue(payload: TwilioCallStatusPayload, voicemailReached = false): Promise<{ handled: boolean; conversationId?: string; messageId?: string }> {
  if (payload.Direction !== "inbound") return { handled: true };
  const to = normalizePhoneNumber(payload.To);
  const from = normalizePhoneNumber(payload.From);
  if (!/^\+[1-9]\d{7,14}$/.test(from)) return { handled: true };

  return db.$transaction(async tx => {
    const business = await tx.business.findFirst({ where: { phoneNumber: to }, include: { settings: true } });
    if (!business) return { handled: false };
    await lockCaller(tx, business.id, from);
    let lead = await tx.lead.findFirst({ where: { businessId: business.id, phoneNumber: from } });
    if (!lead) lead = await tx.lead.create({ data: { businessId: business.id, phoneNumber: from } });

    const existing = await tx.call.findUnique({ where: { twilioCallSid: payload.CallSid } });
    if (existing && (existing.businessId !== business.id || existing.leadId !== lead.id)) throw new Error("CALL_IDENTITY_MISMATCH");
    const missed = voicemailReached || isMissedCall(payload.CallStatus) || existing?.wasMissed === true;
    const duration = payload.Duration ?? payload.CallDuration;
    const seconds = duration && /^\d+$/.test(String(duration)) ? Number(duration) : undefined;
    await tx.call.upsert({
      where: { twilioCallSid: payload.CallSid },
      create: { businessId: business.id, leadId: lead.id, twilioCallSid: payload.CallSid, direction: "inbound", status: mapTwilioCallStatus(payload.CallStatus) as CallStatus, wasMissed: missed, duration: seconds },
      update: { status: mapTwilioCallStatus(payload.CallStatus) as CallStatus, wasMissed: missed, ...(seconds !== undefined ? { duration: seconds } : {}) },
    });
    if (!missed || lead.status === "do_not_contact" || !business.settings?.autoResponseEnabled || !canTextBack(from)) return { handled: true };

    const key = `missed:${payload.CallSid}`;
    const queued = await tx.message.findUnique({ where: { idempotencyKey: key } });
    if (queued) return { handled: true, conversationId: queued.conversationId, messageId: queued.id };
    let conversation = await tx.conversation.findFirst({
      where: { businessId: business.id, leadId: lead.id, state: { notIn: ["booked", "closed_no_response"] } }, orderBy: { updatedAt: "desc" },
    });
    if (!conversation) conversation = await tx.conversation.create({ data: { businessId: business.id, leadId: lead.id } });
    const message = await tx.message.create({ data: {
      conversationId: conversation.id, direction: "outbound", channel: "sms", idempotencyKey: key,
      body: openingText(business.name, business.settings.missedCallSmsTemplate), deliveryStatus: "pending",
    } });
    return { handled: true, conversationId: conversation.id, messageId: message.id };
  }, { maxWait: 3000, timeout: 5000 });
}

export async function claimTextBack(messageId: string) {
  return db.$transaction(async tx => {
    const message = await tx.message.findUnique({ where: { id: messageId }, include: { conversation: { include: { lead: true, business: { include: { settings: true } } } } } });
    if (!message || !message.idempotencyKey?.startsWith("missed:") || !["pending", "retryable"].includes(message.deliveryStatus ?? "")) return null;
    const { lead, business } = message.conversation;
    await lockCaller(tx, business.id, lead.phoneNumber);
    // Read consent again after acquiring the same lock used by STOP handling.
    const consent = await tx.lead.findUniqueOrThrow({ where: { id: lead.id } });
    if (consent.status === "do_not_contact" || !business.settings?.autoResponseEnabled) {
      await tx.message.updateMany({ where: { id: messageId, deliveryStatus: { in: ["pending", "retryable"] } }, data: { deliveryStatus: "suppressed" } });
      return null;
    }
    if (!canTextBack(lead.phoneNumber)) return null;
    if (message.createdAt.getTime() < Date.now() - 24 * 3600_000) {
      await tx.message.updateMany({ where: { id: messageId, deliveryStatus: { in: ["pending", "retryable"] } }, data: { deliveryStatus: "rejected", providerErrorCode: "EXPIRED" } });
      return null;
    }
    const claim = await tx.message.updateMany({
      where: { id: messageId, deliveryStatus: { in: ["pending", "retryable"] }, sendAttempts: { lt: 3 }, OR: [{ retryAfter: null }, { retryAfter: { lte: new Date() } }] },
      data: { deliveryStatus: "dispatching", sendAttempts: { increment: 1 }, lastAttemptAt: new Date(), retryAfter: null },
    });
    return claim.count ? { ...message, sendAttempts: message.sendAttempts + 1 } : null;
  }, { maxWait: 3000, timeout: 5000 });
}

export async function finishTextBack(messageId: string, result: { success: boolean; messageSid?: string; status?: string; errorCode?: string; retryable?: boolean; ambiguous?: boolean }, attempts: number) {
  return db.$transaction(async tx => {
    const current = await tx.message.findUniqueOrThrow({ where: { id: messageId }, include: { conversation: { include: { lead: true } } } });
    // Keep caller-before-message lock order consistent with claim and STOP handling.
    await lockCaller(tx, current.conversation.businessId, current.conversation.lead.phoneNumber);
    const status = result.success ? result.status ?? "accepted" : result.ambiguous ? "unknown" : result.retryable && attempts < 3 ? "retryable" : "rejected";
    // A callback may have already established delivery; never overwrite it with acceptance.
    const updated = await tx.message.updateMany({ where: { id: messageId, deliveryStatus: "dispatching" }, data: {
      deliveryStatus: status, twilioMessageSid: result.messageSid, providerErrorCode: result.errorCode ?? null,
      retryAfter: status === "retryable" ? new Date(Date.now() + 60_000) : null,
    } });
    if (result.errorCode === "21610") {
      await tx.lead.update({ where: { id: current.conversation.leadId }, data: { status: "do_not_contact" } });
      await tx.message.updateMany({ where: { conversation: { businessId: current.conversation.businessId, leadId: current.conversation.leadId }, deliveryStatus: { in: ["pending", "retryable"] } }, data: { deliveryStatus: "suppressed" } });
    }
    if (result.success && updated.count) {
      const message = await tx.message.findUniqueOrThrow({ where: { id: messageId } });
      await tx.conversation.updateMany({ where: { id: message.conversationId, state: "new_missed_call" }, data: { state: "awaiting_problem_description", lastMessageAt: new Date() } });
    }
  });
}

export async function recordDelivery(messageId: string, sid: string, status: string, errorCode?: string) {
  return db.$transaction(async tx => {
    const current = await tx.message.findUnique({ where: { id: messageId }, include: { conversation: { include: { lead: true } } } });
    if (!current) return false;
    await lockCaller(tx, current.conversation.businessId, current.conversation.lead.phoneNumber);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"delivery:" + messageId}, 0))`;
    const message = await tx.message.findUnique({ where: { id: messageId } });
    if (!message || message.direction !== "outbound" || (message.twilioMessageSid && message.twilioMessageSid !== sid)) return false;
    if (!acceptsDeliveryUpdate(message.deliveryStatus, status)) return true;
    await tx.message.update({ where: { id: messageId }, data: { twilioMessageSid: sid, deliveryStatus: status, providerErrorCode: errorCode ?? null, retryAfter: null } });
    if (errorCode === "21610") {
      await tx.lead.update({ where: { id: current.conversation.leadId }, data: { status: "do_not_contact" } });
      await tx.message.updateMany({ where: { conversation: { businessId: current.conversation.businessId, leadId: current.conversation.leadId }, deliveryStatus: { in: ["pending", "retryable"] } }, data: { deliveryStatus: "suppressed" } });
    }
    if (["accepted", "queued", "sending", "sent", "delivered", "read"].includes(status)) {
      await tx.conversation.updateMany({ where: { id: message.conversationId, state: "new_missed_call" }, data: { state: "awaiting_problem_description", lastMessageAt: new Date() } });
    }
    return true;
  });
}

export async function receiveReply(payload: TwilioSmsInboundPayload) {
  const from = normalizePhoneNumber(payload.From), to = normalizePhoneNumber(payload.To);
  return db.$transaction(async tx => {
    const business = await tx.business.findFirst({ where: { phoneNumber: to }, include: { settings: true } });
    if (!business) return { handled: false };
    await lockCaller(tx, business.id, from);
    const key = `inbound:${payload.MessageSid}`;
    const duplicate = await tx.message.findFirst({ where: { OR: [{ idempotencyKey: key }, { twilioMessageSid: payload.MessageSid }] } });
    if (duplicate) return { handled: true, conversationId: duplicate.conversationId, duplicate: true };
    let lead = await tx.lead.findFirst({ where: { businessId: business.id, phoneNumber: from } });
    if (!lead) lead = await tx.lead.create({ data: { businessId: business.id, phoneNumber: from } });
    let conversation = await tx.conversation.findFirst({ where: { businessId: business.id, leadId: lead.id }, orderBy: { updatedAt: "desc" } });
    if (!conversation) conversation = await tx.conversation.create({ data: { businessId: business.id, leadId: lead.id } });
    const command = optOutCommand(payload.Body, typeof payload.OptOutType === "string" ? payload.OptOutType : undefined);
    if (command === "stop" || command === "start") {
      await tx.lead.update({ where: { id: lead.id }, data: { status: command === "stop" ? "do_not_contact" : "active" } });
      if (command === "stop") await tx.message.updateMany({
        where: { conversation: { businessId: business.id, leadId: lead.id }, deliveryStatus: { in: ["pending", "retryable"] } }, data: { deliveryStatus: "suppressed" },
      });
    }
    await tx.message.create({ data: { conversationId: conversation.id, direction: "inbound", body: payload.Body, twilioMessageSid: payload.MessageSid, idempotencyKey: key, deliveryStatus: "received" } });
    const human = business.settings?.replyMode !== "booking";
    await tx.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date(), ...(human && !command ? { needsHuman: true, state: "escalated" } : {}) } });
    return { handled: true, conversationId: conversation.id, command, human, blocked: lead.status === "do_not_contact" && command !== "start" };
  }, { maxWait: 3000, timeout: 5000 });
}

export async function pendingTextBacks() {
  return db.message.findMany({ where: {
    idempotencyKey: { startsWith: "missed:" }, deliveryStatus: { in: ["pending", "retryable"] },
    sendAttempts: { lt: 3 },
    OR: [{ retryAfter: null }, { retryAfter: { lte: new Date() } }],
  }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 10 });
}
