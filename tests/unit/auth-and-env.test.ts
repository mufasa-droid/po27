import { afterEach, describe, expect, it, vi } from "vitest";
import { isEmailAllowed } from "@/lib/auth/allowlist";
import { getSafeNextPath } from "@/lib/auth/redirect";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";

describe("Environment validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports false when Supabase public env vars are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(isSupabaseConfigured()).toBe(false);
    expect(() => getPublicEnv()).toThrow(/Invalid public environment/);
  });

  it("validates with current publishable key", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "sb_publishable_example_key",
    );

    expect(isSupabaseConfigured()).toBe(true);
    expect(getPublicEnv()).toEqual({
      appUrl: "http://localhost:3000",
      supabaseUrl: "https://example.supabase.co",
      supabasePublishableKey: "sb_publishable_example_key",
    });
  });

  it("falls back to legacy anon key when publishable key is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "legacy-anon-key");

    expect(isSupabaseConfigured()).toBe(true);
    expect(getPublicEnv().supabasePublishableKey).toBe("legacy-anon-key");
  });
});

describe("Private access email allowlist", () => {
  it("allows any authenticated user when allowlist is empty", () => {
    expect(isEmailAllowed("user@example.com", [])).toBe(true);
  });

  it("permits matching emails case-insensitively and rejects others", () => {
    const allowlist = ["Owner@Example.com"];
    expect(isEmailAllowed("owner@example.com", allowlist)).toBe(true);
    expect(isEmailAllowed("stranger@example.com", allowlist)).toBe(false);
    expect(isEmailAllowed(undefined, allowlist)).toBe(false);
  });
});

describe("Safe post-auth redirect validation", () => {
  const origin = "https://growth.example.com";

  it("allows same-origin relative paths and preserves query/hash", () => {
    expect(getSafeNextPath("/goals?tab=today#top", origin)).toBe(
      "/goals?tab=today#top",
    );
  });

  it("rejects protocol-relative, backslash, and external URLs", () => {
    expect(getSafeNextPath(null, origin)).toBe("/");
    expect(getSafeNextPath("https://evil.example/phish", origin)).toBe("/");
    expect(getSafeNextPath("//evil.example/phish", origin)).toBe("/");
    expect(getSafeNextPath("/\\evil.example/phish", origin)).toBe("/");
    expect(getSafeNextPath("/goals\\..\\admin", origin)).toBe("/");
  });
});
