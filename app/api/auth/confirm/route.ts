import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const tokenHash = query.get('token_hash');
  const type = query.get('type') as EmailOtpType | null;
  const code = query.get('code');
  const requestedNext = query.get('next') ?? '/conversations';
  const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\') ? requestedNext : '/conversations';
  // Start a fresh URL so one-time auth credentials never survive the redirect.
  const redirectTo = new URL(next, env.NEXT_PUBLIC_APP_URL);
  try {
    const supabase = await createClient();
    const result = code ? await supabase.auth.exchangeCodeForSession(code)
      : tokenHash && type ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash }) : null;
    if (result && !result.error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) {
        const { db } = await import('@/lib/db');
        await db.user.upsert({ where: { id: user.id }, update: {}, create: { id: user.id, email: user.email, name: user.user_metadata?.full_name || null } });
        return NextResponse.redirect(redirectTo);
      }
    }
  } catch {
    logger.error('Owner sign-in could not be completed');
  }
  return NextResponse.redirect(new URL('/login?message=Could%20not%20complete%20sign-in.%20Please%20request%20a%20new%20link.', env.NEXT_PUBLIC_APP_URL));
}
