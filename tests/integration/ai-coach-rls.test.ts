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
  "Phase 6 AI Coach Recommendations & Usage RLS isolation",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "AiCoachRlsTest!2026";
    const stamp = Date.now();
    const emailA = `p6-a-${stamp}@example.local`;
    const emailB = `p6-b-${stamp}@example.local`;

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

    it("isolates recommendations, recommendation_events, and ai_usage_logs across users", async () => {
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

      const recRes = await clientA
        .from("recommendations")
        .insert({
          user_id: userAId,
          category: "planning",
          title: "Schedule call at 16:00",
          explanation: "Drafted from request",
          model_provider: "mock",
          model_name: "local-mock-coach-v1",
          prompt_version: "2026-12-18.v1",
        })
        .select("id")
        .single();
      expect(recRes.error).toBeNull();

      const evtRes = await clientA.from("recommendation_events").insert({
        user_id: userAId,
        recommendation_id: recRes.data!.id,
        event_type: "generated",
      });
      expect(evtRes.error).toBeNull();

      const usageRes = await clientA.from("ai_usage_logs").insert({
        user_id: userAId,
        mode: "on_demand",
        model_provider: "mock",
        model_name: "local-mock-coach-v1",
        prompt_version: "2026-12-18.v1",
        status: "success",
      });
      expect(usageRes.error).toBeNull();

      // User B cannot read or mutate User A's recommendations or usage logs
      expect(
        (
          await clientB
            .from("recommendations")
            .select("id")
            .eq("id", recRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("recommendation_events")
            .select("id")
            .eq("recommendation_id", recRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (await clientB.from("ai_usage_logs").select("id").eq("user_id", userAId))
          .data,
      ).toEqual([]);
    }, 20_000);
  },
);
