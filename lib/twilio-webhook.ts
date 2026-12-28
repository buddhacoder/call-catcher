import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { validateTwilioSignature } from "@/lib/twilio";

export async function readTwilioWebhook(request: NextRequest): Promise<Record<string, string> | NextResponse> {
  let payload: Record<string, string>;
  try {
    const form = await request.formData();
    if ([...form.values()].some(value => typeof value !== "string")) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    payload = Object.fromEntries(form.entries()) as Record<string, string>;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const url = new URL(request.nextUrl.pathname + request.nextUrl.search, env.NEXT_PUBLIC_APP_URL).toString();
  const signature = request.headers.get("x-twilio-signature") ?? "";
  if (!validateTwilioSignature(signature, url, payload) ||
      ((!env.MOCK_TWILIO || env.NODE_ENV === "production") && payload.AccountSid !== env.TWILIO_ACCOUNT_SID)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return payload;
}

export function emptyTwiml() {
  return new NextResponse('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', { headers: { "Content-Type": "text/xml" } });
}
