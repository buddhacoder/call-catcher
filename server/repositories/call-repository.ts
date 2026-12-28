// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Call repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import type { Call, CallDirection, CallStatus } from "@prisma/client";
import { startOfDay, endOfDay } from "date-fns";

export async function createCall(data: {
  businessId: string;
  leadId: string;
  twilioCallSid: string;
  direction: CallDirection;
  status: CallStatus;
  wasMissed: boolean;
  duration?: number;
  voicemailUrl?: string;
}): Promise<Call> {
  return db.call.create({ data });
}

export async function findCallBySid(twilioCallSid: string): Promise<Call | null> {
  return db.call.findUnique({ where: { twilioCallSid } });
}

export async function updateCallStatus(
  twilioCallSid: string,
  status: CallStatus,
  wasMissed: boolean,
  duration?: number
): Promise<Call | null> {
  const call = await findCallBySid(twilioCallSid);
  if (!call) return null;
  return db.call.update({
    where: { twilioCallSid },
    data: { status, wasMissed, ...(duration !== undefined && { duration }) },
  });
}

export async function countMissedCallsToday(businessId: string): Promise<number> {
  const now = new Date();
  return db.call.count({
    where: {
      businessId,
      wasMissed: true,
      createdAt: { gte: startOfDay(now), lte: endOfDay(now) },
    },
  });
}

export async function listCallsForLead(leadId: string): Promise<Call[]> {
  return db.call.findMany({
    where: { leadId },
    orderBy: { createdAt: "desc" },
  });
}
