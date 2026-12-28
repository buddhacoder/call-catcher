import { NextRequest, NextResponse } from "next/server";
import { TwilioSmsInboundSchema } from "@/server/schemas/webhooks";
import { handleInboundSms } from "@/server/services/conversation-service";
import { readTwilioWebhook, emptyTwiml } from "@/lib/twilio-webhook";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const payload = await readTwilioWebhook(request);
  if (payload instanceof NextResponse) return payload;
  const parsed = TwilioSmsInboundSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  try {
    const result = await handleInboundSms(parsed.data);
    if (!result.handled) return NextResponse.json({ error: "Business not configured" }, { status: 503 });
    return emptyTwiml();
  } catch {
    logger.error("Inbound SMS processing failed", { messageSid: parsed.data.MessageSid });
    return NextResponse.json({ error: "Processing unavailable" }, { status: 503 });
  }
}
