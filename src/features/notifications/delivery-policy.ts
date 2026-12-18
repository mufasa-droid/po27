import type { ChannelSendResult } from "@/lib/notifications/adapters";

export const MAX_DELIVERY_ATTEMPTS = 3;

export interface RetryDecision {
  status: "sent" | "failed" | "dead_letter";
  nextRetryAt: string | null;
  shouldRevokeSubscription: boolean;
}

/**
 * Evaluates delivery outcome into deterministic retry or dead-letter states.
 * Never retries permanent invalid-recipient errors indefinitely.
 */
export function computeRetryDecision(
  previousAttempts: number,
  result: Pick<
    ChannelSendResult,
    "ok" | "transientError" | "permanentInvalidRecipient"
  >,
  nowMs: number = Date.now(),
): RetryDecision {
  if (result.ok) {
    return {
      status: "sent",
      nextRetryAt: null,
      shouldRevokeSubscription: false,
    };
  }

  if (result.permanentInvalidRecipient) {
    return {
      status: "dead_letter",
      nextRetryAt: null,
      shouldRevokeSubscription: true,
    };
  }

  const nextAttempt = previousAttempts + 1;
  if (result.transientError && nextAttempt < MAX_DELIVERY_ATTEMPTS) {
    const backoffMs = Math.pow(2, nextAttempt) * 60_000;
    return {
      status: "failed",
      nextRetryAt: new Date(nowMs + backoffMs).toISOString(),
      shouldRevokeSubscription: false,
    };
  }

  return {
    status: "dead_letter",
    nextRetryAt: null,
    shouldRevokeSubscription: false,
  };
}
