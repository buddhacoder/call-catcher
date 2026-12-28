import { currentOwnerId } from "@/lib/owner";
import { NextRequest, NextResponse } from "next/server";
import { listUpcomingAppointments } from "@/server/repositories/appointment-repository";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

async function getOwnedBusinessId(ownerId: string): Promise<string | null> {
  const business = await db.business.findFirst({ where: { userId: ownerId }, orderBy: { createdAt: "asc" } });
  return business?.id ?? null;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const businessId = await getOwnedBusinessId(ownerId);
    if (!businessId) {
      return NextResponse.json({ error: "No business found" }, { status: 404 });
    }

    const limit = parseInt(new URL(request.url).searchParams.get("limit") ?? "20", 10);
    const appointments = await listUpcomingAppointments(businessId, limit);

    return NextResponse.json({ success: true, data: appointments });
  } catch (error) {
    logger.error("Failed to list appointments", {});
    return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  }
}
