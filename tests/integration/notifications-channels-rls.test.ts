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
  "Phase 7 Notification Channels & Deliveries RLS isolation",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "NotifyRlsTest!2026";
    const stamp = Date.now();
    const emailA = `p7-a-${stamp}@example.local`;
    const emailB = `p7-b-${stamp}@example.local`;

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

    it("isolates preferences, push subscriptions, and deliveries and deduplicates per channel", async () => {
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

      const prefRes = await clientA
        .from("notification_preferences")
        .insert({
          user_id: userAId,
          channel: "email",
          enabled: true,
          destination_reference: emailA,
          consented_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      expect(prefRes.error).toBeNull();

      const subRes = await clientA
        .from("push_subscriptions")
        .insert({
          user_id: userAId,
          endpoint: `https://push.example.local/${stamp}`,
          p256dh_key: "key-p256dh",
          auth_key: "key-auth",
        })
        .select("id")
        .single();
      expect(subRes.error).toBeNull();

      const notifRes = await clientA
        .from("notifications")
        .insert({
          user_id: userAId,
          type: "reminder",
          title: "Test reminder",
          deduplication_key: `p7-notif-${stamp}`,
        })
        .select("id")
        .single();
      expect(notifRes.error).toBeNull();

      // Upsert twice for (notification_id, channel) -> must yield exactly 1 delivery row
      const delivPayload = {
        user_id: userAId,
        notification_id: notifRes.data!.id,
        channel: "email",
        status: "sent",
        attempt_count: 1,
      };
      await clientA
        .from("notification_deliveries")
        .upsert(delivPayload, { onConflict: "notification_id,channel" });
      await clientA
        .from("notification_deliveries")
        .upsert(delivPayload, { onConflict: "notification_id,channel" });

      const delivList = await clientA
        .from("notification_deliveries")
        .select("id")
        .eq("notification_id", notifRes.data!.id);
      expect(delivList.data).toHaveLength(1);

      // User B cannot read User A's preferences, subscriptions, or deliveries
      expect(
        (
          await clientB
            .from("notification_preferences")
            .select("id")
            .eq("id", prefRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("push_subscriptions")
            .select("id")
            .eq("id", subRes.data!.id)
        ).data,
      ).toEqual([]);
      expect(
        (
          await clientB
            .from("notification_deliveries")
            .select("id")
            .eq("notification_id", notifRes.data!.id)
        ).data,
      ).toEqual([]);
    }, 20_000);
  },
);
