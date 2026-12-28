// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — LLM service (Anthropic)
//
// Provides two public functions:
//   classifyServiceRequest  — structured JSON classification via claude-sonnet
//   generateSmsReply        — short freeform SMS copy via claude-haiku
//
// Both functions respect MOCK_LLM=true for local / CI use.
// ─────────────────────────────────────────────────────────────────────────────

import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  ClassificationResponseSchema,
  type ClassificationResponse,
} from "@/server/schemas/classification";

// ─── Anthropic client singleton ───────────────────────────────────────────────

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    _client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }
  return _client;
}

// ─── Classification ───────────────────────────────────────────────────────────

const CLASSIFICATION_SYSTEM_PROMPT = `You are a classification engine for a plumbing business intake system.
Your job is to analyse a customer's SMS message and extract structured information.

You MUST respond with valid JSON only. No explanation, no markdown, no code fences — just raw JSON.

Classify the plumbing service request into the following fields:

- serviceType: one of "leak", "clog", "water_heater", "sewer", "install", "other"
- urgency: one of "emergency", "urgent", "routine"
    emergency — flooding, burst pipe, sewage backup, no water, gas smell
    urgent    — significant leak, major clog affecting daily use, water heater not working
    routine   — minor drip, slow drain, installation quote, general maintenance
- confidence: float 0.0–1.0 (your confidence in the classification)
- needsHumanEscalation: boolean — true if the customer is angry, threatening, or truly ambiguous
- escalationReason: string (only present when needsHumanEscalation is true)
- summary: brief one-sentence plain-English description of the issue (max 150 chars)`;

// Pre-computed mock responses to keep dev / test fast and deterministic
const MOCK_CLASSIFICATIONS: Record<string, ClassificationResponse> = {
  default: {
    serviceType: "other",
    urgency: "routine",
    confidence: 0.7,
    needsHumanEscalation: false,
    summary: "Customer needs plumbing service.",
  },
  leak: {
    serviceType: "leak",
    urgency: "urgent",
    confidence: 0.9,
    needsHumanEscalation: false,
    summary: "Customer reports a leak that needs attention.",
  },
  emergency: {
    serviceType: "leak",
    urgency: "emergency",
    confidence: 0.95,
    needsHumanEscalation: true,
    escalationReason: "Emergency situation requiring immediate human response.",
    summary: "Customer reports emergency flooding situation.",
  },
};

function getMockClassification(message: string): ClassificationResponse {
  const lower = message.toLowerCase();
  if (
    lower.includes("flood") ||
    lower.includes("burst") ||
    lower.includes("emergency")
  ) {
    return MOCK_CLASSIFICATIONS.emergency!;
  }
  if (lower.includes("leak") || lower.includes("drip")) {
    return MOCK_CLASSIFICATIONS.leak!;
  }
  return MOCK_CLASSIFICATIONS.default!;
}

/**
 * Sends a customer message (and optional prior conversation history) to the
 * LLM and returns a validated ClassificationResponse.
 *
 * Retries once with a stricter prompt on parse failure.
 * Falls back to an escalation response if both attempts fail.
 */
export async function classifyServiceRequest(
  customerMessage: string,
  conversationHistory?: string
): Promise<ClassificationResponse> {
  if (env.MOCK_LLM) {
    logger.info("LLM mock mode: returning mock classification");
    return getMockClassification(customerMessage);
  }

  const userContent = conversationHistory
    ? `Conversation history:\n${conversationHistory}\n\nLatest message: ${customerMessage}`
    : `Customer message: ${customerMessage}`;

  async function attempt(
    extraInstructions: string
  ): Promise<ClassificationResponse> {
    const client = getClient();
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 512,
      system: CLASSIFICATION_SYSTEM_PROMPT + extraInstructions,
      messages: [{ role: "user", content: userContent }],
    });

    const content = response.content[0];
    if (content?.type !== "text") {
      throw new Error("Unexpected response type from LLM");
    }

    const parsed = JSON.parse(content.text) as unknown;
    return ClassificationResponseSchema.parse(parsed);
  }

  try {
    return await attempt("");
  } catch (firstError) {
    logger.warn("LLM classification failed on first attempt, retrying", {
      error: String(firstError),
    });

    try {
      return await attempt(
        "\n\nIMPORTANT: You MUST return ONLY a JSON object. No other text. Follow the schema exactly."
      );
    } catch (secondError) {
      logger.error("LLM classification failed on retry, escalating", {
        error: String(secondError),
      });

      // Safe fallback: escalate so a human can review rather than silently dropping the lead
      return {
        serviceType: "other",
        urgency: "routine",
        confidence: 0,
        needsHumanEscalation: true,
        escalationReason: "LLM classification failed after retry",
        summary: "Unable to classify — needs human review",
      };
    }
  }
}

// ─── SMS copy generation ──────────────────────────────────────────────────────

const SMS_REPLY_SYSTEM_PROMPT = `You are a helpful SMS assistant for a plumbing business called {businessName}.
Write a brief, friendly, professional SMS reply.
- Maximum 160 characters
- No emojis unless essential
- Practical and clear
You respond with ONLY the SMS text — no quotes, no explanation, no preamble.`;

/**
 * Generates a short, on-brand SMS reply for the given context string.
 * Falls back gracefully on any API error.
 */
export async function generateSmsReply(
  context: string,
  businessName: string,
  maxChars = 160
): Promise<string> {
  if (env.MOCK_LLM) {
    return "Thanks for reaching out! We'll be in touch shortly to help with your plumbing issue.";
  }

  try {
    const client = getClient();
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 100,
      system: SMS_REPLY_SYSTEM_PROMPT.replace("{businessName}", businessName),
      messages: [{ role: "user", content: context }],
    });

    const content = response.content[0];
    if (content?.type !== "text") {
      throw new Error("Unexpected response type from LLM");
    }

    return content.text.trim().slice(0, maxChars);
  } catch (error) {
    logger.error("Failed to generate SMS reply", { error: String(error) });
    return "Thanks for reaching out! We'll get back to you shortly.";
  }
}
