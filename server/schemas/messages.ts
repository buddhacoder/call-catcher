// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Zod schemas for message-related operations
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const MessageDirectionSchema = z.enum(["inbound", "outbound"]);

export const MessageChannelSchema = z.enum(["sms", "voice", "email", "system"]);

// ─── AI tag shape stored in Message.aiTagsJson ────────────────────────────────

export const AiTagsSchema = z.object({
  /** High-level intent detected in the message, e.g. "report_problem" */
  intent: z.string().optional(),
  /** Sentiment bucket */
  sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
  /** Raw entities extracted by the LLM */
  entities: z.record(z.string(), z.unknown()).optional(),
  /** Any additional tags */
  tags: z.array(z.string()).optional(),
});

// ─── Create a new outbound message ───────────────────────────────────────────

export const SendMessageSchema = z.object({
  conversationId: z.string().cuid(),
  body: z
    .string()
    .min(1, "Message body cannot be empty")
    .max(1600, "SMS body must not exceed 1600 characters"),
  channel: MessageChannelSchema.default("sms"),
});

// ─── Ingest an inbound message received from a webhook ───────────────────────

export const IngestInboundMessageSchema = z.object({
  conversationId: z.string().cuid(),
  body: z.string().min(1),
  channel: MessageChannelSchema.default("sms"),
  twilioMessageSid: z.string().optional(),
  aiTagsJson: AiTagsSchema.optional(),
});

// ─── Paginated message list query ─────────────────────────────────────────────

export const MessageListQuerySchema = z.object({
  conversationId: z.string().cuid(),
  /** Number of messages to return (max 100) */
  limit: z.coerce.number().int().min(1).max(100).default(50),
  /** Cursor-based pagination: return messages before this message id */
  before: z.string().cuid().optional(),
});

// ─── Derived TypeScript types ─────────────────────────────────────────────────

export type AiTags = z.infer<typeof AiTagsSchema>;
export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type IngestInboundMessageInput = z.infer<typeof IngestInboundMessageSchema>;
export type MessageListQuery = z.infer<typeof MessageListQuerySchema>;
