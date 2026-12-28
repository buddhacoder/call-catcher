// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Lead repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import { normalizePhoneNumber } from "@/lib/utils";
import type { Lead } from "@prisma/client";
import { LeadStatus } from "@prisma/client";

export async function findLeadByPhone(businessId: string, phoneNumber: string): Promise<Lead | null> {
  return db.lead.findFirst({
    where: { businessId, phoneNumber: normalizePhoneNumber(phoneNumber) },
  });
}

export async function findLeadById(id: string): Promise<Lead | null> {
  return db.lead.findUnique({ where: { id } });
}

export async function findOrCreateLead(
  businessId: string,
  phoneNumber: string
): Promise<{ lead: Lead; created: boolean }> {
  const normalized = normalizePhoneNumber(phoneNumber);
  const existing = await findLeadByPhone(businessId, normalized);
  if (existing) return { lead: existing, created: false };

  const lead = await db.lead.create({
    data: { businessId, phoneNumber: normalized, status: LeadStatus.active },
  });
  return { lead, created: true };
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<Lead> {
  return db.lead.update({ where: { id }, data: { status } });
}

export async function updateLeadName(id: string, name: string): Promise<Lead> {
  return db.lead.update({ where: { id }, data: { name } });
}

export async function listLeads(businessId: string, limit = 50, offset = 0): Promise<Lead[]> {
  return db.lead.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: offset,
  });
}
