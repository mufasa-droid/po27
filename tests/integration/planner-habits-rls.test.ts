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
  "Phase 4 Planner, Habits & Notifications RLS and Idempotency",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "PlannerHabitsRls!2026";
    const stamp = Date.now();
    const emailA = `p4-a-${stamp}@example.local`;
    const emailB = `p4-b-${stamp}@example.local`;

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

    it("isolates habits/occurrences/notifications and prevents duplicates on retry", async () => {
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

      // User A creates a habit
      const habitRes = await clientA
        .from("habits")
        .insert({
          user_id: userAId,
          title: "Home strength workout",
          cadence_type: "times_per_week",
          target_per_period: 3,
        })
        .select("id")
        .single();
      expect(habitRes.error).toBeNull();

      // Idempotent upsert twice for the same occurrence_key
      const occPayload = {
        user_id: userAId,
        habit_id: habitRes.data!.id,
        occurrence_key: "2026-W51:2026-12-18",
        scheduled_for: "2026-12-18",
        status: "completed",
      };
      await clientA
        .from("habit_occurrences")
        .upsert(occPayload, { onConflict: "habit_id,occurrence_key" });
      await clientA
        .from("habit_occurrences")
        .upsert(occPayload, { onConflict: "habit_id,occurrence_key" });

      const occCountRes = await clientA
        .from("habit_occurrences")
        .select("id")
        .eq("habit_id", habitRes.data!.id);
      expect(occCountRes.data).toHaveLength(1);

      // Idempotent in-app notification upsert twice
      const dedupKey = `p4-test-${stamp}`;
      const notifPayload = {
        user_id: userAId,
        type: "scheduled_task",
        title: "Planned workout",
        body: "19:30 Africa/Lagos",
        deduplication_key: dedupKey,
      };
      await clientA
        .from("notifications")
        .upsert(notifPayload, {
          onConflict: "user_id,deduplication_key",
          ignoreDuplicates: true,
        });
      await clientA
        .from("notifications")
        .upsert(notifPayload, {
          onConflict: "user_id,deduplication_key",
          ignoreDuplicates: true,
        });

      const notifRes = await clientA
        .from("notifications")
        .select("id")
        .eq("deduplication_key", dedupKey);
      expect(notifRes.data).toHaveLength(1);

      // User B cannot read User A's habit, occurrence, or notification
      expect(
        (await clientB.from("habits").select("id").eq("id", habitRes.data!.id))
          .data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("habit_occurrences")
            .select("id")
            .eq("habit_id", habitRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("notifications")
            .select("id")
            .eq("deduplication_key", dedupKey)
        ).data,
      ).toEqual([]);
    }, 20_000);
  },
);
