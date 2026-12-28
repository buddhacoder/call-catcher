import { NextRequest, NextResponse } from "next/server";
import { handleCallStatusWebhook } from "@/server/services/call-service";
import { TwilioCallStatusSchema } from "@/server/schemas/webhooks";
import { readTwilioWebhook } from "@/lib/twilio-webhook";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const payload = await readTwilioWebhook(request);
  if (payload instanceof NextResponse) return payload;
  const parsed = TwilioCallStatusSchema.safeParse({ ...payload, Direction: payload.Direction ?? "inbound" });
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  try {
    // Persist before acknowledging; dispatch on completion. Never leave an untracked send.
    await handleCallStatusWebhook(parsed.data, { voicemailReached: true, enqueueOnly: true });
  } catch {
    logger.error("Voicemail text intent could not be persisted", { callSid: parsed.data.CallSid });
    // The voicemail=1 completion callback can recover intent persistence.
  }
  const audioUrl = new URL("/dr-rey-voicemail-twilio.wav", env.NEXT_PUBLIC_APP_URL).toString().replace(/&/g, "&amp;");
  return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?><Response><Play>${audioUrl}</Play></Response>`, { headers: { "Content-Type": "text/xml" } });
}
