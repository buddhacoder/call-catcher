import { env } from "@/lib/env";

export function canTextBack(to: string): boolean {
  if (!/^\+[1-9]\d{7,14}$/.test(to)) return false;
  return env.TEXT_BACK_MODE === "live" ||
    (env.TEXT_BACK_MODE === "test" && to === env.TEXT_BACK_TEST_RECIPIENT);
}

export function openingText(name: string, template: string | null): string {
  return template
    ? template.replaceAll("{{businessName}}", name)
    : `Hi, this is ${name}. Sorry I missed your call. Please reply here with what you need, and I'll get back to you. Reply STOP to opt out.`;
}

export function optOutCommand(body: string, type?: string): "stop" | "start" | "help" | null {
  const command = body.trim().toUpperCase();
  if (type === "STOP" || ["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "REVOKE", "OPTOUT"].includes(command)) return "stop";
  if (type === "START" || ["START", "UNSTOP", "YES"].includes(command)) return "start";
  if (type === "HELP" || ["HELP", "INFO"].includes(command)) return "help";
  return null;
}

const PROVIDER_PROGRESS: Record<string, number> = {
  accepted: 0, queued: 1, sending: 2, sent: 3,
  delivered: 4, undelivered: 4, failed: 4, read: 5,
};

export function acceptsDeliveryUpdate(current: string | null, next: string): boolean {
  if (!(next in PROVIDER_PROGRESS)) return false;
  if (["delivered", "undelivered", "failed", "read", "suppressed", "mocked"].includes(current ?? "")) return false;
  return PROVIDER_PROGRESS[next] >= (PROVIDER_PROGRESS[current ?? ""] ?? -1);
}

export function deliveryLabel(status: string | null): string {
  const labels: Record<string, string> = {
    pending: "Pending", dispatching: "Delivery unknown — checking required", unknown: "Delivery unknown — checking required",
    retryable: "Rejected — retry pending", rejected: "Rejected", accepted: "Accepted by provider",
    queued: "Queued by provider", sending: "Sending", sent: "Sent — delivery unconfirmed",
    delivered: "Delivered", undelivered: "Undelivered", failed: "Failed", suppressed: "Suppressed",
    mocked: "Simulated — no text sent", read: "Read", received: "Received",
  };
  return labels[status ?? ""] ?? "Delivery unverified";
}
