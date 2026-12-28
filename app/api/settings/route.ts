import { currentOwnerId } from "@/lib/owner";
import { NextRequest, NextResponse } from "next/server";
import { getBusinessSettings, upsertBusinessSettings } from "@/server/repositories/business-repository";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { z } from "zod";

async function getOwnedBusinessId(ownerId: string): Promise<string | null> {
  const business = await db.business.findFirst({ where: { userId: ownerId }, orderBy: { createdAt: "asc" } });
  return business?.id ?? null;
}

export async function GET(): Promise<NextResponse> {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const businessId = await getOwnedBusinessId(ownerId);
    if (!businessId) return NextResponse.json({ error: "No business found" }, { status: 404 });
    const settings = await getBusinessSettings(businessId);
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    logger.error("Failed to get settings", {});
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

const UpdateSettingsSchema = z.object({
  timezone: z.string().optional(),
  autoResponseEnabled: z.boolean().optional(),
  bookingBufferMinutes: z.number().min(0).max(480).optional(),
  emergencyEscalationEnabled: z.boolean().optional(),
  missedCallSmsTemplate: z.string().nullable().optional(),
  businessHoursJson: z.record(z.unknown()).optional(),
});

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const businessId = await getOwnedBusinessId(ownerId);
    if (!businessId) return NextResponse.json({ error: "No business found" }, { status: 404 });

    const body = await request.json();
    const parsed = UpdateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings", details: parsed.error.issues }, { status: 400 });
    }

    const settings = await upsertBusinessSettings(businessId, parsed.data as Parameters<typeof upsertBusinessSettings>[1]);
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    logger.error("Failed to update settings", {});
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
