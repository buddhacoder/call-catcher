// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Brand constants
// ─────────────────────────────────────────────────────────────────────────────

export const branding = {
  productName: "CallCatcher",
  companyName: "Tamamie",
  fullProductName: "CallCatcher by Tamamie",
  tagline: "Turns missed calls into booked jobs automatically.",
  headline: "Miss a call. Still get the job.",
  subheadline:
    "CallCatcher by Tamamie texts missed callers back, qualifies the job, and books the appointment automatically.",
  ctaPrimary: "Start Demo",
  ctaSecondary: "View Dashboard",
  supportEmail: "support@example.com",
  website: "https://tamamie.com",
} as const;

export type Branding = typeof branding;
