import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { subHours } from "date-fns";

// Called by Vercel Cron or external cron service
export async function GET(request: NextRequest): Promise<NextResponse> {
  // Simple authorization check
  const authHeader = request.headers.get("authorization");
  if (
    process.env.NODE_ENV === "production" &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cutoffTime = subHours(new Date(), 48);

    // Close conversations with no response for 48+ hours
    const staleConversations = await db.conversation.findMany({
      where: {
        state: {
          in: ["awaiting_problem_description", "awaiting_clarification", "awaiting_slot_selection"],
        },
        lastMessageAt: { lt: cutoffTime },
      },
    });

    let closed = 0;
    for (const conv of staleConversations) {
      await db.conversation.update({
        where: { id: conv.id },
        data: { state: "closed_no_response" },
      });
      closed++;
    }

    logger.info("Followup cron complete", { closed, checked: staleConversations.length });

    return NextResponse.json({
      success: true,
      closed,
      checked: staleConversations.length,
    });
  } catch (error) {
    logger.error("Cron followups error", { error: String(error) });
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
