import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserExportPayload } from "./schema";

export { EXPORT_SECTIONS, type UserExportPayload } from "./schema";

/**
 * Exports all user-owned records across Phase 2–5 tables using RLS-scoped queries.
 */
export async function buildUserExportPayload(
  userId: string,
): Promise<UserExportPayload> {
  const supabase = await createSupabaseServerClient();

  const [
    profile,
    preferences,
    lifeDomains,
    visions,
    goals,
    milestones,
    tasks,
    habits,
    habitOccurrences,
    activityLogs,
    reflections,
    notifications,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase.from("life_domains").select("*").eq("user_id", userId),
    supabase.from("visions").select("*").eq("user_id", userId),
    supabase.from("goals").select("*").eq("user_id", userId),
    supabase.from("milestones").select("*").eq("user_id", userId),
    supabase.from("tasks").select("*").eq("user_id", userId),
    supabase.from("habits").select("*").eq("user_id", userId),
    supabase.from("habit_occurrences").select("*").eq("user_id", userId),
    supabase.from("activity_logs").select("*").eq("user_id", userId),
    supabase.from("reflections").select("*").eq("user_id", userId),
    supabase.from("notifications").select("*").eq("user_id", userId),
  ]);

  await recordAuditEvent({
    userId,
    action: "user.data_exported",
    entityType: "profile",
    entityId: userId,
  });

  return {
    schemaVersion: "1.0",
    exportedAt: new Date().toISOString(),
    userId,
    data: {
      profile: profile.data ?? null,
      preferences: preferences.data ?? null,
      lifeDomains: lifeDomains.data ?? [],
      visions: visions.data ?? [],
      goals: goals.data ?? [],
      milestones: milestones.data ?? [],
      tasks: tasks.data ?? [],
      habits: habits.data ?? [],
      habitOccurrences: habitOccurrences.data ?? [],
      activityLogs: activityLogs.data ?? [],
      reflections: reflections.data ?? [],
      notifications: notifications.data ?? [],
    },
  };
}
