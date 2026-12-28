// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Message repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import type { Message, MessageDirection, MessageChannel } from "@prisma/client";

export async function createMessage(data: {
  conversationId: string;
  direction: MessageDirection;
  channel?: MessageChannel;
  body: string;
  twilioMessageSid?: string;
  aiTagsJson?: Record<string, unknown>;
  deliveryStatus?: string;
  providerErrorCode?: string;
}): Promise<Message> {
  return db.message.create({
    data: {
      conversationId: data.conversationId,
      direction: data.direction,
      channel: data.channel ?? "sms",
      body: data.body,
      twilioMessageSid: data.twilioMessageSid,
      deliveryStatus: data.deliveryStatus,
      providerErrorCode: data.providerErrorCode,
      aiTagsJson: (data.aiTagsJson as any) ?? undefined,
    },
  });
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  return db.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}

export async function getLastInboundMessage(conversationId: string): Promise<Message | null> {
  return db.message.findFirst({
    where: { conversationId, direction: "inbound" },
    orderBy: { createdAt: "desc" },
  });
}
