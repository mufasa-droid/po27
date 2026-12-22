import "server-only";
import { deriveGoalProgress, type DerivedGoalProgress } from "@/features/goals/progress";
import {
  calculateHabitAdherence,
  type HabitAdherenceResult,
  type OccurrenceStatus,
} from "@/features/habits/adherence";
import type { CadenceType } from "@/features/habits/cadence";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { addDaysToDateKey, getLocalDateKey } from "@/lib/time/timezone";
import {
  computeDailyTrendSeries,
  computePlannedVsCompleted,
  type DailyTrendPoint,
  type PlannedTaskMetricInput,
  type PlannedVsCompletedSummary,
} from "./metrics";

export interface InsightsSnapshot {
  rangeDays: 7 | 30;
  timeZone: string;
  windowStart: string;
  windowEnd: string;
  plannedVsCompleted: PlannedVsCompletedSummary;
  trendSeries: DailyTrendPoint[];
  goalProgress: Array<{
    id: string;
    title: string;
    status: string;
    progress: DerivedGoalProgress;
  }>;
  habitConsistency: Array<{
    id: string;
    title: string;
    cadenceType: CadenceType;
    adherence: HabitAdherenceResult;
  }>;
  reflectionCount: number;
}

export async function getInsightsSnapshot(
  userId: string,
  rangeDays: 7 | 30 = 7,
): Promise<InsightsSnapshot> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, goalsRes, milestonesRes, habitsRes, reflectionsRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", userId)
        .in("status", ["active", "paused", "completed"]),
      supabase.from("milestones").select("goal_id, status").eq("user_id", userId),
      supabase.from("habits").select("*").eq("user_id", userId),
      supabase
        .from("reflections")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
    ]);

  if (profileRes.error) {
    throw new Error(`Failed to load profile: ${profileRes.error.message}`);
  }
  if (goalsRes.error) {
    throw new Error(`Failed to load goals: ${goalsRes.error.message}`);
  }
  if (milestonesRes.error) {
    throw new Error(`Failed to load milestones: ${milestonesRes.error.message}`);
  }
  if (habitsRes.error) {
    throw new Error(`Failed to load habits: ${habitsRes.error.message}`);
  }
  if (reflectionsRes.error) {
    throw new Error(
      `Failed to load reflections count: ${reflectionsRes.error.message}`,
    );
  }

  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const windowEnd = getLocalDateKey(new Date(), timeZone);
  const windowStart = addDaysToDateKey(windowEnd, -(rangeDays - 1));
  const windowStartBufIso = `${addDaysToDateKey(windowStart, -2)}T00:00:00.000Z`;

  const [scheduledTasksRes, datedTasksRes, occRes, logsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, status, estimated_minutes, scheduled_start_at, occurrence_date",
      )
      .eq("user_id", userId)
      .is("recurrence_rule", null)
      .gte("scheduled_start_at", windowStartBufIso),
    supabase
      .from("tasks")
      .select(
        "id, status, estimated_minutes, scheduled_start_at, occurrence_date",
      )
      .eq("user_id", userId)
      .is("recurrence_rule", null)
      .is("scheduled_start_at", null)
      .gte("occurrence_date", windowStart),
    supabase
      .from("habit_occurrences")
      .select("habit_id, scheduled_for, status")
      .eq("user_id", userId)
      .gte("scheduled_for", windowStart),
    supabase
      .from("activity_logs")
      .select("duration_minutes, started_at, created_at")
      .eq("user_id", userId)
      .or(`started_at.gte.${windowStartBufIso},created_at.gte.${windowStartBufIso}`),
  ]);

  if (scheduledTasksRes.error) {
    throw new Error(
      `Failed to load scheduled tasks: ${scheduledTasksRes.error.message}`,
    );
  }
  if (datedTasksRes.error) {
    throw new Error(
      `Failed to load dated tasks: ${datedTasksRes.error.message}`,
    );
  }
  if (occRes.error) {
    throw new Error(
      `Failed to load habit occurrences: ${occRes.error.message}`,
    );
  }
  if (logsRes.error) {
    throw new Error(`Failed to load activity logs: ${logsRes.error.message}`);
  }

  const windowDateKeys: string[] = [];
  for (let i = 0; i < rangeDays; i += 1) {
    windowDateKeys.push(addDaysToDateKey(windowStart, i));
  }

  const seenTaskIds = new Set<string>();
  const taskInputs: PlannedTaskMetricInput[] = [];
  for (const row of [
    ...(scheduledTasksRes.data ?? []),
    ...(datedTasksRes.data ?? []),
  ]) {
    if (seenTaskIds.has(row.id)) continue;
    seenTaskIds.add(row.id);
    const localDateKey = row.scheduled_start_at
      ? getLocalDateKey(new Date(row.scheduled_start_at), timeZone)
      : row.occurrence_date;
    taskInputs.push({
      id: row.id,
      localDateKey,
      status: row.status,
      estimatedMinutes: row.estimated_minutes,
    });
  }

  const logInputs = (logsRes.data ?? []).map((row) => ({
    localDateKey: getLocalDateKey(
      new Date(row.started_at ?? row.created_at),
      timeZone,
    ),
    durationMinutes: row.duration_minutes as number | null,
  }));

  const plannedVsCompleted = computePlannedVsCompleted(
    taskInputs,
    logInputs,
    windowDateKeys,
  );
  const trendSeries = computeDailyTrendSeries(
    taskInputs,
    logInputs,
    windowDateKeys,
  );

  const msByGoal = new Map<string, Array<{ status: "pending" | "in_progress" | "completed" | "skipped" }>>();
  for (const ms of milestonesRes.data ?? []) {
    const list = msByGoal.get(ms.goal_id) ?? [];
    list.push({ status: ms.status });
    msByGoal.set(ms.goal_id, list);
  }

  const goalProgress = (goalsRes.data ?? []).map((g) => ({
    id: g.id,
    title: g.title,
    status: g.status,
    progress: deriveGoalProgress({
      metricType: g.metric_type,
      status: g.status,
      targetValue: g.target_value !== null ? Number(g.target_value) : null,
      currentValue: g.current_value !== null ? Number(g.current_value) : null,
      baselineValue:
        g.baseline_value !== null ? Number(g.baseline_value) : null,
      unit: g.unit,
      milestones: msByGoal.get(g.id) ?? [],
    }),
  }));

  const occByHabit = new Map<
    string,
    Array<{ scheduledFor: string; status: OccurrenceStatus }>
  >();
  for (const occ of occRes.data ?? []) {
    const list = occByHabit.get(occ.habit_id) ?? [];
    list.push({
      scheduledFor: occ.scheduled_for,
      status: occ.status as OccurrenceStatus,
    });
    occByHabit.set(occ.habit_id, list);
  }

  const habitConsistency = (habitsRes.data ?? []).map((h) => ({
    id: h.id,
    title: h.title,
    cadenceType: h.cadence_type as CadenceType,
    adherence: calculateHabitAdherence(
      {
        cadenceType: h.cadence_type as CadenceType,
        cadenceConfig: (h.cadence_config ?? {}) as {
          weekdays?: number[];
          intervalDays?: number;
        },
        targetPerPeriod: h.target_per_period,
        activeFrom: h.active_from,
        activeUntil: h.active_until,
      },
      occByHabit.get(h.id) ?? [],
      windowStart,
      windowEnd,
    ),
  }));

  return {
    rangeDays,
    timeZone,
    windowStart,
    windowEnd,
    plannedVsCompleted,
    trendSeries,
    goalProgress,
    habitConsistency,
    reflectionCount: reflectionsRes.count ?? 0,
  };
}
