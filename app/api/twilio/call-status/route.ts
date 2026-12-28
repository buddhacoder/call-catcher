import { NextRequest, NextResponse } from "next/server";
import { TwilioCallStatusSchema } from "@/server/schemas/webhooks";
import { handleCallStatusWebhook } from "@/server/services/call-service";
import { readTwilioWebhook, emptyTwiml } from "@/lib/twilio-webhook";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const payload = await readTwilioWebhook(request);
  if (payload instanceof NextResponse) return payload;
  const parsed = TwilioCallStatusSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  try {
    const result = await handleCallStatusWebhook(parsed.data, { voicemailReached: request.nextUrl.searchParams.get("voicemail") === "1" });
    if (!result.handled) return NextResponse.json({ error: "Business not configured" }, { status: 503 });
    return emptyTwiml();
  } catch {
    logger.error("Call-status processing failed", { callSid: parsed.data.CallSid });
    return NextResponse.json({ error: "Processing unavailable" }, { status: 503 });
  }
}
