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
  "Two-user Row Level Security isolation",
  () => {
    const admin = hasLiveSupabase
      ? createClient(supabaseUrl!, secretKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

    let userAId = "";
    let userBId = "";
    const password = "RlsIsolationTest!2026";
    const stamp = Date.now();
    const emailA = `rls-a-${stamp}@example.local`;
    const emailB = `rls-b-${stamp}@example.local`;

    beforeAll(async () => {
      if (!admin) return;
      const resA = await admin.auth.admin.createUser({
        email: emailA,
        password,
        email_confirm: true,
        user_metadata: { display_name: "User A" },
      });
      if (resA.error || !resA.data.user) {
        throw resA.error ?? new Error("Failed to create User A");
      }
      userAId = resA.data.user.id;

      const resB = await admin.auth.admin.createUser({
        email: emailB,
        password,
        email_confirm: true,
        user_metadata: { display_name: "User B" },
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

    it("prevents User A from reading or modifying User B records and blocks client audit mutations", async () => {
      const clientA = createClient(supabaseUrl!, publishableKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error: signInError } = await clientA.auth.signInWithPassword({
        email: emailA,
        password,
      });
      expect(signInError).toBeNull();

      // User A can read own profile
      const ownProfile = await clientA
        .from("profiles")
        .select("id, display_name")
        .eq("id", userAId)
        .single();
      expect(ownProfile.error).toBeNull();
      expect(ownProfile.data?.id).toBe(userAId);

      // User A cannot read User B profile
      const otherProfile = await clientA
        .from("profiles")
        .select("id")
        .eq("id", userBId);
      expect(otherProfile.error).toBeNull();
      expect(otherProfile.data).toEqual([]);

      // User A cannot update User B preferences
      const otherPrefsUpdate = await clientA
        .from("user_preferences")
        .update({ ai_enabled: true })
        .eq("user_id", userBId)
        .select();
      expect(otherPrefsUpdate.data).toEqual([]);

      // User A cannot insert directly into append-only audit_events
      const auditInsert = await clientA.from("audit_events").insert({
        user_id: userAId,
        actor_type: "user",
        action: "spoofed_event",
        entity_type: "profile",
        entity_id: userAId,
      });
      expect(auditInsert.error).not.toBeNull();
    }, 15_000);
  },
);
