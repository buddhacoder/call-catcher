// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Settings service
// ─────────────────────────────────────────────────────────────────────────────

import { getBusinessSettings } from "@/server/repositories/business-repository";
import { DEFAULT_BUSINESS_HOURS } from "@/lib/slot-engine";
import type { BusinessHours } from "@/server/types";

export interface ResolvedSettings {
  timezone: string;
  autoResponseEnabled: boolean;
  bookingBufferMinutes: number;
  emergencyEscalationEnabled: boolean;
  missedCallSmsTemplate: string | null;
  replyMode: string;
  businessHours: BusinessHours;
}

export async function getResolvedSettings(businessId: string): Promise<ResolvedSettings> {
  const settings = await getBusinessSettings(businessId);

  return {
    timezone: settings?.timezone ?? "America/New_York",
    autoResponseEnabled: settings?.autoResponseEnabled ?? true,
    bookingBufferMinutes: settings?.bookingBufferMinutes ?? 60,
    emergencyEscalationEnabled: settings?.emergencyEscalationEnabled ?? true,
    missedCallSmsTemplate: settings?.missedCallSmsTemplate ?? null,
    replyMode: settings?.replyMode ?? "human",
    businessHours: (settings?.businessHoursJson as BusinessHours | null) ?? DEFAULT_BUSINESS_HOURS,
  };
}

/**
 * Returns true when `date` falls within the business's configured operating
 * hours for that day of the week, using the business's local timezone.
 */
export function isWithinBusinessHours(
  date: Date,
  businessHours: BusinessHours,
  timezone: string
): boolean {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { toZonedTime } = require("date-fns-tz") as { toZonedTime: (d: Date, tz: string) => Date };
  const zoned = toZonedTime(date, timezone);
  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ] as const;
  const dayName = dayNames[zoned.getDay()] as keyof BusinessHours;
  const hours = businessHours[dayName];

  if (!hours.open) return false;

  const [openH, openM] = hours.openTime.split(":").map(Number);
  const [closeH, closeM] = hours.closeTime.split(":").map(Number);
  const currentMinutes = zoned.getHours() * 60 + zoned.getMinutes();
  const openMinutes = (openH ?? 8) * 60 + (openM ?? 0);
  const closeMinutes = (closeH ?? 18) * 60 + (closeM ?? 0);

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}
