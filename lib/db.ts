// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Prisma client singleton
//
// Uses a global reference to prevent hot-reload from spawning multiple
// PrismaClient instances in development (Next.js HMR problem).
// ─────────────────────────────────────────────────────────────────────────────

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Prisma raw errors may contain private query data. Routes log neutral failures.
    log: [],
    datasources: { db: { url: boundedDatabaseUrl(process.env.DATABASE_URL) } },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

function boundedDatabaseUrl(value: string | undefined) {
  if (!value) return value;
  const url = new URL(value);
  if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "3");
  if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "3");
  return url.toString();
}
