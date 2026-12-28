// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Server-Side TypeScript Types
// ─────────────────────────────────────────────────────────────────────────────

// Re-export Prisma-generated types
export type {
  Business,
  BusinessSettings,
  Lead,
  Call,
  Conversation,
  Message,
  BookingAttempt,
  Appointment,
  EscalationEvent,
  ConversationState,
  LeadStatus,
  CallDirection,
  CallStatus,
  ServiceType,
  Urgency,
  MessageDirection,
  MessageChannel,
  BookingOutcome,
  AppointmentStatus,
  EscalationReason,
} from "@prisma/client";

import type {
  Conversation,
  Lead,
  Call,
  Message,
  BookingAttempt,
  EscalationEvent,
  Appointment,
  ConversationState,
  ServiceType,
  Urgency,
} from "@prisma/client";

// ─────────────────────────────────────────────────────────────────────────────
// Slot types
// ─────────────────────────────────────────────────────────────────────────────

export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  /** Human-readable label, e.g. "Monday, Mar 20 at 9:00 AM" */
  label: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Classification result
// ─────────────────────────────────────────────────────────────────────────────

export interface ClassificationResult {
  serviceType: ServiceType;
  urgency: Urgency;
  /** Confidence score between 0 and 1 */
  confidence: number;
  needsHumanEscalation: boolean;
  escalationReason?: string;
  /** Brief one-sentence summary of the issue */
  summary: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Enriched / relational types
// ─────────────────────────────────────────────────────────────────────────────

export type ConversationWithRelations = Conversation & {
  lead: Lead;
  messages: Message[];
  bookingAttempts: BookingAttempt[];
  escalationEvents: EscalationEvent[];
  appointments: Appointment[];
};

export type LeadWithRelations = Lead & {
  calls: Call[];
  conversations: ConversationWithRelations[];
};

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard stats
// ─────────────────────────────────────────────────────────────────────────────

export interface DashboardStats {
  missedCallsToday: number;
  activeConversations: number;
  bookingsMade: number;
  escalations: number;
  /** As a percentage, e.g. 42.5 means 42.5 % */
  bookingConversionRate: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// State machine
// ─────────────────────────────────────────────────────────────────────────────

export interface StateTransition {
  from: ConversationState;
  to: ConversationState;
  trigger: string;
  timestamp: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// Business hours
// ─────────────────────────────────────────────────────────────────────────────

export interface DayHours {
  open: boolean;
  /** 24-hour time string, e.g. "08:00" */
  openTime: string;
  /** 24-hour time string, e.g. "18:00" */
  closeTime: string;
}

export interface BusinessHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

// ─────────────────────────────────────────────────────────────────────────────
// Twilio webhook payloads (typed)
// ─────────────────────────────────────────────────────────────────────────────

export interface TwilioCallWebhookPayload {
  CallSid: string;
  AccountSid: string;
  From: string;
  To: string;
  CallStatus: string;
  Direction: string;
  Duration?: string;
  RecordingUrl?: string;
}

export interface TwilioSmsWebhookPayload {
  MessageSid: string;
  AccountSid: string;
  From: string;
  To: string;
  Body: string;
  NumSegments?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Slot engine
// ─────────────────────────────────────────────────────────────────────────────

export interface SlotEngineInput {
  businessHours: BusinessHours;
  timezone: string;
  existingAppointments: Array<{ startTime: Date; endTime: Date }>;
  bufferMinutes: number;
  /** Number of calendar days ahead to search. Default: 3 */
  daysAhead?: number;
  /** How many slots to offer per day. Default: 2 */
  slotsPerDay?: number;
  /** Length of each appointment in minutes. Default: 60 */
  appointmentDurationMinutes?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Notifications
// ─────────────────────────────────────────────────────────────────────────────

export interface NotificationPayload {
  type: "escalation" | "booking_confirmed" | "new_lead";
  businessId: string;
  conversationId?: string;
  message: string;
  metadata?: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Generic API response wrapper
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
