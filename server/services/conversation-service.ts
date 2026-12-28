// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversation service
//
// Central coordinator that processes inbound SMS messages and advances the
// conversation state machine from first contact through to a confirmed booking
// (or escalation to a human agent).
// ─────────────────────────────────────────────────────────────────────────────

import {
  findActiveConversationForLead,
  findConversationById,
  updateConversationState,
  markConversationNeedsHuman,
  createConversation,
} from "@/server/repositories/conversation-repository";
import { findBusinessByPhoneNumber } from "@/server/repositories/business-repository";
import { findLeadById } from "@/server/repositories/lead-repository";
import {
  persistAndSendSms,
  SMS_TEMPLATES,
} from "@/server/services/message-service";
import { classifyAndDecide } from "@/server/services/classification-service";
import {
  getAvailableSlotsForBusiness,
  processSlotSelection,
  createBookingAttempt,
  confirmBooking,
} from "@/server/services/booking-service";
import { getResolvedSettings, isWithinBusinessHours } from "@/server/services/settings-service";
import { isEmptyOrNonsense, normalizePhoneNumber } from "@/lib/utils";
import { logger } from "@/lib/logger";
import { db } from "@/lib/db";
import { receiveReply } from "@/server/repositories/text-back-repository";
import { notifyEscalation } from "@/lib/notifications";
import type { TwilioSmsInboundPayload } from "@/server/schemas/webhooks";
import type { TimeSlot } from "@/server/types";
import type { Conversation, Lead } from "@prisma/client";

// ─── Public entry point ───────────────────────────────────────────────────────

/**
 * Processes an inbound SMS webhook from Twilio.
 *
 * Resolves the business and lead, persists the raw message, then delegates to
 * `routeByState` which drives the conversation state machine.
 */
export async function handleInboundSms(
  payload: TwilioSmsInboundPayload
): Promise<{ handled: boolean; conversationId?: string }> {
  const result = await receiveReply(payload);
  if (!result.handled || result.duplicate || result.human || result.command || result.blocked) return result;
  // Booking mode remains available only when explicitly configured for a business.
  const conversation = result.conversationId ? await findConversationById(result.conversationId) : null;
  const business = await findBusinessByPhoneNumber(normalizePhoneNumber(payload.To));
  const lead = conversation ? await findLeadById(conversation.leadId) : null;
  if (conversation && business && lead) await routeByState(conversation, lead, business, payload.Body);
  return result;
}

// ─── State router ─────────────────────────────────────────────────────────────

type BusinessRef = { id: string; name: string; phoneNumber: string };

async function routeByState(
  conversation: Conversation,
  lead: Lead,
  business: BusinessRef,
  body: string
): Promise<void> {
  const { state } = conversation;

  switch (state) {
    case "awaiting_problem_description":
    case "awaiting_clarification":
      await handleProblemDescription(conversation, lead, business, body);
      break;

    case "awaiting_slot_selection":
      await handleSlotSelection(conversation, lead, business, body);
      break;

    case "new_missed_call":
      // Edge case: lead replies before the state has been advanced
      await updateConversationState(conversation.id, "awaiting_problem_description");
      await persistAndSendSms(
        conversation.id,
        lead.phoneNumber,
        SMS_TEMPLATES.missedCallFollowUp(business.name)
      );
      break;

    case "booked":
      // Conversation closed — log but do not auto-respond (cancel flow TBD)
      logger.info("SMS received on booked conversation", { conversationId: conversation.id });
      break;

    case "escalated":
      // Already handed off — log so a human can see the follow-up
      logger.info("SMS received on escalated conversation", { conversationId: conversation.id });
      break;

    default:
      logger.warn("SMS received in unexpected state", { state, conversationId: conversation.id });
  }
}

// ─── State handlers ───────────────────────────────────────────────────────────

/**
 * Handles messages in the `awaiting_problem_description` and
 * `awaiting_clarification` states.
 *
 * Flow:
 *  empty/nonsense → ask for clarification
 *  classifiable + high confidence → offer booking slots
 *  classifiable + low confidence → ask for clarification
 *  escalation trigger → hand off to human
 */
async function handleProblemDescription(
  conversation: Conversation,
  lead: Lead,
  business: BusinessRef,
  body: string
): Promise<void> {
  // Mark that classification is underway
  await updateConversationState(conversation.id, "awaiting_classification");

  // ── Empty / nonsense guard ───────────────────────────────────────────────
  if (isEmptyOrNonsense(body)) {
    await updateConversationState(conversation.id, "awaiting_clarification");
    await persistAndSendSms(
      conversation.id,
      lead.phoneNumber,
      SMS_TEMPLATES.clarificationNeeded()
    );
    return;
  }

  // ── Classify the request ─────────────────────────────────────────────────
  const settings = await getResolvedSettings(business.id);
  const isAfterHours = !isWithinBusinessHours(new Date(), settings.businessHours, settings.timezone);

  const decision = await classifyAndDecide({
    message: body,
    emergencyEscalationEnabled: settings.emergencyEscalationEnabled,
    isAfterHours,
  });

  const { result, shouldEscalate, escalationReason, shouldOfferSlots } = decision;

  // Create a booking attempt to capture the classification
  const bookingAttempt = await createBookingAttempt(conversation.id, {
    serviceType: result.serviceType,
    urgency: result.urgency,
    confidence: result.confidence,
    classificationJson: result as unknown as Record<string, unknown>,
  });

  // ── Escalation path ──────────────────────────────────────────────────────
  if (shouldEscalate) {
    await escalateConversation(
      conversation,
      lead,
      business,
      escalationReason ?? "Escalation triggered"
    );
    return;
  }

  // ── Clarification path (low confidence) ─────────────────────────────────
  if (!shouldOfferSlots) {
    await updateConversationState(conversation.id, "awaiting_clarification");
    await persistAndSendSms(
      conversation.id,
      lead.phoneNumber,
      SMS_TEMPLATES.clarificationNeeded()
    );
    return;
  }

  // ── Booking path (high confidence) ──────────────────────────────────────
  const { slots, smsText } = await getAvailableSlotsForBusiness(business.id);

  if (slots.length === 0) {
    logger.warn("No available slots found, escalating", { businessId: business.id });
    await escalateConversation(conversation, lead, business, "No available booking slots");
    return;
  }

  // Persist the offered slots in the booking attempt record
  await db.bookingAttempt.update({
    where: { id: bookingAttempt.id },
    data: { offeredSlotsJson: JSON.parse(JSON.stringify(slots)) },
  });

  // Store the booking attempt ID and slot data in a system message so the
  // slot-selection handler can retrieve them without additional DB queries.
  await db.message.create({
    data: {
      conversationId: conversation.id,
      direction: "outbound",
      channel: "system",
      body: `BOOKING_ATTEMPT_ID:${bookingAttempt.id}|SLOTS:${JSON.stringify(slots)}`,
    },
  });

  await updateConversationState(conversation.id, "awaiting_slot_selection");
  await persistAndSendSms(conversation.id, lead.phoneNumber, smsText);
}

/**
 * Handles messages in the `awaiting_slot_selection` state.
 *
 * Retrieves the offered slots from the system message, parses the customer's
 * reply, and either confirms the booking or prompts again.
 */
async function handleSlotSelection(
  conversation: Conversation,
  lead: Lead,
  business: BusinessRef,
  body: string
): Promise<void> {
  // ── Retrieve slot data from system message ───────────────────────────────
  const systemMsg = await db.message.findFirst({
    where: {
      conversationId: conversation.id,
      channel: "system",
      direction: "outbound",
    },
    orderBy: { createdAt: "desc" },
  });

  if (!systemMsg) {
    logger.error("No system message with slots found", { conversationId: conversation.id });
    await escalateConversation(
      conversation,
      lead,
      business,
      "Booking state lost — missing slot data"
    );
    return;
  }

  // ── Parse booking attempt ID and offered slots ───────────────────────────
  const match = systemMsg.body.match(/BOOKING_ATTEMPT_ID:([^|]+)\|SLOTS:(.+)/);
  if (!match) {
    await escalateConversation(conversation, lead, business, "Could not parse slot data");
    return;
  }

  const bookingAttemptId = match[1]!;
  let offeredSlots: TimeSlot[];

  try {
    const parsed = JSON.parse(match[2]!) as Array<{
      startTime: string;
      endTime: string;
      label: string;
    }>;
    offeredSlots = parsed.map((s) => ({
      startTime: new Date(s.startTime),
      endTime: new Date(s.endTime),
      label: s.label,
    }));
  } catch {
    await escalateConversation(conversation, lead, business, "Could not parse slot data");
    return;
  }

  // ── Match reply to a slot ────────────────────────────────────────────────
  const selectedSlot = await processSlotSelection(body, offeredSlots);

  if (!selectedSlot) {
    // Reply not understood — prompt the customer to try again
    await persistAndSendSms(
      conversation.id,
      lead.phoneNumber,
      SMS_TEMPLATES.slotNotUnderstood()
    );
    return;
  }

  // ── Confirm the booking ──────────────────────────────────────────────────
  try {
    const { appointment } = await confirmBooking({
      businessId: business.id,
      leadId: lead.id,
      conversationId: conversation.id,
      bookingAttemptId,
      slot: selectedSlot,
      customerName: lead.name,
      leadPhone: lead.phoneNumber,
      businessName: business.name,
    });

    await updateConversationState(conversation.id, "booked");
    await persistAndSendSms(
      conversation.id,
      lead.phoneNumber,
      SMS_TEMPLATES.bookingConfirmed(selectedSlot.label, business.name)
    );

    logger.info("Booking confirmed", {
      appointmentId: appointment.id,
      conversationId: conversation.id,
      slot: selectedSlot.label,
    });
  } catch (error) {
    logger.error("Booking confirmation failed", {
      error: String(error),
      conversationId: conversation.id,
    });
    await escalateConversation(conversation, lead, business, "Booking system error");
  }
}

// ─── Escalation helper ────────────────────────────────────────────────────────

/**
 * Marks the conversation as escalated, creates an EscalationEvent record,
 * sends the customer a hold message, and fires the internal escalation
 * notification so the team can follow up.
 */
async function escalateConversation(
  conversation: Conversation,
  lead: Lead,
  business: BusinessRef,
  reason: string
): Promise<void> {
  await markConversationNeedsHuman(conversation.id);

  await db.escalationEvent.create({
    data: {
      conversationId: conversation.id,
      reason: "low_confidence",
      metadataJson: { reason },
    },
  });

  await persistAndSendSms(
    conversation.id,
    lead.phoneNumber,
    SMS_TEMPLATES.escalationNotice()
  );

  await notifyEscalation(business.id, conversation.id, reason);

  logger.info("Conversation escalated", { conversationId: conversation.id, reason });
}
