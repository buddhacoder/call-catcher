// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Environment variable validation
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),

  // Twilio
  TWILIO_ACCOUNT_SID: z.string().default(""),
  TWILIO_AUTH_TOKEN: z.string().default(""),
  TWILIO_PHONE_NUMBER: z.string().default("+15551234567"),

  // Anthropic
  ANTHROPIC_API_KEY: z.string().default(""),

  // Google OAuth / Calendar
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  GOOGLE_REDIRECT_URI: z
    .string()
    .default("http://localhost:3000/api/auth/google/callback"),
  GOOGLE_CALENDAR_ID: z.string().default("primary"),
  // Stripe
  STRIPE_SECRET_KEY: z.string().default(""),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  STRIPE_PRICE_ID: z.string().default(""),

  // App
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  TEXT_BACK_MODE: z.enum(["disabled", "test", "live"]).default("disabled"),
  TEXT_BACK_TEST_RECIPIENT: z.string().default(""),
  CRON_SECRET: z.string().default(""),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // Admin seed credentials
  ADMIN_EMAIL: z.string().email().default("admin@example.com"),
  ADMIN_PASSWORD: z.string().default("changeme123"),

  // Auth / session
  AUTH_SECRET: z.string().default("dev_secret_32_chars_minimum_here"),

  // Feature flags / mock modes
  MOCK_TWILIO: z
    .string()
    .transform((v) => v === "true")
    .default("true"),
  MOCK_GOOGLE_CALENDAR: z
    .string()
    .transform((v) => v === "true")
    .default("true"),
  MOCK_LLM: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
});

function loadEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment variables: ${missing}`);
  }
  return result.data;
}

export const env = loadEnv();
