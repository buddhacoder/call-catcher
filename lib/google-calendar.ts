// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Google Calendar adapter
//
// Uses an adapter pattern so the real Google API call can be swapped for a
// mock without changing any call-site code.  Set MOCK_GOOGLE_CALENDAR=true
// (the default in development) to run without real credentials.
// ─────────────────────────────────────────────────────────────────────────────

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

// ─── Public types ─────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: Date;
  end: Date;
  /** "confirmed" | "tentative" | "cancelled" */
  status: string;
}

export interface CreateEventInput {
  title: string;
  description?: string;
  start: Date;
  end: Date;
  attendeeEmail?: string;
  location?: string;
}

/** Minimal interface satisfied by both the mock and real adapters. */
export interface CalendarAdapter {
  listEvents(start: Date, end: Date): Promise<CalendarEvent[]>;
  createEvent(input: CreateEventInput): Promise<CalendarEvent>;
  deleteEvent(eventId: string): Promise<void>;
}

// ─── Mock adapter ─────────────────────────────────────────────────────────────

const mockCalendarAdapter: CalendarAdapter = {
  async listEvents(start: Date, end: Date): Promise<CalendarEvent[]> {
    logger.info("Google Calendar mock: listEvents", { start, end });
    return [];
  },

  async createEvent(input: CreateEventInput): Promise<CalendarEvent> {
    const mockId = `MOCK_CAL_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;
    logger.info("Google Calendar mock: createEvent", {
      title: input.title,
      start: input.start,
    });
    return {
      id: mockId,
      summary: input.title,
      description: input.description,
      start: input.start,
      end: input.end,
      status: "confirmed",
    };
  },

  async deleteEvent(eventId: string): Promise<void> {
    logger.info("Google Calendar mock: deleteEvent", { eventId });
  },
};

// ─── Real adapter ─────────────────────────────────────────────────────────────

/**
 * Production-ready Google Calendar adapter.
 * The googleapis integration is stubbed here and ready to be wired up once
 * OAuth credentials are configured.  All methods fall back to the mock
 * adapter in the meantime so no call-sites need to change.
 */
class GoogleCalendarAdapter implements CalendarAdapter {
  private readonly calendarId: string;

  constructor(calendarId: string) {
    this.calendarId = calendarId;
  }

  async listEvents(start: Date, end: Date): Promise<CalendarEvent[]> {
    // TODO: implement using @googleapis/calendar once OAuth flow is complete
    logger.warn(
      "Google Calendar real adapter not yet implemented, falling back to mock",
      { calendarId: this.calendarId }
    );
    return mockCalendarAdapter.listEvents(start, end);
  }

  async createEvent(input: CreateEventInput): Promise<CalendarEvent> {
    // TODO: implement using @googleapis/calendar once OAuth flow is complete
    logger.warn(
      "Google Calendar real adapter not yet implemented, falling back to mock",
      { calendarId: this.calendarId }
    );
    return mockCalendarAdapter.createEvent(input);
  }

  async deleteEvent(eventId: string): Promise<void> {
    // TODO: implement using @googleapis/calendar once OAuth flow is complete
    logger.warn(
      "Google Calendar real adapter not yet implemented, falling back to mock",
      { calendarId: this.calendarId }
    );
    return mockCalendarAdapter.deleteEvent(eventId);
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Returns the appropriate CalendarAdapter based on the MOCK_GOOGLE_CALENDAR
 * environment flag.  Import this function rather than instantiating adapters
 * directly so mock/real swapping remains a single-line change.
 */
export function getCalendarAdapter(): CalendarAdapter {
  if (env.MOCK_GOOGLE_CALENDAR) {
    return mockCalendarAdapter;
  }
  return new GoogleCalendarAdapter(env.GOOGLE_CALENDAR_ID);
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

/**
 * Builds a calendar event title from customer information.
 * Example: "Leak Repair - John Smith"  or  "Water Heater - (555) 867-5309"
 */
export function buildBookingEventTitle(
  customerName: string | null,
  serviceType: string,
  phone: string
): string {
  const displayName = customerName ?? formatPhone(phone);
  const serviceLabel = serviceType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return `${serviceLabel} - ${displayName}`;
}

function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length === 10) {
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }
  if (d.length === 11 && d.startsWith("1")) {
    return `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`;
  }
  return phone;
}
