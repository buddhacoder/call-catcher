// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Appointment repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import type { Appointment, AppointmentStatus, Lead } from "@prisma/client";

export async function createAppointment(data: {
  businessId: string;
  leadId: string;
  conversationId: string;
  bookingAttemptId?: string;
  calendarEventId?: string;
  startTime: Date;
  endTime: Date;
  serviceType?: string;
  notes?: string;
}): Promise<Appointment> {
  return db.appointment.create({ data: data as Parameters<typeof db.appointment.create>[0]["data"] });
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<Appointment> {
  return db.appointment.update({ where: { id }, data: { status } });
}

export async function listUpcomingAppointments(
  businessId: string,
  limit = 20
): Promise<Array<Appointment & { lead: Lead }>> {
  return db.appointment.findMany({
    where: {
      businessId,
      startTime: { gte: new Date() },
      status: { notIn: ["cancelled"] },
    },
    orderBy: { startTime: "asc" },
    take: limit,
    include: { lead: true },
  });
}

export async function listAppointmentsInRange(
  businessId: string,
  start: Date,
  end: Date
): Promise<Array<{ startTime: Date; endTime: Date }>> {
  return db.appointment.findMany({
    where: {
      businessId,
      startTime: { gte: start },
      endTime: { lte: end },
      status: { notIn: ["cancelled"] },
    },
    select: { startTime: true, endTime: true },
  });
}

export async function countBookingsMade(businessId: string): Promise<number> {
  return db.appointment.count({
    where: { businessId, status: { in: ["scheduled", "confirmed", "completed"] } },
  });
}
