import { currentOwnerId } from "@/lib/owner";
import { db } from "@/lib/db";
import { listUpcomingAppointments } from "@/server/repositories/appointment-repository";
// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Appointments list page
// ─────────────────────────────────────────────────────────────────────────────

import { Calendar, Wrench, Clock, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatPhoneNumber } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AppointmentRow {
  id: string;
  startTime: string | Date;
  endTime: string | Date;
  serviceType: string | null;
  status: string;
  notes: string | null;
  lead: {
    name: string | null;
    phoneNumber: string;
  };
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getAppointments(): Promise<AppointmentRow[]> {
  const ownerId = await currentOwnerId();
  if (!ownerId) return [];
  const business = await db.business.findFirst({ where: { userId: ownerId }, orderBy: { createdAt: "asc" } });
  return business ? listUpcomingAppointments(business.id, 50) : [];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const STATUS_VARIANTS: Record<
  string,
  { label: string; variant: "info" | "success" | "muted" | "danger" | "warning" }
> = {
  scheduled: { label: "Scheduled", variant: "info" },
  confirmed: { label: "Confirmed", variant: "success" },
  completed: { label: "Completed", variant: "muted" },
  cancelled: { label: "Cancelled", variant: "danger" },
  no_show: { label: "No Show", variant: "warning" },
};

const SERVICE_LABELS: Record<string, string> = {
  leak: "Leak Repair",
  clog: "Drain Clog",
  water_heater: "Water Heater",
  sewer: "Sewer Line",
  install: "Installation",
  other: "Other",
};

function ServiceIcon({ type }: { type: string | null }) {
  // Simple label with icon
  const label = type ? (SERVICE_LABELS[type] ?? type) : "Unspecified";
  return (
    <div className="flex items-center gap-1.5">
      <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      <span className="text-sm text-slate-700">{label}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AppointmentsPage() {
  const appointments = await getAppointments();

  // Group by date for a nicer display
  const grouped = appointments.reduce<Record<string, AppointmentRow[]>>((acc, apt) => {
    const dateKey = new Date(apt.startTime).toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(apt);
    return acc;
  }, {});

  const dateKeys = Object.keys(grouped);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Appointments</h1>
        <p className="text-slate-500 mt-1">
          Upcoming jobs booked automatically by CallCatcher.
        </p>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {(["scheduled", "confirmed", "completed", "cancelled"] as const).map((s) => {
          const count = appointments.filter((a) => a.status === s).length;
          const cfg = STATUS_VARIANTS[s];
          return (
            <div
              key={s}
              className="bg-white rounded-lg border border-slate-200 p-4 text-center shadow-sm"
            >
              <p className="text-2xl font-bold text-slate-900">{count}</p>
              <Badge variant={cfg.variant} className="mt-1">
                {cfg.label}
              </Badge>
            </div>
          );
        })}
      </div>

      {/* Content */}
      {appointments.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-12 text-center">
          <Calendar className="w-10 h-10 mx-auto mb-3 text-slate-300" />
          <p className="text-base font-semibold text-slate-600">No upcoming appointments</p>
          <p className="text-sm text-slate-400 mt-1">
            Appointments will appear here once leads are booked through CallCatcher.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {dateKeys.map((dateKey) => {
            const dayApts = grouped[dateKey];
            const dateLabel = new Date(dateKey).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            });

            return (
              <div key={dateKey}>
                {/* Day heading */}
                <div className="flex items-center gap-3 mb-3">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
                    {dateLabel}
                  </h2>
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs text-slate-400">
                    {dayApts.length} appointment{dayApts.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {/* Appointment cards */}
                <div className="grid gap-3">
                  {dayApts.map((apt) => {
                    const displayName =
                      apt.lead.name ?? formatPhoneNumber(apt.lead.phoneNumber);
                    const initial = displayName.charAt(0).toUpperCase();
                    const cfg = STATUS_VARIANTS[apt.status] ?? STATUS_VARIANTS.scheduled;

                    return (
                      <div
                        key={apt.id}
                        className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 flex items-center gap-4"
                      >
                        {/* Status accent bar */}
                        <div
                          className={`w-1 self-stretch rounded-full ${
                            apt.status === "confirmed"
                              ? "bg-green-400"
                              : apt.status === "cancelled"
                              ? "bg-red-400"
                              : apt.status === "completed"
                              ? "bg-slate-300"
                              : "bg-blue-400"
                          }`}
                        />

                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          <span className="text-sm font-semibold text-slate-600">{initial}</span>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {displayName}
                            </span>
                          </div>
                          <ServiceIcon type={apt.serviceType} />
                          {apt.notes && (
                            <p className="text-xs text-slate-400 mt-1 truncate">{apt.notes}</p>
                          )}
                        </div>

                        {/* Time + status */}
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <Badge variant={cfg.variant}>{cfg.label}</Badge>
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            <span>
                              {new Date(apt.startTime).toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                              {" – "}
                              {new Date(apt.endTime).toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
