// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversations list page
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import { currentOwnerId } from "@/lib/owner";
import { listOwnedConversations } from "@/server/repositories/conversation-repository";
import { MessageSquare, AlertCircle } from "lucide-react";
import { StateBadge } from "@/components/conversations/state-badge";
import { formatRelativeTime, formatPhoneNumber } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConversationRow {
  id: string;
  state: string;
  needsHuman: boolean;
  lastMessageAt: string | Date | null;
  createdAt: string | Date;
  lead: { name: string | null; phoneNumber: string };
  messages: Array<{ body: string; direction: string }>;
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getConversations(): Promise<ConversationRow[]> {
  const ownerId = await currentOwnerId();
  return ownerId ? listOwnedConversations(ownerId) : [];
}

// ─── Filter config ────────────────────────────────────────────────────────────

type FilterKey = "all" | "attention" | "active" | "booked";

const ACTIVE_STATES = [
  "new_missed_call",
  "awaiting_problem_description",
  "awaiting_classification",
  "awaiting_clarification",
  "awaiting_slot_selection",
];

function applyFilter(conversations: ConversationRow[], filter: FilterKey): ConversationRow[] {
  switch (filter) {
    case "attention":
      return conversations.filter((c) => c.needsHuman || c.state === "escalated");
    case "active":
      return conversations.filter((c) => ACTIVE_STATES.includes(c.state));
    case "booked":
      return conversations.filter((c) => c.state === "booked");
    default:
      return conversations;
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ConversationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter: rawFilter } = await searchParams;
  const activeFilter: FilterKey =
    rawFilter === "attention" || rawFilter === "active" || rawFilter === "booked"
      ? rawFilter
      : "all";

  const all = await getConversations();
  const filtered = applyFilter(all, activeFilter);

  const counts = {
    all: all.length,
    attention: all.filter((c) => c.needsHuman || c.state === "escalated").length,
    active: all.filter((c) => ACTIVE_STATES.includes(c.state)).length,
    booked: all.filter((c) => c.state === "booked").length,
  };

  const tabs: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: "All" },
    { key: "attention", label: "Needs Attention" },
    { key: "active", label: "Active" },
    { key: "booked", label: "Booked" },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Conversations</h1>
        <p className="text-slate-500 mt-1">All SMS conversations with missed callers.</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit mb-6">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.key === "all" ? "/conversations" : `/conversations?filter=${tab.key}`}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeFilter === tab.key
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            {tab.label}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                activeFilter === tab.key
                  ? tab.key === "attention"
                    ? "bg-red-100 text-red-700"
                    : "bg-blue-100 text-blue-700"
                  : "bg-slate-200 text-slate-500"
              }`}
            >
              {counts[tab.key]}
            </span>
          </Link>
        ))}
      </div>

      {/* Conversation List */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquare className="w-8 h-8 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-medium text-slate-500">
              {activeFilter === "all"
                ? "No conversations yet"
                : `No ${tabs.find((t) => t.key === activeFilter)?.label.toLowerCase()} conversations`}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {activeFilter === "all"
                ? "Conversations will appear here when missed calls are detected."
                : "Check back later or switch to a different filter."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((conv) => {
              const displayName =
                conv.lead.name ?? formatPhoneNumber(conv.lead.phoneNumber);
              const initial = displayName.charAt(0).toUpperCase();
              const lastMsg = conv.messages?.[0]?.body;
              const timeAgo = conv.lastMessageAt
                ? formatRelativeTime(conv.lastMessageAt)
                : formatRelativeTime(conv.createdAt);

              return (
                <li key={conv.id}>
                  <Link
                    href={`/conversations/${conv.id}`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors group"
                  >
                    {/* Attention dot */}
                    <div className="w-2 shrink-0">
                      {(conv.needsHuman || conv.state === "escalated") && (
                        <span
                          className="block w-2 h-2 rounded-full bg-red-500"
                          title="Needs human attention"
                        />
                      )}
                    </div>

                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold text-slate-600">{initial}</span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {displayName}
                        </span>
                        {conv.needsHuman && (
                          <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate max-w-md">
                        {lastMsg ?? "No messages yet"}
                      </p>
                    </div>

                    {/* Right side: badge + time */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StateBadge state={conv.state} />
                      <span className="text-xs text-slate-400">{timeAgo}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-slate-400 text-right mt-3">
          Showing {filtered.length} conversation{filtered.length !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
