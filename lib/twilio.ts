// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Twilio client and helpers
//
// All outbound operations check MOCK_TWILIO first so the app can run
// end-to-end in development without real Twilio credentials.
// ─────────────────────────────────────────────────────────────────────────────

import twilio from "twilio";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

// ─── Client singleton ─────────────────────────────────────────────────────────

let _client: ReturnType<typeof twilio> | null = null;

function getClient(): ReturnType<typeof twilio> {
  if (!_client) {
    _client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN, { autoRetry: false, timeout: 8000 });
  }
  return _client;
}

// ─── SMS sending ──────────────────────────────────────────────────────────────

export interface SendSmsResult {
  success: boolean;
  messageSid?: string;
  error?: string;
  errorCode?: string;
  status?: string;
  retryable?: boolean;
  ambiguous?: boolean;
}

/**
 * Sends an SMS to `to` with the given `body`.
 * In mock mode a deterministic fake SID is returned without making any
 * network request.
 */
export async function sendSms(
  to: string,
  body: string,
  fromOverride?: string,
  messageId?: string
): Promise<SendSmsResult> {
  const senderNumber = fromOverride || env.TWILIO_PHONE_NUMBER;
  if (env.MOCK_TWILIO) {
    const fakeSid = `MOCK_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;
    if (env.NODE_ENV === "production") throw new Error("MOCK_TWILIO_FORBIDDEN_IN_PRODUCTION");
    logger.info("Twilio mock: SMS simulated");
    return { success: true, messageSid: fakeSid, status: "mocked" };
  }

  try {
    const client = getClient();
    const message = await client.messages.create({
      from: senderNumber,
      to,
      body,
      ...(messageId ? { statusCallback: `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/twilio/message-status?messageId=${encodeURIComponent(messageId)}` } : {}),
    });
    logger.info("SMS accepted by Twilio", { sid: message.sid });
    return { success: true, messageSid: message.sid, status: message.status };
  } catch (error) {
    const failure = error as { code?: number | string; status?: number };
    const rejected = typeof failure.status === "number" && failure.status >= 400 && failure.status < 500;
    const code = failure.code === undefined ? undefined : String(failure.code);
    logger.error("Twilio SMS request failed", { code, outcome: rejected ? "rejected" : "unknown" });
    return { success: false, error: rejected ? "Provider rejected SMS" : "Provider outcome unknown", errorCode: code, retryable: failure.status === 429, ambiguous: !rejected };
  }
}

// ─── Webhook signature validation ─────────────────────────────────────────────

/**
 * Validates the X-Twilio-Signature header on an incoming webhook request.
 * Bypasses validation only in explicit, non-production mock mode.
 */
export function validateTwilioSignature(
  signature: string,
  url: string,
  params: Record<string, string>
): boolean {
  if (env.MOCK_TWILIO && env.NODE_ENV !== "production") {
    return true;
  }

  try {
    return twilio.validateRequest(
      env.TWILIO_AUTH_TOKEN,
      signature,
      url,
      params
    );
  } catch {
    return false;
  }
}

// ─── Status mapping ───────────────────────────────────────────────────────────

/**
 * Converts a Twilio call-status string to the internal CallStatus enum value
 * stored in the database.
 */
export function mapTwilioCallStatus(twilioStatus: string): string {
  const statusMap: Record<string, string> = {
    initiated: "initiated",
    ringing: "ringing",
    "in-progress": "in_progress",
    completed: "completed",
    failed: "failed",
    busy: "busy",
    "no-answer": "no_answer",
    canceled: "canceled",
  };
  return statusMap[twilioStatus] ?? "completed";
}

/**
 * Returns true when the Twilio call status indicates the caller was not
 * answered — i.e. the business missed the call.
 */
export function isMissedCall(twilioStatus: string): boolean {
  return ["no-answer", "busy", "failed", "canceled"].includes(twilioStatus);
}

// ─── Encoding helpers ─────────────────────────────────────────────────────────

/**
 * Serialises a key/value map as an application/x-www-form-urlencoded string.
 * Useful when constructing mock Twilio webhook payloads in tests.
 */
export function formatBodyAsUrlEncoded(
  params: Record<string, string>
): string {
  return Object.entries(params)
    .map(
      ([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`
    )
    .join("&");
}
