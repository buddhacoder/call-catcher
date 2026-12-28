// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Notification service
//
// MVP: all notifications are logged to console via the structured logger.
// The handler registry pattern makes it trivial to add email, Slack, or
// push channels without touching any call-sites.
// ─────────────────────────────────────────────────────────────────────────────

import { logger } from "@/lib/logger";
import type { NotificationPayload } from "@/server/types";

export type NotificationChannel = "console" | "email" | "sms" | "slack";

// ─── Handler interface ────────────────────────────────────────────────────────

interface NotificationHandler {
  send(payload: NotificationPayload): Promise<void>;
}

// ─── Console handler (always active) ─────────────────────────────────────────

const consoleHandler: NotificationHandler = {
  async send(payload: NotificationPayload): Promise<void> {
    logger.info("NOTIFICATION", {
      type: payload.type,
      businessId: payload.businessId,
      conversationId: payload.conversationId,
      message: payload.message,
    });
  },
};

// ─── Email handler stub ───────────────────────────────────────────────────────
// Ready to wire up to Resend, SendGrid, Nodemailer, etc.

const emailHandler: NotificationHandler = {
  async send(payload: NotificationPayload): Promise<void> {
    logger.info("Email notification stub — not yet connected to a provider", {
      type: payload.type,
      message: payload.message,
    });
    // TODO: integrate email provider (Resend recommended)
    // Example:
    //   await resend.emails.send({
    //     from: "noreply@example.com",
    //     to: adminEmail,
    //     subject: payload.type,
    //     text: payload.message,
    //   });
  },
};

// ─── Handler registry ─────────────────────────────────────────────────────────
// Add handlers here to fan out to multiple channels simultaneously.

const handlers: NotificationHandler[] = [consoleHandler];

// ─── Core dispatcher ──────────────────────────────────────────────────────────

/**
 * Dispatches `payload` to all registered handlers in parallel.
 * Individual handler failures are caught and logged — they never bubble up
 * and interrupt the main workflow.
 */
export async function notify(payload: NotificationPayload): Promise<void> {
  await Promise.allSettled(
    handlers.map((handler) =>
      handler.send(payload).catch((err: unknown) => {
        logger.error("Notification handler failed", {
          error: String(err),
          type: payload.type,
        });
      })
    )
  );
}

// ─── Convenience wrappers ─────────────────────────────────────────────────────

/**
 * Fires an escalation notification when a conversation needs human attention.
 */
export async function notifyEscalation(
  businessId: string,
  conversationId: string,
  reason: string
): Promise<void> {
  await notify({
    type: "escalation",
    businessId,
    conversationId,
    message: `Conversation ${conversationId} needs human attention: ${reason}`,
    metadata: { reason },
  });
}

/**
 * Fires a booking-confirmed notification once a slot has been locked in.
 */
export async function notifyBookingConfirmed(
  businessId: string,
  conversationId: string,
  customerName: string | null,
  slotLabel: string
): Promise<void> {
  await notify({
    type: "booking_confirmed",
    businessId,
    conversationId,
    message: `New booking confirmed: ${customerName ?? "Unknown"} at ${slotLabel}`,
    metadata: { customerName, slotLabel },
  });
}

/**
 * Fires a new-lead notification when a missed call triggers the workflow.
 */
export async function notifyNewLead(
  businessId: string,
  phoneNumber: string
): Promise<void> {
  await notify({
    type: "new_lead",
    businessId,
    message: `New lead from missed call: ${phoneNumber}`,
    metadata: { phoneNumber },
  });
}
