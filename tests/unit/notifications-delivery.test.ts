import { describe, expect, it } from "vitest";
import {
  computeRetryDecision,
  MAX_DELIVERY_ATTEMPTS,
} from "@/features/notifications/delivery-policy";
import { isWithinQuietHours } from "@/features/notifications/quiet-hours";

describe("Quiet hours evaluation", () => {
  it("handles overnight quiet hours in the user's IANA timezone", () => {
    // 22:30 Africa/Lagos (UTC+1) = 21:30 UTC -> inside 22:00..06:00
    expect(
      isWithinQuietHours(
        new Date("2026-12-18T21:30:00.000Z"),
        "22:00",
        "06:00",
        "Africa/Lagos",
      ),
    ).toBe(true);

    // 05:30 Africa/Lagos = 04:30 UTC -> inside 22:00..06:00
    expect(
      isWithinQuietHours(
        new Date("2026-12-18T04:30:00.000Z"),
        "22:00",
        "06:00",
        "Africa/Lagos",
      ),
    ).toBe(true);

    // 10:00 Africa/Lagos = 09:00 UTC -> outside 22:00..06:00
    expect(
      isWithinQuietHours(
        new Date("2026-12-18T09:00:00.000Z"),
        "22:00",
        "06:00",
        "Africa/Lagos",
      ),
    ).toBe(false);
  });
});

describe("Notification delivery retry and dead-letter policy", () => {
  it("retries transient errors with backoff and moves to dead_letter at max attempts", () => {
    const firstFail = computeRetryDecision(
      0,
      { ok: false, transientError: true },
      1_000_000,
    );
    expect(firstFail.status).toBe("failed");
    expect(firstFail.nextRetryAt).not.toBeNull();
    expect(firstFail.shouldRevokeSubscription).toBe(false);

    const finalFail = computeRetryDecision(
      MAX_DELIVERY_ATTEMPTS - 1,
      { ok: false, transientError: true },
      1_000_000,
    );
    expect(finalFail.status).toBe("dead_letter");
    expect(finalFail.nextRetryAt).toBeNull();
  });

  it("revokes expired push subscriptions on permanent invalid-recipient errors", () => {
    const expired = computeRetryDecision(0, {
      ok: false,
      permanentInvalidRecipient: true,
    });
    expect(expired.status).toBe("dead_letter");
    expect(expired.shouldRevokeSubscription).toBe(true);
  });

  it("marks successful delivery as sent without retry", () => {
    const ok = computeRetryDecision(0, { ok: true });
    expect(ok.status).toBe("sent");
    expect(ok.nextRetryAt).toBeNull();
  });
});
