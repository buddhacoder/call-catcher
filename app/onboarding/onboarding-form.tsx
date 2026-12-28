"use client"

import { useState } from 'react'
import { ArrowRight, Loader2, Target, Phone } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function OnboardingForm() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const businessName = formData.get('businessName') as string
    const areaCode = formData.get('areaCode') as string

    try {
      const response = await fetch('/api/twilio/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName, areaCode }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to provision AI number.')
      }

      // Successful auto-provisioning!
      router.push('/dashboard?provisioned=true')
    } catch (err: any) {
      setError(err.message)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="backdrop-blur-xl bg-neutral-950/80 border border-neutral-800/50 p-8 rounded-2xl shadow-[0_0_40px_-15px_rgba(255,255,255,0.05)] ring-1 ring-white/10">
      <form onSubmit={onSubmit} className="space-y-6">
        {error && (
          <div className="p-3 mb-4 text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-lg flex items-center">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="businessName" className="block text-sm font-medium text-neutral-300 mb-1.5 flex items-center">
              <Target className="w-4 h-4 mr-2 text-cyan-500" />
              Your Business Name
            </label>
            <input
              type="text"
              name="businessName"
              id="businessName"
              required
              placeholder="e.g. Apex Plumbing"
              className="w-full bg-neutral-900/50 border border-neutral-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 block p-3 outline-none transition-all placeholder-neutral-600"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label htmlFor="areaCode" className="block text-sm font-medium text-neutral-300 mb-1.5 flex items-center">
              <Phone className="w-4 h-4 mr-2 text-cyan-500" />
              Target Area Code
            </label>
            <input
              type="text"
              name="areaCode"
              id="areaCode"
              required
              maxLength={3}
              pattern="[0-9]{3}"
              placeholder="e.g. 415"
              className="w-full bg-neutral-900/50 border border-neutral-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 block p-3 outline-none transition-all placeholder-neutral-600"
              disabled={isSubmitting}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group relative flex w-full justify-center items-center py-4 px-4 border border-transparent text-sm font-semibold rounded-xl text-black bg-cyan-400 hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-black transition-all overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed mt-4"
        >
          <span className="relative z-10 flex items-center shadow-sm">
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                Deploying Autonomous Pipeline...
              </>
            ) : (
              <>
                Claim My AI Number & Finish Setup
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </span>
          <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-cyan-300 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      </form>
    </div>
  )
}
