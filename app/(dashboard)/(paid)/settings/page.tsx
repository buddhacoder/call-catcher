import { currentOwnerId } from "@/lib/owner";
import { db } from "@/lib/db";
// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Settings page (Server Component wrapper)
// ─────────────────────────────────────────────────────────────────────────────

import { Settings } from "lucide-react";
import { SettingsForm } from "./settings-form";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BusinessSettings {
  id: string;
  businessId: string;
  timezone: string;
  autoResponseEnabled: boolean;
  bookingBufferMinutes: number;
  emergencyEscalationEnabled: boolean;
  missedCallSmsTemplate: string | null;
  businessHoursJson: Record<
    string,
    { open: boolean; openTime: string; closeTime: string }
  >;
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getSettings(): Promise<BusinessSettings | null> {
  const ownerId = await currentOwnerId();
  if (!ownerId) return null;
  const business = await db.business.findFirst({ where: { userId: ownerId }, orderBy: { createdAt: "asc" }, include: { settings: true } });
  const settings = business?.settings;
  return settings ? { ...settings, businessHoursJson: settings.businessHoursJson as unknown as BusinessSettings["businessHoursJson"] } : null;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <div className="p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <Settings className="w-6 h-6 text-slate-600" />
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        </div>
        <p className="text-slate-500">
          Configure how CallCatcher responds to missed calls and books appointments.
        </p>
      </div>

      {settings === null ? (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-5 text-sm text-amber-800">
          Could not load settings. Ensure the database is seeded and your environment is
          configured correctly.
        </div>
      ) : (
        <SettingsForm initialSettings={settings} />
      )}
    </div>
  );
}
