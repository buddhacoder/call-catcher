// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Slot engine
//
// Computes available appointment windows based on business hours, existing
// appointments, and configurable buffer / duration settings.
// ─────────────────────────────────────────────────────────────────────────────

import {
  addMinutes,
  addDays,
  format,
  isBefore,
  isAfter,
} from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import type {
  BusinessHours,
  DayHours,
  SlotEngineInput,
  TimeSlot,
} from "@/server/types";

// ─── Internal helpers ─────────────────────────────────────────────────────────

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

type DayName = (typeof DAY_NAMES)[number];

function getDayName(date: Date): DayName {
  return DAY_NAMES[date.getDay()] as DayName;
}

function parseTime(timeStr: string): { hours: number; minutes: number } {
  const [h, m] = timeStr.split(":").map(Number);
  return { hours: h ?? 0, minutes: m ?? 0 };
}

/**
 * Builds a UTC Date that represents `hours:minutes` on the given `date`
 * as interpreted in `timezone`.
 */
function createSlotInTimezone(
  date: Date,
  hours: number,
  minutes: number,
  timezone: string
): Date {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hStr = String(hours).padStart(2, "0");
  const mStr = String(minutes).padStart(2, "0");
  // Build an ISO-like string that date-fns-tz can interpret as local time
  const localStr = `${year}-${month}-${day}T${hStr}:${mStr}:00`;
  return fromZonedTime(localStr, timezone);
}

/**
 * Returns true if a proposed slot (after applying a courtesy buffer on both
 * sides) overlaps with any existing appointment.
 */
function slotOverlapsExisting(
  slotStart: Date,
  slotEnd: Date,
  existing: Array<{ startTime: Date; endTime: Date }>,
  bufferMinutes: number
): boolean {
  const bufferedStart = addMinutes(slotStart, -bufferMinutes);
  const bufferedEnd = addMinutes(slotEnd, bufferMinutes);

  return existing.some(
    (appt) =>
      isBefore(bufferedStart, appt.endTime) &&
      isAfter(bufferedEnd, appt.startTime)
  );
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Returns up to two available appointment slots.
 *
 * Strategy: walk forward day-by-day (up to `daysAhead * 3` calendar days to
 * account for closed days) and emit slots at 2-hour intervals within business
 * hours until two non-conflicting, future slots are found.
 */
export function getAvailableSlots(input: SlotEngineInput): TimeSlot[] {
  const {
    businessHours,
    timezone,
    existingAppointments,
    bufferMinutes,
    daysAhead = 3,
    appointmentDurationMinutes = 60,
  } = input;

  const now = new Date();
  const slots: TimeSlot[] = [];

  let dayOffset = 0;
  let daysChecked = 0;
  const maxDaysToSearch = daysAhead * 3; // cast wider net in case of closed days

  while (slots.length < 2 && daysChecked < maxDaysToSearch) {
    dayOffset++;
    daysChecked++;

    const candidateDate = addDays(now, dayOffset);
    // Interpret the candidate date in the business timezone
    const zonedDate = toZonedTime(candidateDate, timezone);
    const dayName = getDayName(zonedDate) as keyof BusinessHours;
    const dayHours = businessHours[dayName] as DayHours;

    if (!dayHours.open) continue;

    const { hours: openH, minutes: openM } = parseTime(dayHours.openTime);
    const { hours: closeH, minutes: closeM } = parseTime(dayHours.closeTime);

    let slotHour = openH;
    let slotMinute = openM;

    // Walk through the day in 2-hour increments
    while (true) {
      const slotStart = createSlotInTimezone(
        zonedDate,
        slotHour,
        slotMinute,
        timezone
      );
      const slotEnd = addMinutes(slotStart, appointmentDurationMinutes);
      const slotEndZoned = toZonedTime(slotEnd, timezone);

      // Stop if the slot would run past closing time
      if (
        slotEndZoned.getHours() > closeH ||
        (slotEndZoned.getHours() === closeH &&
          slotEndZoned.getMinutes() > closeM)
      ) {
        break;
      }

      // Skip slots that are too soon (must be strictly in the future + buffer)
      if (isBefore(slotStart, addMinutes(now, bufferMinutes))) {
        slotHour += 2;
        if (slotHour >= closeH) break;
        continue;
      }

      // Skip slots that conflict with existing appointments
      if (
        !slotOverlapsExisting(
          slotStart,
          slotEnd,
          existingAppointments,
          bufferMinutes
        )
      ) {
        slots.push({
          startTime: slotStart,
          endTime: slotEnd,
          label: formatSlotLabel(slotStart, timezone),
        });

        if (slots.length >= 2) break;
      }

      slotHour += 2;
      if (slotHour >= closeH) break;
    }
  }

  return slots;
}

/** Formats a UTC Date into a human-friendly slot label in the given timezone. */
function formatSlotLabel(date: Date, timezone: string): string {
  const zonedDate = toZonedTime(date, timezone);
  const dayOfWeek = format(zonedDate, "EEEE");
  const monthDay = format(zonedDate, "MMM d");
  const time = format(zonedDate, "h:mm a");
  return `${dayOfWeek}, ${monthDay} at ${time}`;
}

// ─── SMS parsing helpers ──────────────────────────────────────────────────────

/**
 * Maps a customer's SMS reply ("1", "2", "first", "a", "b", etc.) to one of
 * the offered slots.  Returns `null` if the reply is not recognised.
 */
export function parseSlotFromSmsReply(
  reply: string,
  offeredSlots: TimeSlot[]
): TimeSlot | null {
  const trimmed = reply.trim().toLowerCase();

  if (
    trimmed === "1" ||
    trimmed === "option 1" ||
    trimmed === "first" ||
    trimmed === "a"
  ) {
    return offeredSlots[0] ?? null;
  }

  if (
    trimmed === "2" ||
    trimmed === "option 2" ||
    trimmed === "second" ||
    trimmed === "b"
  ) {
    return offeredSlots[1] ?? null;
  }

  return null;
}

/**
 * Builds the SMS body that presents available slots to the customer.
 */
export function formatSlotsForSms(slots: TimeSlot[]): string {
  if (slots.length === 0) {
    return "No available slots found.";
  }

  const lines = slots.map((slot, i) => `${i + 1}. ${slot.label}`);
  return (
    `We have these available times:\n` +
    lines.join("\n") +
    `\n\nReply with 1 or 2 to confirm your appointment.`
  );
}

// ─── Default business hours ───────────────────────────────────────────────────

/** Standard Mon–Fri 8am–6pm schedule; Sat/Sun closed. Used as the seed default. */
export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  monday: { open: true, openTime: "08:00", closeTime: "18:00" },
  tuesday: { open: true, openTime: "08:00", closeTime: "18:00" },
  wednesday: { open: true, openTime: "08:00", closeTime: "18:00" },
  thursday: { open: true, openTime: "08:00", closeTime: "18:00" },
  friday: { open: true, openTime: "08:00", closeTime: "18:00" },
  saturday: { open: false, openTime: "09:00", closeTime: "14:00" },
  sunday: { open: false, openTime: "09:00", closeTime: "12:00" },
};
