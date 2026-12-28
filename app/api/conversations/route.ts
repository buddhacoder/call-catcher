import { NextRequest, NextResponse } from "next/server";
import { listOwnedConversations } from "@/server/repositories/conversation-repository";
import { currentOwnerId } from "@/lib/owner";
import { logger } from "@/lib/logger";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const needsHuman = searchParams.get("needsHuman");
    const limit = Number(searchParams.get("limit") ?? "50");
    const offset = Number(searchParams.get("offset") ?? "0");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) return NextResponse.json({ error: "Invalid pagination" }, { status: 400 });

    const conversations = await listOwnedConversations(
      ownerId,
      needsHuman ? needsHuman === "true" : undefined,
      limit,
      offset
    );

    return NextResponse.json({ success: true, data: conversations });
  } catch (error) {
    logger.error("Failed to list conversations");
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}
