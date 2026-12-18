// @vitest-environment node
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasLiveSupabase = Boolean(supabaseUrl && publishableKey && secretKey);

describe.skipIf(!hasLiveSupabase)(
  "Phase 5 Activity Logs & Private Reflections RLS isolation",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "ReviewsRlsTest!2026";
    const stamp = Date.now();
    const emailA = `p5-a-${stamp}@example.local`;
    const emailB = `p5-b-${stamp}@example.local`;

    beforeAll(async () => {
      if (!admin) return;
      const resA = await admin.auth.admin.createUser({
        email: emailA,
        password,
        email_confirm: true,
      });
      if (resA.error || !resA.data.user) {
        throw resA.error ?? new Error("Failed to create User A");
      }
      userAId = resA.data.user.id;

      const resB = await admin.auth.admin.createUser({
        email: emailB,
        password,
        email_confirm: true,
      });
      if (resB.error || !resB.data.user) {
        throw resB.error ?? new Error("Failed to create User B");
      }
      userBId = resB.data.user.id;
    });

    afterAll(async () => {
      if (!admin) return;
      if (userAId) await admin.auth.admin.deleteUser(userAId);
      if (userBId) await admin.auth.admin.deleteUser(userBId);
    });

    it("defaults ai_context_allowed to false and isolates reflections and activity logs", async () => {
      const clientA = createClient(supabaseUrl!, publishableKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const clientB = createClient(supabaseUrl!, publishableKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      expect(
        (await clientA.auth.signInWithPassword({ email: emailA, password }))
          .error,
      ).toBeNull();
      expect(
        (await clientB.auth.signInWithPassword({ email: emailB, password }))
          .error,
      ).toBeNull();

      const refRes = await clientA
        .from("reflections")
        .insert({
          user_id: userAId,
          reflection_type: "daily",
          period_start: "2026-12-18",
          period_end: "2026-12-18",
          content: "Private evening reflection",
        })
        .select("id, ai_context_allowed")
        .single();
      expect(refRes.error).toBeNull();
      expect(refRes.data?.ai_context_allowed).toBe(false);

      const logRes = await clientA
        .from("activity_logs")
        .insert({
          user_id: userAId,
          activity_type: "Go study",
          duration_minutes: 45,
        })
        .select("id")
        .single();
      expect(logRes.error).toBeNull();

      // User B cannot read User A's private reflection or activity log
      expect(
        (
          await clientB
            .from("reflections")
            .select("id")
            .eq("id", refRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("activity_logs")
            .select("id")
            .eq("id", logRes.data!.id)
        ).data,
      ).toEqual([]);
    }, 20_000);
  },
);
