import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Supabase auth.users insert payload
    if (body.type === 'INSERT' && body.table === 'users' && body.schema === 'auth') {
      const { id, email, user_metadata } = body.record;

      await db.user.create({
        data: {
          id: id,
          email: email,
          name: user_metadata?.full_name || user_metadata?.name || null,
        },
      });

      console.log(`[Supabase Webhook] Successfully created Prisma user for ${email}`);
      return NextResponse.json({ message: 'User created' }, { status: 200 });
    }

    return NextResponse.json({ message: 'Ignored' }, { status: 200 });
  } catch (error) {
    console.error('[Supabase Webhook] Error processing:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
