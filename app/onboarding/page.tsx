import { branding } from '@/lib/branding'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import OnboardingForm from './onboarding-form'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Security layer: Ensure they actually paid, and ensure they don't already have a business.
  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { 
      subscriptionStatus: true,
      businesses: { select: { id: true } }
    }
  })

  if (dbUser?.subscriptionStatus !== 'active') {
    redirect('/paywall')
  }

  if (dbUser.businesses.length > 0) {
    redirect('/dashboard') // Already initialized!
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-neutral-200">
      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-cyan-900/[0.04] rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative w-full max-w-xl z-10 px-6 sm:px-0">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tighter">
            Initialize Your AI Shield
          </h1>
          <p className="text-sm text-neutral-400 max-w-md mx-auto leading-relaxed">
            Payment successful. Now, let's deploy your 24/7 AI Receptionist. 
            Choose your local area code, and we'll automatically provision a direct Twilio pipeline.
          </p>
        </div>

        <OnboardingForm />

        <p className="mt-8 text-center text-xs text-neutral-600 px-8">
          This process is completely hands-free. We will automatically seek out 
          and register an enterprise-grade local phone number on your behalf.
        </p>
      </div>
    </div>
  )
}
