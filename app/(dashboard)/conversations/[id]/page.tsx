// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversation detail page
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import { currentOwnerId } from "@/lib/owner";
import { findOwnedConversation } from "@/server/repositories/conversation-repository";
import { deliveryLabel } from "@/lib/text-back-policy";
import {
  ArrowLeft,
  AlertTriangle,
  Phone,
  MessageSquare,
  CalendarCheck,
  Clock,
  Wrench,
  Zap,
  ChevronRight,
} from "lucide-react";
import { StateBadge } from "@/components/conversations/state-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  formatPhoneNumber,
  formatDateTime,
  formatRelativeTime,
} from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Lead {
  name: string | null;
  phoneNumber: string;
  status: string;
}

interface Message {
  id: string;
  body: string;
  direction: "inbound" | "outbound";
  channel: string;
  deliveryStatus: string | null;
  providerErrorCode: string | null;
  createdAt: string | Date;
}

interface Call {
  id: string;
  status: string;
  direction: string;
  wasMissed: boolean;
  duration: number | null;
  createdAt: string | Date;
}

interface BookingAttempt {
  id: string;
  serviceType: string | null;
  urgency: string | null;
  confidence: number | null;
  outcome: string | null;
  failureReason: string | null;
  createdAt: string | Date;
}

interface Appointment {
  id: string;
  startTime: string | Date;
  endTime: string | Date;
  serviceType: string | null;
  status: string;
  notes: string | null;
}

interface EscalationEvent {
  id: string;
  reason: string;
  resolvedAt: string | Date | null;
  createdAt: string | Date;
}

interface ConversationDetail {
  id: string;
  state: string;
  needsHuman: boolean;
  lastMessageAt: string | Date | null;
  createdAt: string | Date;
  lead: Lead;
  messages: Message[];
  bookingAttempts: BookingAttempt[];
  appointments: Appointment[];
  escalationEvents: EscalationEvent[];
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getConversation(id: string): Promise<ConversationDetail | null> {
  const ownerId = await currentOwnerId();
  return ownerId ? findOwnedConversation(ownerId, id) : null;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ServiceTypeLabel({ type }: { type: string | null }) {
  if (!type) return <span className="text-slate-400 text-sm">—</span>;
  const labels: Record<string, string> = {
    leak: "Leak",
    clog: "Clog",
    water_heater: "Water Heater",
    sewer: "Sewer",
    install: "Installation",
    other: "Other",
  };
  return <span className="text-sm text-slate-700">{labels[type] ?? type}</span>;
}

function UrgencyBadge({ urgency }: { urgency: string | null }) {
  if (!urgency) return <span className="text-slate-400 text-sm">—</span>;
  const config: Record<string, { label: string; variant: "danger" | "warning" | "default" }> = {
    emergency: { label: "Emergency", variant: "danger" },
    urgent: { label: "Urgent", variant: "warning" },
    routine: { label: "Routine", variant: "default" },
  };
  const c = config[urgency] ?? { label: urgency, variant: "default" as const };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

function AppointmentStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; variant: "info" | "success" | "muted" | "danger" | "warning" }> = {
    scheduled: { label: "Scheduled", variant: "info" },
    confirmed: { label: "Confirmed", variant: "success" },
    completed: { label: "Completed", variant: "muted" },
    cancelled: { label: "Cancelled", variant: "danger" },
    no_show: { label: "No Show", variant: "warning" },
  };
  const c = config[status] ?? { label: status, variant: "muted" as const };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

function EscalationReasonLabel({ reason }: { reason: string }) {
  const labels: Record<string, string> = {
    low_confidence: "Low AI confidence",
    angry_customer: "Angry customer",
    unclear_request: "Unclear request",
    after_hours_emergency: "After-hours emergency",
    booking_failed: "Booking failed",
    repeated_failure: "Repeated failure",
    manual: "Manual escalation",
  };
  return <span className="text-sm text-slate-700">{labels[reason] ?? reason}</span>;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ConversationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const conv = await getConversation(id);

  if (!conv) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <Link
          href="/conversations"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to conversations
        </Link>
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center shadow-sm">
          <MessageSquare className="w-10 h-10 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">Conversation not found</p>
          <p className="text-sm text-slate-400 mt-1">
            This conversation may have been deleted or the ID is invalid.
          </p>
          <Link
            href="/conversations"
            className="inline-flex items-center gap-1 mt-4 text-sm text-blue-600 hover:text-blue-700"
          >
            Go back to conversations <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    );
  }

  const displayName =
    conv.lead.name ?? formatPhoneNumber(conv.lead.phoneNumber);
  const initial = displayName.charAt(0).toUpperCase();
  const latestBooking = conv.bookingAttempts[0] ?? null;
  const latestAppointment = conv.appointments[0] ?? null;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Back */}
      <Link
        href="/conversations"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to conversations
      </Link>

      {/* Needs Human Banner */}
      {conv.needsHuman && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 mb-6 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Needs Human Attention</p>
            <p className="text-xs text-amber-600 mt-0.5">
              This conversation has been escalated and requires a manual response.
            </p>
          </div>
        </div>
      )}

      {/* Lead Header */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <span className="text-xl font-bold text-slate-600">{initial}</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{displayName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-sm text-slate-500">
                  {formatPhoneNumber(conv.lead.phoneNumber)}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <StateBadge state={conv.state} size="md" />
                {conv.needsHuman && (
                  <Badge variant="danger">Escalated</Badge>
                )}
              </div>
            </div>
          </div>
          <div className="text-right text-xs text-slate-400">
            <p>Created {formatRelativeTime(conv.createdAt)}</p>
            {conv.lastMessageAt && (
              <p>Last message {formatRelativeTime(conv.lastMessageAt)}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: messages */}
        <div className="lg:col-span-2 space-y-6">
          {/* Message Thread */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-slate-500" />
                <CardTitle>SMS Thread</CardTitle>
                <span className="text-xs text-slate-400 ml-auto">
                  {conv.messages.length} message{conv.messages.length !== 1 ? "s" : ""}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {conv.messages.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">No messages yet.</p>
              ) : (
                <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {conv.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          msg.direction === "outbound"
                            ? "bg-blue-600 text-white rounded-br-sm"
                            : "bg-slate-100 text-slate-800 rounded-bl-sm"
                        }`}
                      >
                        <p>{msg.body}</p>
                        <p
                          className={`text-xs mt-1 ${
                            msg.direction === "outbound"
                              ? "text-blue-200"
                              : "text-slate-400"
                          }`}
                        >
                          {formatRelativeTime(msg.createdAt)}
                          {msg.direction === "outbound" && ` · ${deliveryLabel(msg.deliveryStatus)}${msg.providerErrorCode ? ` (${msg.providerErrorCode})` : ""}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Booking Attempts */}
          {conv.bookingAttempts.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-slate-500" />
                  <CardTitle>Booking Attempt</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {latestBooking && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Service Type
                      </p>
                      <ServiceTypeLabel type={latestBooking.serviceType} />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Urgency
                      </p>
                      <UrgencyBadge urgency={latestBooking.urgency} />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        AI Confidence
                      </p>
                      {latestBooking.confidence != null ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${Math.round(latestBooking.confidence * 100)}%` }}
                            />
                          </div>
                          <span className="text-sm text-slate-700">
                            {Math.round(latestBooking.confidence * 100)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-sm">—</span>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Outcome
                      </p>
                      {latestBooking.outcome ? (
                        <Badge
                          variant={
                            latestBooking.outcome === "confirmed"
                              ? "success"
                              : latestBooking.outcome === "failed"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {latestBooking.outcome.charAt(0).toUpperCase() +
                            latestBooking.outcome.slice(1)}
                        </Badge>
                      ) : (
                        <span className="text-slate-400 text-sm">Pending</span>
                      )}
                    </div>
                    {latestBooking.failureReason && (
                      <div className="col-span-2">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                          Failure Reason
                        </p>
                        <p className="text-sm text-red-600">{latestBooking.failureReason}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: sidebar info */}
        <div className="space-y-6">
          {/* Appointment Card */}
          {latestAppointment ? (
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-green-600" />
                  <CardTitle className="text-green-700">Appointment</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Date &amp; Time
                    </p>
                    <p className="text-sm text-slate-800 font-medium">
                      {formatDateTime(latestAppointment.startTime)}
                    </p>
                  </div>
                  {latestAppointment.serviceType && (
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Service
                      </p>
                      <ServiceTypeLabel type={latestAppointment.serviceType} />
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Status
                    </p>
                    <AppointmentStatusBadge status={latestAppointment.status} />
                  </div>
                  {latestAppointment.notes && (
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Notes
                      </p>
                      <p className="text-xs text-slate-600">{latestAppointment.notes}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-6 text-center">
                <CalendarCheck className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                <p className="text-xs text-slate-400">No appointment booked yet</p>
              </CardContent>
            </Card>
          )}

          {/* Escalation Events */}
          {conv.escalationEvents.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <CardTitle>Escalations</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-3">
                  {conv.escalationEvents.map((evt) => (
                    <li key={evt.id} className="text-sm">
                      <div className="flex items-start gap-2">
                        <span
                          className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                            evt.resolvedAt ? "bg-green-400" : "bg-red-400"
                          }`}
                        />
                        <div>
                          <EscalationReasonLabel reason={evt.reason} />
                          <p className="text-xs text-slate-400 mt-0.5">
                            {formatRelativeTime(evt.createdAt)}
                            {evt.resolvedAt && (
                              <span className="text-green-600 ml-2">
                                · Resolved {formatRelativeTime(evt.resolvedAt)}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Timeline info */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <CardTitle>Timeline</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Created</span>
                  <span className="text-slate-700 font-medium">
                    {formatRelativeTime(conv.createdAt)}
                  </span>
                </div>
                {conv.lastMessageAt && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Last message</span>
                    <span className="text-slate-700 font-medium">
                      {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Messages</span>
                  <span className="text-slate-700 font-medium">{conv.messages.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Booking attempts</span>
                  <span className="text-slate-700 font-medium">
                    {conv.bookingAttempts.length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
