import "server-only";
import { getGoalsWorkspaceData } from "@/features/goals/service";
import { getHabitsWorkspaceData } from "@/features/habits/service";
import { getPlannerWorkspaceData } from "@/features/planning/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { addDaysToDateKey, getLocalDateKey } from "@/lib/time/timezone";
import {
  computeLifeBalanceSummary,
  computeWeeklyCompletionSeries,
  getTimeOfDayGreeting,
  type LifeBalanceSummary,
  type WeeklyCompletionPoint,
} from "./metrics";

export interface LiveOverviewData {
  greeting: string;
  formattedDate: string;
  timeZone: string;
  todayDateKey: string;
  kpis: {
    momentumScore: number | null;
    activeGoalsCount: number;
    totalGoalsCount: number;
    habitConsistencyPercent: number | null;
    focusHours7d: number;
  };
  weeklyCompletion: WeeklyCompletionPoint[];
  lifeBalance: LifeBalanceSummary;
  todayBlocks: Array<{
    id: string;
    goalId: string | null;
    title: string;
    status: string;
    startTimeLabel: string | null;
  }>;
  latestCoachNote: {
    title: string;
    explanation: string;
    status: string;
  } | null;
}

export async function getLiveOverviewData(
  userId: string,
): Promise<LiveOverviewData> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, planner, habitsData, goalsData, allTasksRes, logsRes, coachRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .maybeSingle(),
      getPlannerWorkspaceData(userId),
      getHabitsWorkspaceData(userId),
      getGoalsWorkspaceData(userId),
      supabase
        .from("tasks")
        .select("status, scheduled_start_at, occurrence_date, recurrence_rule")
        .eq("user_id", userId)
        .is("recurrence_rule", null),
      supabase
        .from("activity_logs")
        .select("duration_minutes, started_at, created_at")
        .eq("user_id", userId),
      supabase
        .from("recommendations")
        .select("title, explanation, status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const timeZone = planner.timeZone;
  const todayDateKey = planner.todayDateKey;
  const displayName = profileRes.data?.display_name?.trim() || "";
  const greeting = getTimeOfDayGreeting(timeZone, displayName);

  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(new Date())
    .toUpperCase();

  const taskInputs = (allTasksRes.data ?? []).map((row) => ({
    localDateKey: row.scheduled_start_at
      ? getLocalDateKey(new Date(row.scheduled_start_at), timeZone)
      : (row.occurrence_date as string | null),
    status: row.status as
      | "inbox"
      | "planned"
      | "in_progress"
      | "completed"
      | "cancelled",
  }));

  const weeklyCompletion = computeWeeklyCompletionSeries(
    taskInputs,
    todayDateKey,
    12,
  );

  // 7-day habit consistency average
  const measuredHabits = habitsData.habits
    .map((h) => h.adherence7d.adherencePercent)
    .filter((v): v is number => v !== null);
  const habitConsistencyPercent =
    measuredHabits.length > 0
      ? Math.round(
          measuredHabits.reduce((sum, v) => sum + v, 0) / measuredHabits.length,
        )
      : null;

  // 7-day focus hours from activity_logs
  const windowStart7d = addDaysToDateKey(todayDateKey, -6);
  const loggedMinutes7d = (logsRes.data ?? []).reduce((sum, row) => {
    const dk = getLocalDateKey(
      new Date(row.started_at ?? row.created_at),
      timeZone,
    );
    if (dk >= windowStart7d && dk <= todayDateKey) {
      return sum + (row.duration_minutes ?? 0);
    }
    return sum;
  }, 0);
  const focusHours7d = Math.round((loggedMinutes7d / 60) * 10) / 10;

  // Momentum score: average of latest week task completion & 7d habit consistency (when measured)
  const currentWeekPct =
    weeklyCompletion[weeklyCompletion.length - 1]?.completionPercent ?? null;
  const momentumParts = [currentWeekPct, habitConsistencyPercent].filter(
    (v): v is number => v !== null,
  );
  const momentumScore =
    momentumParts.length > 0
      ? Math.round(
          momentumParts.reduce((sum, v) => sum + v, 0) / momentumParts.length,
        )
      : null;

  const activeGoals = goalsData.goals.filter((g) => g.status === "active");
  const lifeBalance = computeLifeBalanceSummary(
    goalsData.domains,
    goalsData.goals.map((g) => ({
      domainId: g.domainId,
      progressPercent: g.progress.percent,
    })),
  );

  const todayBlocks = planner.scheduledBlocks
    .filter((b) => b.localDateKey === todayDateKey)
    .slice(0, 6)
    .map((b) => ({
      id: b.id,
      goalId: b.goalId,
      title: b.title,
      status: b.status,
      startTimeLabel: b.localTimeRange?.split("–")[0]?.trim() ?? null,
    }));

  return {
    greeting,
    formattedDate,
    timeZone,
    todayDateKey,
    kpis: {
      momentumScore,
      activeGoalsCount: activeGoals.length,
      totalGoalsCount: goalsData.goals.length,
      habitConsistencyPercent,
      focusHours7d,
    },
    weeklyCompletion,
    lifeBalance,
    todayBlocks,
    latestCoachNote: coachRes.data
      ? {
          title: coachRes.data.title,
          explanation: coachRes.data.explanation,
          status: coachRes.data.status,
        }
      : null,
  };
}
