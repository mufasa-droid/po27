import "server-only";
import { getGoalsWorkspaceData } from "@/features/goals/service";
import { getHabitsWorkspaceData } from "@/features/habits/service";
import { getPlannerWorkspaceData } from "@/features/planning/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface LiveOverviewData {
  displayName: string;
  timeZone: string;
  todayDateKey: string;
  todayCapacity: {
    plannedMinutes: number;
    availableMinutes: number;
    utilizationPercent: number;
  };
  todayBlocks: Array<{
    id: string;
    title: string;
    status: string;
    localTimeRange: string | null;
    estimatedMinutes: number | null;
  }>;
  habits: Array<{
    id: string;
    title: string;
    cadenceType: string;
    scheduledToday: boolean;
    todayStatus: string | null;
  }>;
  goals: Array<{
    id: string;
    title: string;
    domainName: string;
    status: string;
    progressSummary: string;
  }>;
  upcomingMilestones: Array<{
    id: string;
    goalId: string;
    goalTitle: string;
    title: string;
    dueDate: string;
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

  const [profileRes, planner, habitsData, goalsData, coachRes] =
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
        .from("recommendations")
        .select("title, explanation, status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const todayBlocks = planner.scheduledBlocks
    .filter((b) => b.localDateKey === planner.todayDateKey)
    .map((b) => ({
      id: b.id,
      title: b.title,
      status: b.status,
      localTimeRange: b.localTimeRange,
      estimatedMinutes: b.estimatedMinutes,
    }));

  const activeGoals = goalsData.goals
    .filter((g) => g.status === "active")
    .slice(0, 4)
    .map((g) => ({
      id: g.id,
      title: g.title,
      domainName: g.domainName,
      status: g.status,
      progressSummary: g.progress.summary,
    }));

  const upcomingMilestones = goalsData.goals
    .flatMap((g) =>
      g.milestones
        .filter((m) => m.status !== "completed" && m.status !== "skipped" && m.dueDate)
        .map((m) => ({
          id: m.id,
          goalId: g.id,
          goalTitle: g.title,
          title: m.title,
          dueDate: m.dueDate!,
        })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 3);

  return {
    displayName: profileRes.data?.display_name || "",
    timeZone: planner.timeZone,
    todayDateKey: planner.todayDateKey,
    todayCapacity: planner.todayCapacity,
    todayBlocks,
    habits: habitsData.habits.slice(0, 5).map((h) => ({
      id: h.id,
      title: h.title,
      cadenceType: h.cadenceType,
      scheduledToday: h.scheduledToday,
      todayStatus: h.todayStatus,
    })),
    goals: activeGoals,
    upcomingMilestones,
    latestCoachNote: coachRes.data
      ? {
          title: coachRes.data.title,
          explanation: coachRes.data.explanation,
          status: coachRes.data.status,
        }
      : null,
  };
}
