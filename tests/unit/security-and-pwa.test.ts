import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import {
  formatStructuredLog,
  redactLogMetadata,
} from "@/lib/logging/logger";
import { isAllowedPushEndpoint } from "@/lib/notifications/endpoint-validation";
import { SECURITY_HEADERS } from "../../next.config";

describe("Structured logger redaction", () => {
  it("redacts sensitive keys including secrets, tokens, endpoints, and journal content", () => {
    const redacted = redactLogMetadata({
      userId: "user-123",
      supabaseSecretKey: "sb_secret_123",
      journalContent: "Private reflection text",
      endpoint: "https://push.example/abc",
      nested: {
        apiKey: "sk-123",
        safeCount: 3,
      },
    });

    expect(redacted.userId).toBe("user-123");
    expect(redacted.supabaseSecretKey).toBe("[REDACTED]");
    expect(redacted.journalContent).toBe("[REDACTED]");
    expect(redacted.endpoint).toBe("[REDACTED]");
    expect(redacted.nested).toEqual({
      apiKey: "[REDACTED]",
      safeCount: 3,
    });

    const line = formatStructuredLog("info", "test.event", {
      correlationId: "corr-1",
      metadata: { token: "abc" },
    });
    const parsed = JSON.parse(line);
    expect(parsed.correlationId).toBe("corr-1");
    expect(parsed.metadata.token).toBe("[REDACTED]");
  });
});

describe("PWA manifest & security headers", () => {
  it("exposes valid standalone PWA manifest", () => {
    const m = manifest();
    expect(m.name).toBe("Personal Growth OS");
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.background_color).toBe("#f8f7fc");
    expect(m.theme_color).toBe("#5046e5");
    expect(m.icons?.[0]?.src).toBe("/icon.svg");
  });

  it("defines required HTTP security headers", () => {
    const keys = SECURITY_HEADERS.map((h) => h.key);
    expect(keys).toContain("X-Frame-Options");
    expect(keys).toContain("X-Content-Type-Options");
    expect(keys).toContain("Referrer-Policy");
    expect(keys).toContain("Permissions-Policy");
    expect(keys).toContain("Strict-Transport-Security");
    expect(keys).toContain("Content-Security-Policy");
  });

  it("allows only public HTTPS push subscription endpoints", () => {
    expect(
      isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/abc123"),
    ).toBe(true);
    expect(isAllowedPushEndpoint("http://fcm.googleapis.com/send")).toBe(false);
    expect(isAllowedPushEndpoint("https://localhost:3000/push")).toBe(false);
    expect(isAllowedPushEndpoint("https://127.0.0.1/push")).toBe(false);
    expect(isAllowedPushEndpoint("https://169.254.169.254/latest")).toBe(false);
    expect(isAllowedPushEndpoint("https://192.168.1.10/push")).toBe(false);
    expect(isAllowedPushEndpoint("https://user:pass@push.example/abc")).toBe(
      false,
    );
    expect(isAllowedPushEndpoint("not-a-url")).toBe(false);
  });
});
