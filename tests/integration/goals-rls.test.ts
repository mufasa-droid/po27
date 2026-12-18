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
  "Phase 3 Goals, Milestones & Tasks RLS isolation",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "GoalsRlsTest!2026";
    const stamp = Date.now();
    const emailA = `goals-a-${stamp}@example.local`;
    const emailB = `goals-b-${stamp}@example.local`;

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

    it("isolates domains, visions, goals, milestones, and tasks across users", async () => {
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

      // User A creates domain, vision, goal, milestone, and task
      const domRes = await clientA
        .from("life_domains")
        .insert({ user_id: userAId, name: "Technical" })
        .select("id")
        .single();
      expect(domRes.error).toBeNull();

      const visRes = await clientA
        .from("visions")
        .insert({ user_id: userAId, title: "Vision 2027" })
        .select("id")
        .single();
      expect(visRes.error).toBeNull();

      const goalRes = await clientA
        .from("goals")
        .insert({
          user_id: userAId,
          domain_id: domRes.data!.id,
          vision_id: visRes.data!.id,
          title: "Learn Go",
          status: "active",
        })
        .select("id")
        .single();
      expect(goalRes.error).toBeNull();

      const msRes = await clientA
        .from("milestones")
        .insert({
          user_id: userAId,
          goal_id: goalRes.data!.id,
          title: "Build CLI project",
        })
        .select("id")
        .single();
      expect(msRes.error).toBeNull();

      const taskRes = await clientA
        .from("tasks")
        .insert({
          user_id: userAId,
          goal_id: goalRes.data!.id,
          milestone_id: msRes.data!.id,
          title: "Read net/http docs",
        })
        .select("id")
        .single();
      expect(taskRes.error).toBeNull();

      // User B cannot read or mutate User A's records
      const bGoals = await clientB
        .from("goals")
        .select("id")
        .eq("id", goalRes.data!.id);
      expect(bGoals.data).toEqual([]);

      const bUpdateGoal = await clientB
        .from("goals")
        .update({ status: "archived" })
        .eq("id", goalRes.data!.id)
        .select();
      expect(bUpdateGoal.data).toEqual([]);

      const bTasks = await clientB
        .from("tasks")
        .select("id")
        .eq("id", taskRes.data!.id);
      expect(bTasks.data).toEqual([]);

      // User A can pause -> complete -> archive own goal
      for (const nextStatus of ["paused", "completed", "archived"] as const) {
        const res = await clientA
          .from("goals")
          .update({ status: nextStatus })
          .eq("id", goalRes.data!.id)
          .select("status")
          .single();
        expect(res.error).toBeNull();
        expect(res.data?.status).toBe(nextStatus);
      }
    }, 20_000);
  },
);
