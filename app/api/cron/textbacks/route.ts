import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { env } from "@/lib/env";
import { recoverPendingTextBacks } from "@/server/services/call-service";
import { logger } from "@/lib/logger";

export async function GET(request: NextRequest) {
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (env.CRON_SECRET.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await recoverPendingTextBacks();
    return NextResponse.json(result, { status: result.failed ? 503 : 200 });
  } catch {
    logger.error("Text-back recovery failed");
    return NextResponse.json({ error: "Processing unavailable" }, { status: 503 });
  }
}
