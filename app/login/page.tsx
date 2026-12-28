import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { env } from '@/lib/env'
import { Mail, ArrowRight } from 'lucide-react'
import { branding } from '@/lib/branding'

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ message?: string }>
}) {
  const params = await searchParams
  const message = params?.message

  const signIn = async (formData: FormData) => {
    'use server'
    const email = formData.get('email') as string
    const supabase = await createClient()
    const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${origin}/api/auth/confirm?next=/conversations`,
      },
    })

    if (error) {
      return redirect('/login?message=Could not authenticate user')
    }

    return redirect('/login?message=Check your email for the magic link')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-neutral-200">
      {/* Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative w-full max-w-md z-10 px-6 sm:px-0">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tighter">
            {branding.productName}
          </h1>
          <p className="text-sm text-neutral-400">
            {branding.headline}
          </p>
        </div>

        <div className="backdrop-blur-xl bg-neutral-950/80 border border-neutral-800/50 p-8 rounded-2xl shadow-[0_0_40px_-15px_rgba(255,255,255,0.05)] shadow-white/5 ring-1 ring-white/10">
          <h2 className="text-xl font-medium text-white mb-6">Welcome Back</h2>
          
          <form action={signIn} className="space-y-4 flex flex-col">
            <div className="space-y-1">
              <label htmlFor="email" className="text-xs font-medium text-neutral-400 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-neutral-500" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  className="block w-full pl-10 pr-3 py-3 border border-neutral-800 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-white/30 focus:border-white/30 transition-all placeholder:text-neutral-600 sm:text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="group relative flex w-full justify-center items-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-black bg-white hover:bg-neutral-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black focus:ring-offset-white transition-all overflow-hidden"
            >
              <span className="relative z-10 flex items-center">
                Continue with Email
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </span>
              <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-neutral-200 to-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {message && (
              <div className="mt-4 p-4 text-sm text-center bg-white/5 border border-white/10 text-white rounded-xl backdrop-blur-md">
                {message}
              </div>
            )}
          </form>
        </div>

        <p className="mt-8 text-center text-xs text-neutral-500">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  )
}
