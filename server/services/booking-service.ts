// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Booking service
//
// Handles slot computation, slot selection parsing, booking attempt tracking,
// and the final appointment confirmation (calendar + DB).
// ─────────────────────────────────────────────────────────────────────────────

import { addDays } from "date-fns";
import { getCalendarAdapter, buildBookingEventTitle } from "@/lib/google-calendar";
import { getAvailableSlots, parseSlotFromSmsReply, formatSlotsForSms } from "@/lib/slot-engine";
import { listAppointmentsInRange, createAppointment } from "@/server/repositories/appointment-repository";
import { getResolvedSettings } from "@/server/services/settings-service";
import { logger } from "@/lib/logger";
import { notifyBookingConfirmed } from "@/lib/notifications";
import { db } from "@/lib/db";
import type { TimeSlot } from "@/server/types";
import type { Appointment, BookingAttempt } from "@prisma/client";

export interface GetSlotsResult {
  slots: TimeSlot[];
  smsText: string;
}

/**
 * Fetches the next two available appointment windows for a business, taking
 * existing bookings and configured buffer time into account.
 */
export async function getAvailableSlotsForBusiness(
  businessId: string
): Promise<GetSlotsResult> {
  const settings = await getResolvedSettings(businessId);
  const now = new Date();
  const rangeEnd = addDays(now, 7);

  const existingAppointments = await listAppointmentsInRange(businessId, now, rangeEnd);

  const slots = getAvailableSlots({
    businessHours: settings.businessHours,
    timezone: settings.timezone,
    existingAppointments,
    bufferMinutes: settings.bookingBufferMinutes,
    daysAhead: 3,
  });

  const smsText = formatSlotsForSms(slots);
  return { slots, smsText };
}

/**
 * Maps a customer's raw SMS reply ("1", "2", "first", etc.) to one of the
 * previously offered TimeSlots.  Returns null if the reply is not recognised.
 */
export async function processSlotSelection(
  reply: string,
  offeredSlots: TimeSlot[]
): Promise<TimeSlot | null> {
  return parseSlotFromSmsReply(reply, offeredSlots);
}

/**
 * Creates a BookingAttempt record that captures the LLM classification and
 * the slots offered to the customer during this booking cycle.
 */
export async function createBookingAttempt(
  conversationId: string,
  data: {
    serviceType?: string;
    urgency?: string;
    confidence?: number;
    classificationJson?: Record<string, unknown>;
    offeredSlots?: TimeSlot[];
  }
): Promise<BookingAttempt> {
  return db.bookingAttempt.create({
    data: {
      conversationId,
      serviceType: data.serviceType as Parameters<typeof db.bookingAttempt.create>[0]["data"]["serviceType"],
      urgency: data.urgency as Parameters<typeof db.bookingAttempt.create>[0]["data"]["urgency"],
      confidence: data.confidence,
      classificationJson: data.classificationJson as any,
      offeredSlotsJson: data.offeredSlots
        ? JSON.parse(JSON.stringify(data.offeredSlots))
        : undefined,
    },
  });
}

/**
 * Confirms a booking by:
 *  1. Creating a Google Calendar event
 *  2. Persisting the Appointment record
 *  3. Updating the BookingAttempt outcome
 *  4. Firing a booking-confirmed notification
 */
export async function confirmBooking(params: {
  businessId: string;
  leadId: string;
  conversationId: string;
  bookingAttemptId: string;
  slot: TimeSlot;
  serviceType?: string;
  customerName: string | null;
  leadPhone: string;
  businessName: string;
}): Promise<{ appointment: Appointment; calendarEventId: string }> {
  const calendar = getCalendarAdapter();

  const title = buildBookingEventTitle(
    params.customerName,
    params.serviceType ?? "plumbing",
    params.leadPhone
  );

  const calendarEvent = await calendar.createEvent({
    title,
    description: `Booking via CallCatcher\nCustomer: ${params.customerName ?? params.leadPhone}\nPhone: ${params.leadPhone}`,
    start: params.slot.startTime,
    end: params.slot.endTime,
  });

  logger.info("Calendar event created", { eventId: calendarEvent.id, title });

  const appointment = await createAppointment({
    businessId: params.businessId,
    leadId: params.leadId,
    conversationId: params.conversationId,
    bookingAttemptId: params.bookingAttemptId,
    calendarEventId: calendarEvent.id,
    startTime: params.slot.startTime,
    endTime: params.slot.endTime,
    serviceType: params.serviceType,
  });

  // Record the customer's selection and mark the attempt as confirmed
  await db.bookingAttempt.update({
    where: { id: params.bookingAttemptId },
    data: {
      selectedSlotJson: JSON.parse(JSON.stringify(params.slot)),
      outcome: "confirmed",
    },
  });

  await notifyBookingConfirmed(
    params.businessId,
    params.conversationId,
    params.customerName,
    params.slot.label
  );

  return { appointment, calendarEventId: calendarEvent.id };
}
