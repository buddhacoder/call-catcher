import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readTwilioWebhook, emptyTwiml } from "@/lib/twilio-webhook";
import { recordDelivery } from "@/server/repositories/text-back-repository";
import { logger } from "@/lib/logger";

const schema = z.object({ MessageSid: z.string().regex(/^SM[0-9a-fA-F]{32}$/), MessageStatus: z.enum(["accepted", "queued", "sending", "sent", "delivered", "undelivered", "failed", "read"]), ErrorCode: z.string().regex(/^\d+$/).optional() });

export async function POST(request: NextRequest) {
  const payload = await readTwilioWebhook(request);
  if (payload instanceof NextResponse) return payload;
  const parsed = schema.safeParse(payload);
  const messageId = request.nextUrl.searchParams.get("messageId");
  if (!parsed.success || !messageId || messageId.length > 100) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  try {
    const matched = await recordDelivery(messageId, parsed.data.MessageSid, parsed.data.MessageStatus, parsed.data.ErrorCode);
    if (!matched) return NextResponse.json({ error: "Message not found" }, { status: 404 });
    return emptyTwiml();
  } catch {
    logger.error("Delivery callback processing failed");
    return NextResponse.json({ error: "Processing unavailable" }, { status: 503 });
  }
}
