import { NextRequest, NextResponse } from "next/server";
import { findOwnedConversation } from "@/server/repositories/conversation-repository";
import { currentOwnerId } from "@/lib/owner";
import { logger } from "@/lib/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const conversation = await findOwnedConversation(ownerId, id);

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: conversation });
  } catch (error) {
    logger.error("Failed to get conversation");
    return NextResponse.json({ error: "Failed to load conversation" }, { status: 500 });
  }
}
