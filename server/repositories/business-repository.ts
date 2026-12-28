// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Business repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import type { Business, BusinessSettings } from "@prisma/client";
import type { BusinessHours } from "@/server/types";

export async function findBusinessById(id: string): Promise<Business | null> {
  return db.business.findUnique({ where: { id } });
}

export async function findBusinessByPhoneNumber(phoneNumber: string): Promise<Business | null> {
  return db.business.findFirst({ where: { phoneNumber } });
}

export async function getBusinessSettings(businessId: string): Promise<BusinessSettings | null> {
  return db.businessSettings.findUnique({ where: { businessId } });
}

export async function upsertBusinessSettings(
  businessId: string,
  data: Partial<{
    timezone: string;
    autoResponseEnabled: boolean;
    bookingBufferMinutes: number;
    emergencyEscalationEnabled: boolean;
    missedCallSmsTemplate: string | null;
    businessHoursJson: BusinessHours;
  }>
): Promise<BusinessSettings> {
  return db.businessSettings.upsert({
    where: { businessId },
    create: { businessId, ...(data as any) },
    update: data as any,
  });
}

export async function listBusinesses(): Promise<Business[]> {
  return db.business.findMany({ orderBy: { createdAt: "asc" } });
}
