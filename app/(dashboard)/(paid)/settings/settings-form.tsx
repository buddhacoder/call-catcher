"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Settings form (Client Component)
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Save, CheckCircle, XCircle, ToggleLeft, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BusinessSettings } from "./page";

// ─── Constants ────────────────────────────────────────────────────────────────

const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Phoenix", label: "Mountain Time – Arizona (no DST)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "America/Anchorage", label: "Alaska Time (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii Time (HT)" },
];

const DAYS_OF_WEEK = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
] as const;

type DayKey = (typeof DAYS_OF_WEEK)[number]["key"];

interface DayHours {
  open: boolean;
  openTime: string;
  closeTime: string;
}

// ─── Toggle component ─────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        {description && <p className="text-xs text-zinc-400 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="flex items-center gap-1.5 transition-colors"
        aria-checked={checked}
        role="switch"
      >
        {checked ? (
          <>
            <ToggleRight className="w-8 h-8 text-blue-600" />
            <span className="text-xs font-medium text-blue-600 w-8">On</span>
          </>
        ) : (
          <>
            <ToggleLeft className="w-8 h-8 text-slate-400" />
            <span className="text-xs font-medium text-slate-400 w-8">Off</span>
          </>
        )}
      </button>
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────────

export function SettingsForm({
  initialSettings,
}: {
  initialSettings: BusinessSettings;
}) {
  const [autoResponse, setAutoResponse] = useState(
    initialSettings.autoResponseEnabled
  );
  const [emergencyEscalation, setEmergencyEscalation] = useState(
    initialSettings.emergencyEscalationEnabled
  );
  const [smsTemplate, setSmsTemplate] = useState(
    initialSettings.missedCallSmsTemplate || ""
  );
  const [bufferMinutes, setBufferMinutes] = useState(
    initialSettings.bookingBufferMinutes
  );
  const [timezone, setTimezone] = useState(initialSettings.timezone);
  const [businessHours, setBusinessHours] = useState<Record<DayKey, DayHours>>(
    () => {
      const raw = initialSettings.businessHoursJson as Record<string, DayHours>;
      return DAYS_OF_WEEK.reduce((acc, { key }) => {
        acc[key] = raw[key] ?? { open: false, openTime: "08:00", closeTime: "18:00" };
        return acc;
      }, {} as Record<DayKey, DayHours>);
    }
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  function updateDay(day: DayKey, patch: Partial<DayHours>) {
    setBusinessHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], ...patch },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoResponseEnabled: autoResponse,
          emergencyEscalationEnabled: emergencyEscalation,
          missedCallSmsTemplate: smsTemplate || null,
          bookingBufferMinutes: bufferMinutes,
          timezone,
          businessHoursJson: businessHours,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? "Failed to save settings");
      }
      setFeedback({ type: "success", message: "Settings saved successfully." });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "An unexpected error occurred.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          {feedback.message}
        </div>
      )}

      {/* Automation Settings */}
      <Card className="glass-card glow-border cyan-shadow border-0 bg-transparent relative overflow-hidden mb-8">
        <CardHeader>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">Automation</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-zinc-800/50">
          <Toggle
            checked={autoResponse}
            onChange={setAutoResponse}
            label="Auto-response enabled"
            description="Automatically send SMS replies to missed callers."
          />
          <Toggle
            checked={emergencyEscalation}
            onChange={setEmergencyEscalation}
            label="Emergency escalation"
            description="Immediately escalate conversations that contain emergency keywords."
          />
          <div className="py-6 border-t border-zinc-800/50">
            <label htmlFor="smsTemplate" className="block text-sm font-medium text-white mb-1">
              Custom SMS Template
            </label>
            <p className="text-xs text-zinc-400 mb-4">
              The exact text message the AI will send to callers 3 seconds after they hang up.
            </p>
            <textarea
              id="smsTemplate"
              rows={3}
              placeholder="Hi, you just called Dr. Rey and we are currently unavailable. How can our team help you today?"
              value={smsTemplate}
              onChange={(e) => setSmsTemplate(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-black/40 px-3 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400 transition-colors"
            />
          </div>
        </CardContent>
      </Card>

      {/* Scheduling Settings */}
      <Card className="glass-card glow-border cyan-shadow border-0 bg-transparent relative overflow-hidden mb-8">
        <CardHeader>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">Scheduling</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Buffer minutes */}
          <div>
            <label
              htmlFor="bufferMinutes"
              className="block text-sm font-medium text-white mb-1"
            >
              Booking buffer (minutes)
            </label>
            <p className="text-xs text-zinc-400 mb-3">
              Minimum gap between appointments to allow for travel and setup time.
            </p>
            <div className="flex items-center gap-3">
              <input
                id="bufferMinutes"
                type="number"
                min={0}
                max={480}
                step={15}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
                className="w-28 h-10 rounded-md border border-zinc-800 bg-black/40 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400 transition-colors"
              />
              <span className="text-sm text-zinc-400">minutes</span>
            </div>
          </div>

          {/* Timezone */}
          <div>
            <label
              htmlFor="timezone"
              className="block text-sm font-medium text-white mb-1"
            >
              Timezone
            </label>
            <p className="text-xs text-zinc-400 mb-3">
              Used for scheduling appointments and determining business hours.
            </p>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 rounded-md border border-zinc-800 bg-black/40 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400 transition-colors"
            >
              {US_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Business Hours */}
      <Card className="glass-card glow-border cyan-shadow border-0 bg-transparent relative overflow-hidden mb-8">
        <CardHeader>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">Business Hours</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-zinc-800/50">
            {DAYS_OF_WEEK.map(({ key, label }) => {
              const day = businessHours[key];
              return (
                <div key={key} className="flex items-center gap-4 px-6 py-4">
                  {/* Day label + toggle */}
                  <div className="w-28 flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateDay(key, { open: !day.open })}
                      aria-checked={day.open}
                      role="switch"
                      className="shrink-0"
                    >
                      {day.open ? (
                        <ToggleRight className="w-6 h-6 text-blue-600" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-slate-400" />
                      )}
                    </button>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        day.open ? "text-white" : "text-zinc-600"
                      )}
                    >
                      {label}
                    </span>
                  </div>

                  {/* Time inputs */}
                  {day.open ? (
                    <div className="flex items-center gap-3">
                      <input
                        type="time"
                        value={day.openTime}
                        onChange={(e) => updateDay(key, { openTime: e.target.value })}
                        className="h-9 rounded border border-zinc-800 bg-black/40 px-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-colors"
                      />
                      <span className="text-zinc-500 text-sm">to</span>
                      <input
                        type="time"
                        value={day.closeTime}
                        onChange={(e) => updateDay(key, { closeTime: e.target.value })}
                        className="h-9 rounded border border-zinc-800 bg-black/40 px-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-colors"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-zinc-600 italic">Closed</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end mt-8">
        <Button
          onClick={handleSave}
          isLoading={saving}
          size="lg"
          className="min-w-[140px] bg-cyan-500 hover:bg-cyan-400 text-black font-semibold shadow-[0_0_20px_rgba(0,255,255,0.4)] transition-all"
        >
          <Save className="w-4 h-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  );
}
