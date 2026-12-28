// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Lead service
// ─────────────────────────────────────────────────────────────────────────────

import { findOrCreateLead } from "@/server/repositories/lead-repository";
import { notifyNewLead } from "@/lib/notifications";
import { logger } from "@/lib/logger";
import type { Lead } from "@prisma/client";

export async function getOrCreateLead(
  businessId: string,
  phoneNumber: string
): Promise<{ lead: Lead; isNew: boolean }> {
  const { lead, created } = await findOrCreateLead(businessId, phoneNumber);

  if (created) {
    logger.info("New lead created", { businessId, phoneNumber: lead.phoneNumber, leadId: lead.id });
    await notifyNewLead(businessId, lead.phoneNumber);
  }

  return { lead, isNew: created };
}
