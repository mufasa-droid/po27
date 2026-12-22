import "server-only";
import { createInAppReminder } from "@/features/notifications/service";
import { syncRecurringTaskWeekdaysForHabit } from "@/features/planning/service";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  addDaysToDateKey,
  getLocalDateKey,
  getWeekDateKeys,
  type WeekStartsOn,
} from "@/lib/time/timezone";
import {
  calculateHabitAdherence,
  type HabitAdherenceResult,
  type OccurrenceStatus,
} from "./adherence";
import {
  buildOccurrenceKey,
  isHabitScheduledOnDate,
  type CadenceType,
} from "./cadence";
import {
  compute12WeekHabitHeatmap,
  computeHabitStreakDays,
  type HeatmapCell,
} from "./streaks";

export interface HabitWithAdherence {
  id: string;
  goalId: string | null;
  title: string;
  description: string;
  cadenceType: CadenceType;
  cadenceConfig: { weekdays?: number[]; intervalDays?: number };
  targetPerPeriod: number;
  unit: string | null;
  activeFrom: string;
  activeUntil: string | null;
  scheduledToday: boolean;
  todayStatus: OccurrenceStatus | null;
  weekStatuses: Record<string, OccurrenceStatus | null>;
  streakDays: number;
  adherence7d: HabitAdherenceResult;
  adherence30d: HabitAdherenceResult;
}

export interface HabitsWorkspaceData {
  timeZone: string;
  todayDateKey: string;
  weekDateKeys: string[];
  kpis: {
    doneTodayCount: number;
    scheduledTodayCount: number;
    longestStreakDays: number;
    longestStreakHabitTitle: string | null;
    consistency30dPercent: number | null;
  };
  heatmap12w: HeatmapCell[];
  habits: HabitWithAdherence[];
  goals: Array<{ id: string; title: string }>;
}

export async function getHabitsWorkspaceData(
  userId: string,
): Promise<HabitsWorkspaceData> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, habitsRes, goalsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone, week_starts_on")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("habits")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true }),
    supabase
      .from("goals")
      .select("id, title")
      .eq("user_id", userId)
      .in("status", ["active", "draft"])
      .order("title", { ascending: true }),
  ]);

  if (profileRes.error) {
    throw new Error(`Failed to load profile: ${profileRes.error.message}`);
  }
  if (habitsRes.error) {
    throw new Error(habitsRes.error.message);
  }
  if (goalsRes.error) {
    throw new Error(`Failed to load goals: ${goalsRes.error.message}`);
  }

  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const weekStartsOn = (profileRes.data?.week_starts_on ||
    "monday") as WeekStartsOn;
  const todayDateKey = getLocalDateKey(new Date(), timeZone);
  const weekDateKeys = getWeekDateKeys(todayDateKey, weekStartsOn);
  const window7dStart = addDaysToDateKey(todayDateKey, -6);
  const window30dStart = addDaysToDateKey(todayDateKey, -29);
  const queryStart = addDaysToDateKey(todayDateKey, -400);

  const { data: occRows, error: occError } = await supabase
    .from("habit_occurrences")
    .select("habit_id, scheduled_for, status")
    .eq("user_id", userId)
    .gte("scheduled_for", queryStart);

  if (occError) {
    throw new Error(occError.message);
  }

  const occByHabit = new Map<
    string,
    Array<{ scheduledFor: string; status: OccurrenceStatus }>
  >();

  for (const row of occRows ?? []) {
    const list = occByHabit.get(row.habit_id) ?? [];
    list.push({
      scheduledFor: row.scheduled_for,
      status: row.status as OccurrenceStatus,
    });
    occByHabit.set(row.habit_id, list);
  }

  const heatmapInputs: Array<{
    id: string;
    def: {
      cadenceType: CadenceType;
      cadenceConfig: { weekdays?: number[]; intervalDays?: number };
      targetPerPeriod: number;
      activeFrom: string;
      activeUntil: string | null;
    };
    occurrences: Array<{ scheduledFor: string; status: OccurrenceStatus }>;
  }> = [];

  const habits: HabitWithAdherence[] = (habitsRes.data ?? []).map((row) => {
    const cadenceType = row.cadence_type as CadenceType;
    const cadenceConfig = (row.cadence_config ?? {}) as {
      weekdays?: number[];
      intervalDays?: number;
    };
    const occurrences = occByHabit.get(row.id) ?? [];
    const byDate = new Map(
      occurrences.map((o) => [o.scheduledFor, o.status]),
    );

    const weekStatuses: Record<string, OccurrenceStatus | null> = {};
    for (const dayKey of weekDateKeys) {
      weekStatuses[dayKey] = byDate.get(dayKey) ?? null;
    }

    const def = {
      cadenceType,
      cadenceConfig,
      targetPerPeriod: row.target_per_period,
      activeFrom: row.active_from,
      activeUntil: row.active_until,
    };

    heatmapInputs.push({ id: row.id, def, occurrences });

    return {
      id: row.id,
      goalId: row.goal_id,
      title: row.title,
      description: row.description ?? "",
      cadenceType,
      cadenceConfig,
      targetPerPeriod: row.target_per_period,
      unit: row.unit,
      activeFrom: row.active_from,
      activeUntil: row.active_until,
      scheduledToday: isHabitScheduledOnDate(def, todayDateKey),
      todayStatus: byDate.get(todayDateKey) ?? null,
      weekStatuses,
      streakDays: computeHabitStreakDays(def, occurrences, todayDateKey),
      adherence7d: calculateHabitAdherence(
        def,
        occurrences,
        window7dStart,
        todayDateKey,
      ),
      adherence30d: calculateHabitAdherence(
        def,
        occurrences,
        window30dStart,
        todayDateKey,
      ),
    };
  });

  const scheduledTodayHabits = habits.filter((h) => h.scheduledToday);
  const doneTodayCount = scheduledTodayHabits.filter(
    (h) => h.todayStatus === "completed",
  ).length;

  let longestStreakDays = 0;
  let longestStreakHabitTitle: string | null = null;
  for (const h of habits) {
    if (h.streakDays > longestStreakDays) {
      longestStreakDays = h.streakDays;
      longestStreakHabitTitle = h.title;
    }
  }

  const measured30d = habits
    .map((h) => h.adherence30d.adherencePercent)
    .filter((v): v is number => v !== null);
  const consistency30dPercent =
    measured30d.length > 0
      ? Math.round(
          measured30d.reduce((sum, v) => sum + v, 0) / measured30d.length,
        )
      : null;

  const heatmap12w = compute12WeekHabitHeatmap(heatmapInputs, todayDateKey);

  return {
    timeZone,
    todayDateKey,
    weekDateKeys,
    kpis: {
      doneTodayCount,
      scheduledTodayCount: scheduledTodayHabits.length,
      longestStreakDays,
      longestStreakHabitTitle,
      consistency30dPercent,
    },
    heatmap12w,
    habits,
    goals: (goalsRes.data ?? []).map((g) => ({ id: g.id, title: g.title })),
  };
}

export async function createHabit(
  userId: string,
  input: {
    title: string;
    description: string;
    goalId?: string;
    cadenceType: CadenceType;
    weekdays: number[];
    targetPerPeriod: number;
    intervalDays: number;
    unit?: string;
  },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();
  const timeZone = profile?.timezone || "Africa/Lagos";
  const todayDateKey = getLocalDateKey(new Date(), timeZone);

  const cadenceConfig =
    input.cadenceType === "selected_days"
      ? { weekdays: input.weekdays }
      : input.cadenceType === "custom"
        ? { intervalDays: input.intervalDays }
        : {};

  const { data, error } = await supabase
    .from("habits")
    .insert({
      user_id: userId,
      goal_id: input.goalId ?? null,
      title: input.title,
      description: input.description,
      cadence_type: input.cadenceType,
      cadence_config: cadenceConfig,
      target_per_period: input.targetPerPeriod,
      unit: input.unit ?? null,
      active_from: todayDateKey,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create habit.");
  }

  await recordAuditEvent({
    userId,
    action: "habit.created",
    entityType: "habit",
    entityId: data.id,
    metadata: { cadenceType: input.cadenceType },
  });

  await createInAppReminder(userId, {
    type: "habit_created",
    title: `Habit added: ${input.title}`,
    body: `Scheduled starting ${todayDateKey} (${timeZone}).`,
    scheduledAtIso: new Date().toISOString(),
    deduplicationKey: `habit-created:${data.id}`,
    payload: { habitId: data.id },
  });

  return data.id;
}

export async function logHabitOccurrence(
  userId: string,
  input: {
    habitId: string;
    dateKey: string;
    status: OccurrenceStatus;
    note?: string;
  },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: habit, error: habitError } = await supabase
    .from("habits")
    .select("id, cadence_type")
    .eq("id", input.habitId)
    .eq("user_id", userId)
    .maybeSingle();

  if (habitError || !habit) {
    throw new Error("Habit not found.");
  }

  const occurrenceKey = buildOccurrenceKey(
    habit.cadence_type as CadenceType,
    input.dateKey,
  );

  const { error } = await supabase.from("habit_occurrences").upsert(
    {
      user_id: userId,
      habit_id: input.habitId,
      occurrence_key: occurrenceKey,
      scheduled_for: input.dateKey,
      status: input.status,
      note: input.note ?? null,
      completed_at:
        input.status === "completed" || input.status === "partial"
          ? new Date().toISOString()
          : null,
    },
    { onConflict: "habit_id,occurrence_key" },
  );

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Reassigns a habit to concrete weekdays (`selected_days`), enabling users to move
 * weekly sessions to different days directly from the Plan week board.
 */
export async function updateHabitWeekdays(
  userId: string,
  habitId: string,
  weekdays: readonly number[],
): Promise<void> {
  const uniqueSorted = [...new Set(weekdays)].sort((a, b) => a - b);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("habits")
    .update({
      cadence_type: "selected_days",
      cadence_config: { weekdays: uniqueSorted },
      target_per_period: 1,
    })
    .eq("id", habitId)
    .eq("user_id", userId)
    .select("id, goal_id, title")
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message ?? "Habit not found.");
  }

  // Keep matching recurring Planner blocks aligned with the updated weekdays
  if (data.goal_id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("timezone")
      .eq("id", userId)
      .maybeSingle();
    const timeZone = profile?.timezone || "Africa/Lagos";

    await syncRecurringTaskWeekdaysForHabit(userId, {
      goalId: data.goal_id,
      habitTitle: data.title,
      weekdays: uniqueSorted,
      timeZone,
    });
  }

  await recordAuditEvent({
    userId,
    action: "habit.schedule_updated",
    entityType: "habit",
    entityId: habitId,
    metadata: { weekdays: uniqueSorted.join(",") },
  });
}

/**
 * Updates a habit's title and description (e.g. setting this week's specific topic).
 */
export async function updateHabitDetails(
  userId: string,
  habitId: string,
  input: { title: string; description: string },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("habits")
    .update({
      title: input.title,
      description: input.description,
    })
    .eq("id", habitId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message ?? "Habit not found.");
  }

  await recordAuditEvent({
    userId,
    action: "habit.updated",
    entityType: "habit",
    entityId: habitId,
  });
}

/**
 * Updates habits whose active_from is in the future so the user can begin tracking today.
 */
export async function activateUpcomingHabitsToday(
  userId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();

  const timeZone = profile?.timezone || "Africa/Lagos";
  const todayDateKey = getLocalDateKey(new Date(), timeZone);

  const { error } = await supabase
    .from("habits")
    .update({ active_from: todayDateKey })
    .eq("user_id", userId)
    .gt("active_from", todayDateKey);

  if (error) {
    throw new Error(error.message);
  }
}
