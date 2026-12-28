import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export default async function PaidLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { 
      subscriptionStatus: true,
      businesses: { select: { id: true } }
    }
  });

  // Force users to pay before accessing the dashboard
  if (dbUser?.subscriptionStatus !== 'active') {
    redirect('/paywall');
  }

  // Phase 3: Zero-Touch Twilio Provisioning Interception
  // If the user paid but has no active business/number, route to onboarding.
  if (dbUser.businesses.length === 0) {
    redirect('/onboarding');
  }

  return children;
}
