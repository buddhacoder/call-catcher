ALTER TABLE "business_settings" ADD COLUMN "replyMode" TEXT NOT NULL DEFAULT 'human';

ALTER TABLE "messages"
  ADD COLUMN "idempotencyKey" TEXT,
  ADD COLUMN "deliveryStatus" TEXT,
  ADD COLUMN "providerErrorCode" TEXT,
  ADD COLUMN "sendAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastAttemptAt" TIMESTAMP(3),
  ADD COLUMN "retryAfter" TIMESTAMP(3);

CREATE UNIQUE INDEX "messages_idempotencyKey_key" ON "messages"("idempotencyKey");
CREATE INDEX "messages_twilioMessageSid_idx" ON "messages"("twilioMessageSid");
CREATE INDEX "messages_deliveryStatus_retryAfter_idx" ON "messages"("deliveryStatus", "retryAfter");
