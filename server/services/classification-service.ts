// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Classification service
//
// Combines pre/post-LLM deterministic rules with the LLM classifier to
// produce an actionable decision for each inbound customer message.
// ─────────────────────────────────────────────────────────────────────────────

import { classifyServiceRequest } from "@/lib/llm";
import { containsEmergencyTerms, containsAngryLanguage, isEmptyOrNonsense } from "@/lib/utils";
import { logger } from "@/lib/logger";
import type { ClassificationResult } from "@/server/types";

const CONFIDENCE_THRESHOLD = 0.65;

export interface ClassificationInput {
  message: string;
  conversationHistory?: string;
  emergencyEscalationEnabled: boolean;
  isAfterHours: boolean;
}

export interface ClassificationDecision {
  result: ClassificationResult;
  shouldEscalate: boolean;
  escalationReason?: string;
  shouldOfferSlots: boolean;
}

/**
 * Classifies an inbound customer message and returns a decision that tells the
 * conversation orchestrator what to do next.
 *
 * Decision priority:
 *  1. Empty / nonsense  → ask for clarification
 *  2. Angry language    → escalate immediately (no LLM call)
 *  3. LLM classification
 *     a. After-hours emergency → escalate
 *     b. LLM recommends escalation → escalate
 *     c. Low confidence → ask for clarification
 *     d. High confidence → offer booking slots
 */
export async function classifyAndDecide(
  input: ClassificationInput
): Promise<ClassificationDecision> {
  const { message, conversationHistory, emergencyEscalationEnabled, isAfterHours } = input;

  // ── 1. Empty / nonsense ────────────────────────────────────────────────────
  if (isEmptyOrNonsense(message)) {
    return {
      result: {
        serviceType: "other",
        urgency: "routine",
        confidence: 0,
        needsHumanEscalation: false,
        summary: "Empty or unclear message",
      },
      shouldEscalate: false,
      shouldOfferSlots: false,
    };
  }

  // ── 2. Angry language (deterministic, no LLM cost) ─────────────────────────
  if (containsAngryLanguage(message)) {
    logger.info("Angry language detected, escalating", { message: message.slice(0, 50) });
    return {
      result: {
        serviceType: "other",
        urgency: "routine",
        confidence: 0,
        needsHumanEscalation: true,
        escalationReason: "Customer appears frustrated — human follow-up required",
        summary: "Customer frustrated — human review needed",
      },
      shouldEscalate: true,
      escalationReason: "angry_customer",
      shouldOfferSlots: false,
    };
  }

  // ── 3. LLM classification ──────────────────────────────────────────────────
  const llmResult = await classifyServiceRequest(message, conversationHistory);

  logger.info("LLM classification complete", {
    serviceType: llmResult.serviceType,
    urgency: llmResult.urgency,
    confidence: llmResult.confidence,
    needsHuman: llmResult.needsHumanEscalation,
  });

  const isEmergency = llmResult.urgency === "emergency" || containsEmergencyTerms(message);

  // ── 3a. After-hours emergency ──────────────────────────────────────────────
  if (isAfterHours && isEmergency && emergencyEscalationEnabled) {
    return {
      result: { ...llmResult, urgency: "emergency", needsHumanEscalation: true },
      shouldEscalate: true,
      escalationReason: "After-hours emergency",
      shouldOfferSlots: false,
    };
  }

  // ── 3b. LLM recommends escalation ─────────────────────────────────────────
  if (llmResult.needsHumanEscalation) {
    return {
      result: llmResult,
      shouldEscalate: true,
      escalationReason: llmResult.escalationReason ?? "LLM recommended escalation",
      shouldOfferSlots: false,
    };
  }

  // ── 3c. Low confidence → clarification ────────────────────────────────────
  if (llmResult.confidence < CONFIDENCE_THRESHOLD) {
    return {
      result: llmResult,
      shouldEscalate: false,
      shouldOfferSlots: false,
    };
  }

  // ── 3d. High confidence → offer slots ─────────────────────────────────────
  return {
    result: llmResult,
    shouldEscalate: false,
    shouldOfferSlots: true,
  };
}
