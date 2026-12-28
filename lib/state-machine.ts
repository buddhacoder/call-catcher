// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversation finite state machine
//
// This module defines all valid state transitions for a conversation,
// enforces them at runtime, and provides UI helpers (labels / colours).
// ─────────────────────────────────────────────────────────────────────────────

import type { ConversationState } from "@prisma/client";

export type { ConversationState as ConversationStateType };

// ─── Transition map ───────────────────────────────────────────────────────────
//
// Shape:  { [from]: { [to]: string[] } }
// The string[] is the set of allowed trigger names for that edge.
// An empty array means any trigger is accepted (used for rarely-reached edges).

type TransitionMap = Record<
  ConversationState,
  Partial<Record<ConversationState, string[]>>
>;

const TRANSITIONS: TransitionMap = {
  new_missed_call: {
    awaiting_problem_description: ["sms_sent", "auto_response_sent"],
    escalated: ["escalation_triggered"],
    closed_no_response: ["no_response_timeout"],
  },

  awaiting_problem_description: {
    awaiting_classification: ["problem_received"],
    awaiting_clarification: ["needs_clarification"],
    escalated: ["escalation_triggered", "angry_customer"],
    closed_no_response: ["no_response_timeout"],
  },

  awaiting_classification: {
    awaiting_slot_selection: ["classification_complete"],
    awaiting_clarification: ["low_confidence"],
    escalated: ["escalation_triggered", "classification_failed"],
    awaiting_problem_description: ["reclassify"],
  },

  awaiting_clarification: {
    awaiting_classification: ["clarification_received"],
    escalated: ["escalation_triggered", "repeated_failure"],
    closed_no_response: ["no_response_timeout"],
  },

  awaiting_slot_selection: {
    booked: ["slot_selected_and_booked"],
    escalated: ["booking_failed", "escalation_triggered"],
    awaiting_slot_selection: ["slots_resent"],
    closed_no_response: ["no_response_timeout"],
  },

  booked: {
    // Fully booked — can only be re-opened by human action
    escalated: ["escalation_triggered"],
    closed_no_response: [], // any trigger accepted (edge rarely used)
  },

  escalated: {
    awaiting_problem_description: ["human_resolved", "reopen"],
    booked: ["human_booked"],
    closed_no_response: ["closed_by_human"],
  },

  closed_no_response: {
    awaiting_problem_description: ["reopen"],
  },
};

// ─── Core API ─────────────────────────────────────────────────────────────────

export interface TransitionResult {
  success: boolean;
  newState?: ConversationState;
  error?: string;
}

/**
 * Returns true if the given trigger is valid for a `from` → `to` transition.
 */
export function canTransition(
  from: ConversationState,
  to: ConversationState,
  trigger: string
): boolean {
  const allowed = TRANSITIONS[from]?.[to];
  if (!allowed) return false;
  // Empty array means "any trigger is valid"
  return allowed.length === 0 || allowed.includes(trigger);
}

/**
 * Attempts the transition.  Returns a discriminated result object so callers
 * can handle failures without catching exceptions.
 */
export function transition(
  currentState: ConversationState,
  to: ConversationState,
  trigger: string
): TransitionResult {
  if (!canTransition(currentState, to, trigger)) {
    return {
      success: false,
      error: `Invalid transition: ${currentState} -> ${to} (trigger: ${trigger})`,
    };
  }
  return { success: true, newState: to };
}

/**
 * Returns all states reachable from `currentState` (regardless of trigger).
 */
export function getValidNextStates(
  currentState: ConversationState
): ConversationState[] {
  return Object.keys(
    TRANSITIONS[currentState] ?? {}
  ) as ConversationState[];
}

/**
 * Returns true for states that represent a resolved / completed conversation
 * that should no longer drive automated SMS workflows.
 */
export function isTerminalState(state: ConversationState): boolean {
  return state === "booked" || state === "closed_no_response";
}

/**
 * Returns true when the conversation is in a state that requires a human
 * agent to take action before automation can resume.
 */
export function requiresHumanAttention(state: ConversationState): boolean {
  return state === "escalated";
}

// ─── UI helpers ───────────────────────────────────────────────────────────────

/** Human-readable label for each state, used in dashboard tables / badges. */
export const STATE_LABELS: Record<ConversationState, string> = {
  new_missed_call: "New Missed Call",
  awaiting_problem_description: "Awaiting Description",
  awaiting_classification: "Classifying",
  awaiting_clarification: "Needs Clarification",
  awaiting_slot_selection: "Selecting Time Slot",
  booked: "Booked",
  escalated: "Escalated",
  closed_no_response: "No Response",
};

/**
 * Tailwind colour name for each state.  Consumers should map these to
 * the appropriate badge / pill classes in their component layer.
 */
export const STATE_COLORS: Record<ConversationState, string> = {
  new_missed_call: "blue",
  awaiting_problem_description: "yellow",
  awaiting_classification: "purple",
  awaiting_clarification: "orange",
  awaiting_slot_selection: "cyan",
  booked: "green",
  escalated: "red",
  closed_no_response: "gray",
};
