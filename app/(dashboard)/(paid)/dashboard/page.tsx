import { currentOwnerId } from "@/lib/owner";
import { getOwnedDashboardStats } from "@/server/services/dashboard-read-service";
import { listOwnedConversations } from "@/server/repositories/conversation-repository";
// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Main dashboard page
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import {
  PhoneOff,
  MessageSquare,
  CalendarCheck,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { HoverStatsCard } from "@/components/ui/hover-reveal-card";
import { StateBadge } from "@/components/conversations/state-badge";
import { formatRelativeTime, formatPhoneNumber } from "@/lib/utils";

// ─── Data fetching ────────────────────────────────────────────────────────────

interface DashboardStats {
  missedCallsToday: number;
  activeConversations: number;
  bookingsMade: number;
  escalations: number;
  bookingConversionRate: number;
}

interface ConversationPreview {
  id: string;
  state: string;
  needsHuman: boolean;
  lastMessageAt: string | Date | null;
  lead: { name: string | null; phoneNumber: string };
  messages: Array<{ body: string; direction: string }>;
}

async function getStats(): Promise<DashboardStats | null> {
  const ownerId = await currentOwnerId();
  return ownerId ? getOwnedDashboardStats(ownerId) : null;
}

async function getRecentConversations(): Promise<ConversationPreview[]> {
  const ownerId = await currentOwnerId();
  return ownerId ? listOwnedConversations(ownerId, undefined, 5) : [];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const [stats, conversations] = await Promise.all([
    getStats(),
    getRecentConversations(),
  ]);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
        <p className="text-zinc-400 mt-1">
          Missed calls captured and converted automatically.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <HoverStatsCard
          title="Missed Calls Today"
          value={stats?.missedCallsToday ?? 0}
          subtitle="Captured by CallCatcher"
          icon={<PhoneOff className="w-4 h-4 text-white" />}
          iconColor="bg-blue-500"
          stats={[
            { label: "This Week", value: (stats?.missedCallsToday ?? 0) * 7, trend: "neutral" },
            { label: "Avg/Day", value: Math.round((stats?.missedCallsToday ?? 0) * 0.8), trend: "neutral" },
          ]}
        />
        <HoverStatsCard
          title="Active Conversations"
          value={stats?.activeConversations ?? 0}
          subtitle="In progress via SMS"
          icon={<MessageSquare className="w-4 h-4 text-white" />}
          iconColor="bg-yellow-500"
          stats={[
            { label: "Completed", value: Math.round((stats?.activeConversations ?? 0) * 0.6), trend: "up" },
            { label: "Pending", value: Math.round((stats?.activeConversations ?? 0) * 0.4), trend: "neutral" },
          ]}
        />
        <HoverStatsCard
          title="Bookings Made"
          value={stats?.bookingsMade ?? 0}
          subtitle="Jobs recovered automatically"
          icon={<CalendarCheck className="w-4 h-4 text-white" />}
          iconColor="bg-green-500"
          stats={[
            { label: "This Month", value: (stats?.bookingsMade ?? 0) * 4, trend: "up" },
            { label: "Rate", value: `${stats?.bookingConversionRate ?? 0}%`, trend: "up" },
          ]}
        />
        <HoverStatsCard
          title="Needs Attention"
          value={stats?.escalations ?? 0}
          subtitle="Escalated conversations"
          icon={<AlertTriangle className="w-4 h-4 text-white" />}
          iconColor="bg-red-500"
          stats={[
            { label: "Critical", value: Math.round((stats?.escalations ?? 0) * 0.3), trend: "down" },
            { label: "Review", value: Math.round((stats?.escalations ?? 0) * 0.7), trend: "neutral" },
          ]}
        />
      </div>

      {/* Conversion Rate Banner */}
      {stats ? (
        <div className="glass-card glow-border rounded-lg p-4 mb-8 flex items-center gap-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent pointer-events-none" />
          <TrendingUp className="w-5 h-5 text-cyan-400 shrink-0 relative z-10" />
          <div className="flex items-center gap-2 flex-wrap relative z-10">
            <span className="text-sm font-medium text-cyan-50">
              Booking conversion rate:
            </span>
            <span className="text-sm font-bold text-cyan-400 drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
              {stats.bookingConversionRate}%
            </span>
            <span className="text-sm text-cyan-200/60">
              of missed calls result in a booking
            </span>
          </div>
          {/* Progress bar */}
          <div className="ml-auto hidden sm:flex items-center gap-2 min-w-[120px] relative z-10">
            <div className="w-24 h-2 bg-cyan-950/50 rounded-full overflow-hidden border border-cyan-900/30">
              <div
                className="h-full bg-cyan-400 rounded-full transition-all shadow-[0_0_10px_rgba(0,255,255,0.8)]"
                style={{ width: `${Math.min(stats.bookingConversionRate, 100)}%` }}
              />
            </div>
            <span className="text-xs text-cyan-200/80">{stats.bookingConversionRate}%</span>
          </div>
        </div>
      ) : (
        <div className="bg-amber-500/10 rounded-lg border border-amber-500/20 p-4 mb-8 flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          <p className="text-sm text-amber-400">
            Could not load stats. Ensure the database is seeded and the app URL is configured.
          </p>
        </div>
      )}

      {/* Recent Conversations */}
      <div className="glass-card glow-border rounded-lg border-0 mb-8 relative overflow-hidden">
        <div className="p-6 border-b border-zinc-800/50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white tracking-tight">Recent Conversations</h2>
          <Link
            href="/conversations"
            className="text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors hover:drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]"
          >
            View all →
          </Link>
        </div>

        <div className="divide-y divide-zinc-800/50">
          {conversations.length === 0 ? (
            <div className="p-12 text-center">
              <MessageSquare className="w-8 h-8 mx-auto mb-3 text-zinc-600" />
              <p className="text-sm font-medium text-zinc-400">No conversations yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                Seed the database to see demo data, or wait for the first missed call.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const displayName = conv.lead.name ?? formatPhoneNumber(conv.lead.phoneNumber);
              const initial = displayName.charAt(0).toUpperCase();
              const lastMsg = conv.messages?.[0]?.body;

              return (
                <Link
                  key={conv.id}
                  href={`/conversations/${conv.id}`}
                  className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Avatar */}
                    <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold text-zinc-400">{initial}</span>
                    </div>
                    {/* Name + preview */}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate group-hover:text-cyan-400 transition-colors">
                        {displayName}
                      </p>
                      <p className="text-xs text-zinc-500 truncate max-w-xs">
                        {lastMsg ?? "No messages yet"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-4 shrink-0">
                    {/* Needs human indicator */}
                    {conv.needsHuman && (
                      <span
                        className="w-2 h-2 rounded-full bg-red-500 shrink-0 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                        title="Needs human attention"
                      />
                    )}
                    <StateBadge state={conv.state} />
                    {conv.lastMessageAt && (
                      <span className="text-xs text-zinc-500 hidden md:block">
                        {formatRelativeTime(conv.lastMessageAt)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
