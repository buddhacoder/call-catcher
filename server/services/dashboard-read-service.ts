import { db } from "@/lib/db";
import { countMissedCallsToday } from "@/server/repositories/call-repository";
import { countConversations } from "@/server/repositories/conversation-repository";
import { countBookingsMade } from "@/server/repositories/appointment-repository";

export async function getOwnedDashboardStats(ownerId: string) {
  const business = await db.business.findFirst({ where: { userId: ownerId }, orderBy: { createdAt: "asc" } });
  if (!business) return null;
  const [missedCallsToday, activeConversations, bookingsMade, escalations, booked] = await Promise.all([
    countMissedCallsToday(business.id),
    countConversations(business.id, { states: ["awaiting_problem_description", "awaiting_classification", "awaiting_clarification", "awaiting_slot_selection"] }),
    countBookingsMade(business.id), countConversations(business.id, { states: ["escalated"] }),
    countConversations(business.id, { states: ["booked"] }),
  ]);
  return { missedCallsToday, activeConversations, bookingsMade, escalations,
    bookingConversionRate: booked > 0 ? Math.round((bookingsMade / (bookingsMade + activeConversations + escalations)) * 100) : 0 };
}
