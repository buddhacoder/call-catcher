// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Message service
// ─────────────────────────────────────────────────────────────────────────────

import { createMessage } from "@/server/repositories/message-repository";
import { sendSms } from "@/lib/twilio";
import { logger } from "@/lib/logger";
import type { Message } from "@prisma/client";

/**
 * Sends an outbound SMS via Twilio and persists the message record regardless
 * of whether the send succeeds, so the conversation log is always complete.
 */
export async function persistAndSendSms(
  conversationId: string,
  toPhoneNumber: string,
  body: string,
  fromPhoneNumber?: string
): Promise<{ message: Message; sent: boolean; messageSid?: string }> {
  const { success, messageSid, errorCode, status, ambiguous } = await sendSms(toPhoneNumber, body, fromPhoneNumber);

  if (!success) {
    logger.error("Failed to send SMS", { conversationId, errorCode });
  }

  const message = await createMessage({
    conversationId,
    direction: "outbound",
    channel: "sms",
    body,
    twilioMessageSid: messageSid,
    deliveryStatus: success ? status ?? "accepted" : ambiguous ? "unknown" : "rejected",
    providerErrorCode: errorCode,
  });

  return { message, sent: success, messageSid };
}

/**
 * Persists an inbound SMS message received from a customer.
 */
export async function persistInboundSms(
  conversationId: string,
  body: string,
  twilioMessageSid?: string,
  aiTags?: Record<string, unknown>
): Promise<Message> {
  return createMessage({
    conversationId,
    direction: "inbound",
    channel: "sms",
    body,
    twilioMessageSid,
    aiTagsJson: aiTags,
  });
}

// ─── SMS copy templates ───────────────────────────────────────────────────────

export const SMS_TEMPLATES = {
  missedCallFollowUp: (businessName: string): string =>
    `Hi, you just called ${businessName} and we are currently unavailable. How can our team help you today?`,

  confirmationReceived: (): string =>
    `Got it! Let me find some available times for you.`,

  clarificationNeeded: (): string =>
    `Thanks for reaching out! Could you describe your plumbing issue in a bit more detail so we can help?`,

  offerSlots: (slot1: string, slot2: string): string =>
    `We have these times available:\n1. ${slot1}\n2. ${slot2}\n\nReply 1 or 2 to confirm your appointment.`,

  bookingConfirmed: (slot: string, businessName: string): string =>
    `Your appointment is confirmed for ${slot} with ${businessName}. We'll see you then! Reply CANCEL to cancel.`,

  escalationNotice: (): string =>
    `Thanks for your patience — one of our team members will reach out to you shortly to assist.`,

  slotNotUnderstood: (): string =>
    `Sorry, I didn't catch that. Please reply 1 or 2 to choose your appointment time.`,
} as const;
