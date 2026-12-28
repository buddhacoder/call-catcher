// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Zod schemas for LLM classification output
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

export const ServiceTypeSchema = z.enum([
  "leak",
  "clog",
  "water_heater",
  "sewer",
  "install",
  "other",
]);

export const UrgencySchema = z.enum(["emergency", "urgent", "routine"]);

export const ClassificationResponseSchema = z.object({
  serviceType: ServiceTypeSchema,
  urgency: UrgencySchema,
  /** Confidence score between 0 (no confidence) and 1 (fully confident) */
  confidence: z.number().min(0).max(1),
  needsHumanEscalation: z.boolean(),
  /** Why escalation is needed, if applicable */
  escalationReason: z.string().optional(),
  /** Brief one-sentence description of the plumbing issue */
  summary: z.string().max(200),
});

export type ClassificationResponse = z.infer<typeof ClassificationResponseSchema>;
