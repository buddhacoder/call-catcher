// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Zod schemas for Twilio webhook validation
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

// ─── Inbound call status callback ────────────────────────────────────────────

export const TwilioCallStatusSchema = z
  .object({
    CallSid: z.string(),
    AccountSid: z.string(),
    From: z.string(),
    To: z.string(),
    CallStatus: z.enum([
      "initiated",
      "ringing",
      "in-progress",
      "completed",
      "failed",
      "busy",
      "no-answer",
      "canceled",
    ]),
    Direction: z.string(),
    Duration: z.string().optional(),
    RecordingUrl: z.string().optional(),
  })
  // Allow any additional fields Twilio may include in future API versions
  .passthrough();

// ─── Inbound SMS ──────────────────────────────────────────────────────────────

export const TwilioSmsInboundSchema = z
  .object({
    MessageSid: z.string(),
    AccountSid: z.string(),
    From: z.string(),
    To: z.string(),
    Body: z.string(),
    NumSegments: z.string().optional(),
    NumMedia: z.string().optional(),
  })
  // Allow any additional fields Twilio may include
  .passthrough();

// ─── Derived TypeScript types ─────────────────────────────────────────────────

export type TwilioCallStatusPayload = z.infer<typeof TwilioCallStatusSchema>;
export type TwilioSmsInboundPayload = z.infer<typeof TwilioSmsInboundSchema>;
