// app/api/stripe/checkout/route.ts
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { env } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'
import { db } from '@/lib/db'

export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const dbUser = await db.user.findUnique({
      where: { id: user.id }
    })

    if (!dbUser) {
      return new NextResponse('User not found in database', { status: 404 })
    }

    if (dbUser.subscriptionStatus === 'active') {
      return new NextResponse('Already subscribed', { status: 400 })
    }

    const priceId = env.STRIPE_PRICE_ID
    if (!priceId) {
       return new NextResponse('Server configuration error: Stripe Price ID not set', { status: 500 })
    }

    // Prepare the Stripe checkout session
    const stripeSession = await stripe.checkout.sessions.create({
      success_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard?success=true`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/paywall?canceled=true`,
      payment_method_types: ['card'],
      mode: 'subscription',
      billing_address_collection: 'auto',
      customer_email: dbUser.email,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: {
        userId: user.id, // Very important for the webhook sync
      },
    })

    if (!stripeSession.url) {
      throw new Error('Stripe session creation failed to return a URL')
    }

    return NextResponse.redirect(stripeSession.url, 303)
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return new NextResponse('Internal Error', { status: 500 })
  }
}
