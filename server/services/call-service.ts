import { recordCallAndQueue, claimTextBack, finishTextBack, pendingTextBacks } from "@/server/repositories/text-back-repository";
import { sendSms } from "@/lib/twilio";
import type { TwilioCallStatusPayload } from "@/server/schemas/webhooks";

export async function dispatchTextBack(messageId: string): Promise<boolean> {
  const message = await claimTextBack(messageId);
  if (!message) return false;
  const { lead, business } = message.conversation;
  const result = await sendSms(lead.phoneNumber, message.body, business.phoneNumber, message.id);
  await finishTextBack(message.id, result, message.sendAttempts);
  if (!result.success && result.retryable) throw new Error("SMS_RETRY_PENDING");
  return true;
}

export async function handleCallStatusWebhook(payload: TwilioCallStatusPayload, options: { voicemailReached?: boolean; enqueueOnly?: boolean } = {}) {
  const result = await recordCallAndQueue(payload, options.voicemailReached);
  if (result.messageId && !options.enqueueOnly) await dispatchTextBack(result.messageId);
  return result;
}

export async function recoverPendingTextBacks() {
  const messages = await pendingTextBacks();
  let attempted = 0, failed = 0;
  for (const message of messages) {
    try {
      if (await dispatchTextBack(message.id)) attempted++;
    } catch {
      failed++;
    }
  }
  return { checked: messages.length, attempted, failed };
}
