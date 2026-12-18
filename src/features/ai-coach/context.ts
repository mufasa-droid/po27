import { getInsightsSnapshot } from "@/features/analytics/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalDateKey } from "@/lib/time/timezone";
import { filterPermittedReflections } from "./privacy";

export interface PermittedReflectionSummary {
  id: string;
  reflectionType: string;
  periodStart: string;
  content: string;
}

export interface ContextManifest {
  aiEnabled: boolean;
  timeZone: string;
  todayDateKey: string;
  goalsCount: number;
  habitsCount: number;
  plannedTasksCount: number;
  permittedReflectionsCount: number;
  excludedReflectionsCount: number;
}

export interface CoachContext {
  manifest: ContextManifest;
  goals: Array<{
    id: string;
    title: string;
    status: string;
    progressSummary: string;
  }>;
  habits: Array<{
    id: string;
    title: string;
    denominatorLabel: string;
    adherencePercent: number | null;
  }>;
  plannedSummary: {
    coverageStatus: "no_data" | "measured";
    plannedCount: number;
    completedCount: number;
    loggedMinutes: number;
  };
  permittedReflections: PermittedReflectionSummary[];
}

export { filterPermittedReflections };

/**
 * Builds an explicit, allowlisted, redacted context object for the AI Coach.
 */
export async function buildCoachContext(userId: string): Promise<CoachContext> {
  const supabase = await createSupabaseServerClient();

  const [prefsRes, profileRes, reflectionsRes, snapshot] = await Promise.all([
    supabase
      .from("user_preferences")
      .select("ai_enabled")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("timezone")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("reflections")
      .select("id, reflection_type, period_start, content, ai_context_allowed")
      .eq("user_id", userId)
      .order("period_start", { ascending: false })
      .limit(20),
    getInsightsSnapshot(userId, 7),
  ]);

  const aiEnabled = prefsRes.data?.ai_enabled ?? false;
  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const todayDateKey = getLocalDateKey(new Date(), timeZone);

  const mappedReflections = (reflectionsRes.data ?? []).map((r) => ({
    id: r.id,
    reflectionType: r.reflection_type,
    periodStart: r.period_start,
    content: r.content,
    aiContextAllowed: Boolean(r.ai_context_allowed),
  }));

  const { permitted, excludedCount } =
    filterPermittedReflections(mappedReflections);

  return {
    manifest: {
      aiEnabled,
      timeZone,
      todayDateKey,
      goalsCount: snapshot.goalProgress.length,
      habitsCount: snapshot.habitConsistency.length,
      plannedTasksCount: snapshot.plannedVsCompleted.plannedCount,
      permittedReflectionsCount: permitted.length,
      excludedReflectionsCount: excludedCount,
    },
    goals: snapshot.goalProgress.map((g) => ({
      id: g.id,
      title: g.title,
      status: g.status,
      progressSummary: g.progress.summary,
    })),
    habits: snapshot.habitConsistency.map((h) => ({
      id: h.id,
      title: h.title,
      denominatorLabel: h.adherence.denominatorLabel,
      adherencePercent: h.adherence.adherencePercent,
    })),
    plannedSummary: {
      coverageStatus: snapshot.plannedVsCompleted.coverageStatus,
      plannedCount: snapshot.plannedVsCompleted.plannedCount,
      completedCount: snapshot.plannedVsCompleted.completedCount,
      loggedMinutes: snapshot.plannedVsCompleted.loggedMinutes,
    },
    permittedReflections: permitted.slice(0, 5).map((r) => ({
      id: r.id,
      reflectionType: r.reflectionType,
      periodStart: r.periodStart,
      content: r.content.slice(0, 400),
    })),
  };
}
