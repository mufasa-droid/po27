import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalDateKey } from "@/lib/time/timezone";

export interface ReflectionRecord {
  id: string;
  reflectionType: "daily" | "weekly" | "monthly" | "quarterly" | "freeform";
  periodStart: string;
  periodEnd: string;
  content: string;
  mood: number | null;
  energy: number | null;
  aiContextAllowed: boolean;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  goalId: string | null;
  activityType: string;
  durationMinutes: number | null;
  notes: string;
  createdAt: string;
}

export interface JournalWorkspaceData {
  todayDateKey: string;
  timeZone: string;
  reflections: ReflectionRecord[];
  activityLogs: ActivityLogRecord[];
  goals: Array<{ id: string; title: string }>;
}

export async function getJournalWorkspaceData(
  userId: string,
): Promise<JournalWorkspaceData> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, reflectionsRes, logsRes, goalsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("reflections")
      .select("*")
      .eq("user_id", userId)
      .order("period_start", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("goals")
      .select("id, title")
      .eq("user_id", userId)
      .in("status", ["active", "draft"])
      .order("title", { ascending: true }),
  ]);

  if (reflectionsRes.error) throw new Error(reflectionsRes.error.message);
  if (logsRes.error) throw new Error(logsRes.error.message);

  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const todayDateKey = getLocalDateKey(new Date(), timeZone);

  return {
    todayDateKey,
    timeZone,
    reflections: (reflectionsRes.data ?? []).map((r) => ({
      id: r.id,
      reflectionType: r.reflection_type,
      periodStart: r.period_start,
      periodEnd: r.period_end,
      content: r.content,
      mood: r.mood,
      energy: r.energy,
      aiContextAllowed: r.ai_context_allowed,
      createdAt: r.created_at,
    })),
    activityLogs: (logsRes.data ?? []).map((l) => ({
      id: l.id,
      goalId: l.goal_id,
      activityType: l.activity_type,
      durationMinutes: l.duration_minutes,
      notes: l.notes ?? "",
      createdAt: l.created_at,
    })),
    goals: (goalsRes.data ?? []).map((g) => ({ id: g.id, title: g.title })),
  };
}

export async function createReflection(
  userId: string,
  input: {
    reflectionType: string;
    periodStart: string;
    periodEnd: string;
    content: string;
    mood?: number;
    energy?: number;
    aiContextAllowed: boolean;
  },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reflections")
    .insert({
      user_id: userId,
      reflection_type: input.reflectionType,
      period_start: input.periodStart,
      period_end: input.periodEnd,
      content: input.content,
      mood: input.mood ?? null,
      energy: input.energy ?? null,
      ai_context_allowed: input.aiContextAllowed,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save reflection.");
  }

  // Never log journal content in audit metadata
  await recordAuditEvent({
    userId,
    action: "reflection.created",
    entityType: "reflection",
    entityId: data.id,
    metadata: {
      reflectionType: input.reflectionType,
      aiContextAllowed: input.aiContextAllowed,
    },
  });

  return data.id;
}

export async function setReflectionAiPermission(
  userId: string,
  reflectionId: string,
  allowed: boolean,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("reflections")
    .update({ ai_context_allowed: allowed })
    .eq("id", reflectionId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);

  await recordAuditEvent({
    userId,
    action: "reflection.ai_permission_changed",
    entityType: "reflection",
    entityId: reflectionId,
    metadata: { aiContextAllowed: allowed },
  });
}

export async function deleteReflection(
  userId: string,
  reflectionId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("reflections")
    .delete()
    .eq("id", reflectionId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);

  await recordAuditEvent({
    userId,
    action: "reflection.deleted",
    entityType: "reflection",
    entityId: reflectionId,
  });
}

export async function createActivityLog(
  userId: string,
  input: {
    goalId?: string;
    activityType: string;
    durationMinutes?: number;
    notes: string;
  },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("activity_logs")
    .insert({
      user_id: userId,
      goal_id: input.goalId ?? null,
      activity_type: input.activityType,
      started_at: nowIso,
      duration_minutes: input.durationMinutes ?? null,
      notes: input.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create activity log.");
  }

  return data.id;
}
