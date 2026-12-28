// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Conversation repository
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "@/lib/db";
import type { Conversation, ConversationState } from "@prisma/client";
import type { ConversationWithRelations } from "@/server/types";

export async function findConversationById(id: string): Promise<Conversation | null> {
  return db.conversation.findUnique({ where: { id } });
}

export async function findConversationWithRelations(id: string): Promise<ConversationWithRelations | null> {
  return db.conversation.findUnique({
    where: { id },
    include: {
      lead: true,
      messages: { orderBy: { createdAt: "asc" } },
      bookingAttempts: { orderBy: { createdAt: "desc" } },
      escalationEvents: { orderBy: { createdAt: "desc" } },
      appointments: { orderBy: { createdAt: "desc" } },
    },
  }) as Promise<ConversationWithRelations | null>;
}

export async function findActiveConversationForLead(
  businessId: string,
  leadId: string
): Promise<Conversation | null> {
  return db.conversation.findFirst({
    where: {
      businessId,
      leadId,
      state: { notIn: ["booked", "closed_no_response"] },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createConversation(
  businessId: string,
  leadId: string
): Promise<Conversation> {
  return db.conversation.create({
    data: {
      businessId,
      leadId,
      state: "new_missed_call",
      needsHuman: false,
    },
  });
}

export async function updateConversationState(
  id: string,
  state: ConversationState,
  needsHuman?: boolean
): Promise<Conversation> {
  return db.conversation.update({
    where: { id },
    data: {
      state,
      ...(needsHuman !== undefined && { needsHuman }),
      lastMessageAt: new Date(),
    },
  });
}

export async function markConversationNeedsHuman(id: string): Promise<Conversation> {
  return db.conversation.update({
    where: { id },
    data: { needsHuman: true, state: "escalated" },
  });
}

export async function listConversations(
  businessId: string,
  filters?: { needsHuman?: boolean; states?: ConversationState[] },
  limit = 50,
  offset = 0
): Promise<ConversationWithRelations[]> {
  return db.conversation.findMany({
    where: {
      businessId,
      ...(filters?.needsHuman !== undefined && { needsHuman: filters.needsHuman }),
      ...(filters?.states && { state: { in: filters.states } }),
    },
    include: {
      lead: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      bookingAttempts: { orderBy: { createdAt: "desc" }, take: 1 },
      escalationEvents: { orderBy: { createdAt: "desc" }, take: 1 },
      appointments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
    take: limit,
    skip: offset,
  }) as Promise<ConversationWithRelations[]>;
}

export async function countConversations(
  businessId: string,
  filters?: { needsHuman?: boolean; states?: ConversationState[] }
): Promise<number> {
  return db.conversation.count({
    where: {
      businessId,
      ...(filters?.needsHuman !== undefined && { needsHuman: filters.needsHuman }),
      ...(filters?.states && { state: { in: filters.states } }),
    },
  });
}

export async function listOwnedConversations(userId: string, needsHuman?: boolean, limit = 100, offset = 0) {
  return db.conversation.findMany({
    where: { business: { userId }, ...(needsHuman !== undefined ? { needsHuman } : {}) },
    include: { lead: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { lastMessageAt: { sort: "desc", nulls: "last" } }, take: limit, skip: offset,
  });
}

export async function findOwnedConversation(userId: string, id: string) {
  return db.conversation.findFirst({
    where: { id, business: { userId } },
    include: {
      lead: true, messages: { orderBy: { createdAt: "asc" } },
      bookingAttempts: { orderBy: { createdAt: "desc" } },
      escalationEvents: { orderBy: { createdAt: "desc" } }, appointments: { orderBy: { createdAt: "desc" } },
    },
  });
}
