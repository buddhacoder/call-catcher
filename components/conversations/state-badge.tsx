// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversation state badge
// ─────────────────────────────────────────────────────────────────────────────

import { cn } from "@/lib/utils";

const STATE_COLORS: Record<string, string> = {
  new_missed_call: "bg-blue-100 text-blue-700 border-blue-200",
  awaiting_problem_description: "bg-yellow-100 text-yellow-700 border-yellow-200",
  awaiting_classification: "bg-purple-100 text-purple-700 border-purple-200",
  awaiting_clarification: "bg-orange-100 text-orange-700 border-orange-200",
  awaiting_slot_selection: "bg-cyan-100 text-cyan-700 border-cyan-200",
  booked: "bg-green-100 text-green-700 border-green-200",
  escalated: "bg-red-100 text-red-700 border-red-200",
  closed_no_response: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATE_LABELS: Record<string, string> = {
  new_missed_call: "New Missed Call",
  awaiting_problem_description: "Awaiting Description",
  awaiting_classification: "Classifying",
  awaiting_clarification: "Needs Clarification",
  awaiting_slot_selection: "Selecting Slot",
  booked: "Booked",
  escalated: "Escalated",
  closed_no_response: "No Response",
};

export function StateBadge({
  state,
  size = "sm",
}: {
  state: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        STATE_COLORS[state] ?? "bg-slate-100 text-slate-600 border-slate-200"
      )}
    >
      {STATE_LABELS[state] ?? state}
    </span>
  );
}
