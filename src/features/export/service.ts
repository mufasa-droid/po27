import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserExportPayload } from "./schema";

export { EXPORT_SECTIONS, type UserExportPayload } from "./schema";

/**
 * Exports all user-owned records across Phase 2–7 tables using RLS-scoped queries.
 * Omits push subscription secrets/endpoints and throws if any query fails so exports
 * are never silently truncated.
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
    recommendations,
    recommendationEvents,
    aiUsageLogs,
    notificationPreferences,
    notificationDeliveries,
    pushSubscriptions,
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
    supabase.from("recommendations").select("*").eq("user_id", userId),
    supabase.from("recommendation_events").select("*").eq("user_id", userId),
    supabase.from("ai_usage_logs").select("*").eq("user_id", userId),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", userId),
    supabase
      .from("notification_deliveries")
      .select("*")
      .eq("user_id", userId),
    // Exclude sensitive push endpoint and encryption keys from downloadable exports.
    supabase
      .from("push_subscriptions")
      .select("id, user_agent, created_at, last_used_at, revoked_at")
      .eq("user_id", userId),
  ]);

  const queryResults: Array<[string, { error: { message: string } | null }]> = [
    ["profile", profile],
    ["preferences", preferences],
    ["lifeDomains", lifeDomains],
    ["visions", visions],
    ["goals", goals],
    ["milestones", milestones],
    ["tasks", tasks],
    ["habits", habits],
    ["habitOccurrences", habitOccurrences],
    ["activityLogs", activityLogs],
    ["reflections", reflections],
    ["notifications", notifications],
    ["recommendations", recommendations],
    ["recommendationEvents", recommendationEvents],
    ["aiUsageLogs", aiUsageLogs],
    ["notificationPreferences", notificationPreferences],
    ["notificationDeliveries", notificationDeliveries],
    ["pushSubscriptions", pushSubscriptions],
  ];

  for (const [section, res] of queryResults) {
    if (res.error) {
      throw new Error(`Export failed for ${section}: ${res.error.message}`);
    }
  }

  await recordAuditEvent({
    userId,
    action: "user.data_exported",
    entityType: "profile",
    entityId: userId,
  });

  return {
    schemaVersion: "1.1",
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
      recommendations: recommendations.data ?? [],
      recommendationEvents: recommendationEvents.data ?? [],
      aiUsageLogs: aiUsageLogs.data ?? [],
      notificationPreferences: notificationPreferences.data ?? [],
      notificationDeliveries: notificationDeliveries.data ?? [],
      pushSubscriptions: pushSubscriptions.data ?? [],
    },
  };
}
