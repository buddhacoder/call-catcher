import Stripe from 'stripe'
import { env } from './env'

// Fallback to a dummy key if not provided during build, but throw securely at runtime if needed
const stripeSecret = env.STRIPE_SECRET_KEY || 'sk_test_dummy'

export const stripe = new Stripe(stripeSecret, {
  apiVersion: '2026-02-25.clover',
  appInfo: {
    name: 'CallCatcher PLG',
    version: '0.1.0'
  }
})
