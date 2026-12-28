// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Zod schemas for appointment operations
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const ServiceTypeSchema = z.enum([
  "leak",
  "clog",
  "water_heater",
  "sewer",
  "install",
  "other",
]);

export const AppointmentStatusSchema = z.enum([
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);

export const BookingOutcomeSchema = z.enum([
  "confirmed",
  "failed",
  "cancelled",
  "no_show",
]);

// ─── Offered time slot (used inside offeredSlotsJson / selectedSlotJson) ──────

export const TimeSlotSchema = z.object({
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  /** Human-readable label presented to the lead, e.g. "Monday, Mar 20 at 9:00 AM" */
  label: z.string(),
});

// ─── Create appointment ───────────────────────────────────────────────────────

export const CreateAppointmentSchema = z
  .object({
    businessId: z.string().cuid(),
    leadId: z.string().cuid(),
    conversationId: z.string().cuid(),
    bookingAttemptId: z.string().cuid().optional(),
    calendarEventId: z.string().optional(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    serviceType: ServiceTypeSchema.optional(),
    notes: z
      .string()
      .max(2000, "Notes must not exceed 2000 characters")
      .optional(),
    status: AppointmentStatusSchema.default("scheduled"),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "endTime must be after startTime",
    path: ["endTime"],
  });

// ─── Update appointment status ────────────────────────────────────────────────

export const UpdateAppointmentStatusSchema = z.object({
  appointmentId: z.string().cuid(),
  status: AppointmentStatusSchema,
  /** Optional notes to append when cancelling or marking no-show */
  notes: z.string().max(2000).optional(),
});

// ─── Record a booking attempt ─────────────────────────────────────────────────

export const CreateBookingAttemptSchema = z.object({
  conversationId: z.string().cuid(),
  serviceType: ServiceTypeSchema.optional(),
  urgency: z.enum(["emergency", "urgent", "routine"]).optional(),
  confidence: z.number().min(0).max(1).optional(),
  classificationJson: z.record(z.string(), z.unknown()).optional(),
  offeredSlotsJson: z.array(TimeSlotSchema).optional(),
  selectedSlotJson: TimeSlotSchema.optional(),
  outcome: BookingOutcomeSchema.optional(),
  failureReason: z.string().max(500).optional(),
});

// ─── Update booking attempt outcome ──────────────────────────────────────────

export const UpdateBookingAttemptSchema = z.object({
  bookingAttemptId: z.string().cuid(),
  selectedSlotJson: TimeSlotSchema.optional(),
  outcome: BookingOutcomeSchema.optional(),
  failureReason: z.string().max(500).optional(),
});

// ─── Appointment list/filter query ───────────────────────────────────────────

export const AppointmentListQuerySchema = z.object({
  businessId: z.string().cuid(),
  status: AppointmentStatusSchema.optional(),
  /** ISO date string — only return appointments starting on or after this date */
  fromDate: z.coerce.date().optional(),
  /** ISO date string — only return appointments starting on or before this date */
  toDate: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

// ─── Derived TypeScript types ─────────────────────────────────────────────────

export type TimeSlotInput = z.infer<typeof TimeSlotSchema>;
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>;
export type UpdateAppointmentStatusInput = z.infer<typeof UpdateAppointmentStatusSchema>;
export type CreateBookingAttemptInput = z.infer<typeof CreateBookingAttemptSchema>;
export type UpdateBookingAttemptInput = z.infer<typeof UpdateBookingAttemptSchema>;
export type AppointmentListQuery = z.infer<typeof AppointmentListQuerySchema>;
