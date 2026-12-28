// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — General utility functions
// ─────────────────────────────────────────────────────────────────────────────

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

// ─── Tailwind class merging ───────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ─── Phone number helpers ─────────────────────────────────────────────────────

/**
 * Formats a raw phone number for display: "(555) 867-5309"
 * Handles 10-digit and 11-digit (with leading 1) US numbers.
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    const num = cleaned.slice(1);
    return `(${num.slice(0, 3)}) ${num.slice(3, 6)}-${num.slice(6)}`;
  }
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone; // return as-is if format is unrecognised
}

/**
 * Normalises a US phone number to E.164 format: "+15558675309"
 * Returns the original string unchanged if it cannot be normalised.
 */
export function normalizePhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) return `+1${cleaned}`;
  if (cleaned.length === 11 && cleaned.startsWith("1")) return `+${cleaned}`;
  return phone;
}

// ─── Date / time formatting ───────────────────────────────────────────────────

/** "3 hours ago", "in 2 days", etc. */
export function formatRelativeTime(date: Date | string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

/** "Mar 20, 2026 at 9:00 AM EDT" */
export function formatDateTime(
  date: Date | string,
  timezone = "America/New_York"
): string {
  return formatInTimeZone(
    new Date(date),
    timezone,
    "MMM d, yyyy 'at' h:mm a zzz"
  );
}

/** "Monday, Mar 20 at 9:00 AM" — used in slot selection SMS */
export function formatTimeSlot(
  date: Date | string,
  timezone = "America/New_York"
): string {
  return formatInTimeZone(new Date(date), timezone, "EEEE, MMM d 'at' h:mm a");
}

/** "Mar 20, 2026" */
export function formatDate(date: Date | string): string {
  return format(new Date(date), "MMM d, yyyy");
}

// ─── Text analysis helpers ────────────────────────────────────────────────────

/**
 * Returns true if the string is blank, too short, or consists only of
 * punctuation / symbols (i.e. not useful as a problem description).
 */
export function isEmptyOrNonsense(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (trimmed.length < 2) return true;
  if (/^[^a-zA-Z0-9]+$/.test(trimmed)) return true;
  return false;
}

/**
 * Returns true if the message text contains words or phrases that indicate
 * an emergency plumbing situation requiring immediate attention.
 */
export function containsEmergencyTerms(text: string): boolean {
  const lower = text.toLowerCase();
  const emergencyTerms = [
    "flood",
    "flooding",
    "burst",
    "burst pipe",
    "no water",
    "water everywhere",
    "gushing",
    "emergency",
    "urgent",
    "asap",
    "right now",
    "overflowing",
    "sewage",
    "sewage backup",
    "raw sewage",
    "gas smell",
    "no heat",
  ];
  return emergencyTerms.some((term) => lower.includes(term));
}

/**
 * Returns true if the message text contains frustration signals that may
 * indicate the customer wants to cancel or speak to a human.
 */
export function containsAngryLanguage(text: string): boolean {
  const lower = text.toLowerCase();
  const angryTerms = [
    "this is ridiculous",
    "terrible",
    "unacceptable",
    "disgusting",
    "worst",
    "hate",
    "stupid",
    "idiot",
    "wtf",
    "wtf is this",
    "forget it",
    "never mind",
    "cancel",
    "going elsewhere",
  ];
  return angryTerms.some((term) => lower.includes(term));
}

// ─── String helpers ───────────────────────────────────────────────────────────

/** Truncates text to maxLength characters, appending "..." if needed. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 3)}...`;
}

// ─── Async helpers ────────────────────────────────────────────────────────────

/** Promise-based sleep. Use sparingly — prefer event-driven patterns. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
