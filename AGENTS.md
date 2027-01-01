# AGENTS.md

Call Catcher texts back missed callers, triages the SMS conversation and books appointments.
Next.js 15 (App Router), TypeScript, Prisma/PostgreSQL, Supabase Auth, Twilio, Stripe, Anthropic.
It is a curated snapshot, not production-ready: see `README.md`.

## Commands

Use npm (`package-lock.json`) and Node 20 (matches `@types/node`).

| Task | Command | Notes |
| --- | --- | --- |
| Install | `npm ci` | Also generates the Prisma client |
| Dev | `npm run dev` | Needs `.env`, see below |
| Typecheck | `npm run type-check` | Runs in CI |
| Build | `npm run build` | Runs in CI; `DATABASE_URL` must be set, but no database is contacted |
| Lint | `npm run lint` | Broken: no ESLint config, so it prompts for setup |
| Test | `npm test` | Broken: no test files in this snapshot |
| Migrate | `npm run db:migrate` | Needs `DATABASE_URL` and `DIRECT_URL` |

`db:seed` and `db:reset` are also broken: `prisma/seed.ts` is not in this snapshot.

## Local env

Run `cp .env.example .env` (the Prisma CLI does not read `.env.local`), then add the variables the example omits:

- `DIRECT_URL`: Postgres URL for migrations; same as `DATABASE_URL` locally.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: without them every page returns 500.

Keep `MOCK_TWILIO=true`, `MOCK_GOOGLE_CALENDAR=true` and `TEXT_BACK_MODE=disabled`, and set `MOCK_LLM=true`, so
Twilio, Google Calendar and Anthropic are mocked. Stripe has no mock mode. Never commit `.env*` files or real customer data.

## Conventions

- `app/` holds pages and route handlers, `server/services/` business logic, `server/repositories/` Prisma queries,
  `server/schemas/` Zod schemas, and `lib/` clients and pure helpers. Import with the `@/` alias.
- Add new server env vars to the Zod schema in `lib/env.ts` and read them from `env`.
- Use the `db` singleton from `lib/db.ts`; never create another `PrismaClient`.
- Scope dashboard data to the signed-in user with `currentOwnerId()` from `lib/owner.ts`.
- Twilio webhooks must go through `readTwilioWebhook()`, which checks the signature.
- Missed-call text-backs must respect `canTextBack()` and the lead's `do_not_contact` status.
- Log with `logger`, and keep message bodies, phone numbers and raw Prisma errors out of new log lines.
- Change the schema through a new migration in `prisma/migrations/`; never edit an applied one.

## Glossary

- **Business**: the tenant, owned by a `User` whose id is the Supabase Auth UUID.
- **Lead**: a caller, identified by phone number within a business.
- **Text-back**: the automatic SMS after a missed call; `TEXT_BACK_MODE` is `disabled`, `test` or `live`.
- **Conversation state**: progress from `new_missed_call` to `booked`, `escalated` or `closed_no_response`.
  `lib/state-machine.ts` lists the allowed transitions, but nothing calls `transition()` to enforce them yet.
- **Escalation**: handing a conversation to a human (`needsHuman`, `EscalationEvent`).
- **Reply mode**: `human` (default) escalates every reply except opt-out keywords; `booking` runs the AI triage and booking flow.
- **Slot**: an appointment time offered by SMS, computed in `lib/slot-engine.ts`.
