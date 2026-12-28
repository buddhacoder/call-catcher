import { branding } from '@/lib/branding'
import { ArrowRight, ShieldCheck, Zap, PhoneCall } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'

export default async function PaywallPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { subscriptionStatus: true }
  })

  if (dbUser?.subscriptionStatus === 'active') {
    redirect('/dashboard')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-neutral-200">
      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-900/[0.05] rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative w-full max-w-lg z-10 px-6 sm:px-0">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tighter">
            Unlock Full Access
          </h1>
          <p className="text-sm text-neutral-400">
            Stop fighting with tech. Upgrade to {branding.productName} and reclaim your time.
          </p>
        </div>

        <div className="backdrop-blur-xl bg-neutral-950/80 border border-neutral-800/50 p-8 rounded-2xl shadow-[0_0_40px_-15px_rgba(255,255,255,0.05)] shadow-cyan-500/10 ring-1 ring-white/10">
          <div className="flex items-center justify-between mb-8 pb-8 border-b border-neutral-800">
            <div>
              <h2 className="text-2xl font-semibold text-white">Pro Plan</h2>
              <p className="text-sm text-neutral-500">Everything you need.</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold text-white">$99</span>
              <span className="text-neutral-500">/mo</span>
            </div>
          </div>
          
          <ul className="space-y-4 mb-8">
            <li className="flex items-center text-sm text-neutral-300">
              <PhoneCall className="h-5 w-5 mr-3 text-cyan-400" />
              <span>Dedicated AI Phone Receptionist</span>
            </li>
            <li className="flex items-center text-sm text-neutral-300">
              <Zap className="h-5 w-5 mr-3 text-cyan-400" />
              <span>Instant Call-to-Text Booking</span>
            </li>
            <li className="flex items-center text-sm text-neutral-300">
              <ShieldCheck className="h-5 w-5 mr-3 text-cyan-400" />
              <span>24/7 Availability &amp; Support</span>
            </li>
          </ul>

          <form action="/api/stripe/checkout" method="POST">
            <button
              type="submit"
              className="group relative flex w-full justify-center items-center py-4 px-4 border border-transparent text-sm font-semibold rounded-xl text-black bg-cyan-400 hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-black transition-all overflow-hidden"
            >
              <span className="relative z-10 flex items-center shadow-sm">
                Unlock {branding.productName}
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </span>
              <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-cyan-300 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </form>
        </div>

        <p className="mt-8 text-center text-xs text-neutral-600">
          Secure payment powered by Stripe. Cancel anytime.
        </p>
      </div>
    </div>
  )
}
