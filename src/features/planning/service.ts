import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createInAppReminder } from "@/features/notifications/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  addDaysToDateKey,
  formatTimeInTimezone,
  getLocalDateKey,
  getWeekDateKeys,
  getWeekdayNumber,
  localDateTimeToUtcIso,
  type WeekStartsOn,
} from "@/lib/time/timezone";
import { calculateDailyCapacity, findOverlappingTimeBlock } from "./overlap";

export interface PlannerTaskItem {
  id: string;
  goalId: string | null;
  parentTaskId: string | null;
  title: string;
  status: "inbox" | "planned" | "in_progress" | "completed" | "cancelled";
  priority: "low" | "medium" | "high";
  estimatedMinutes: number | null;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  occurrenceDate: string | null;
  localDateKey: string | null;
  localTimeRange: string | null;
}

export interface PlannerWorkspaceData {
  timeZone: string;
  todayDateKey: string;
  weekDateKeys: string[];
  planningDayStart: string;
  planningDayEnd: string;
  todayCapacity: {
    plannedMinutes: number;
    availableMinutes: number;
    utilizationPercent: number;
  };
  scheduledBlocks: PlannerTaskItem[];
  unscheduledInbox: PlannerTaskItem[];
  goals: Array<{ id: string; title: string }>;
}

interface RecurrenceRule {
  frequency: "daily" | "weekdays" | "weekly";
  startTime: string;
  durationMinutes: number;
  anchorWeekday?: number;
}

function shouldOccurOnDate(rule: RecurrenceRule, dateKey: string): boolean {
  const weekday = getWeekdayNumber(dateKey);
  if (rule.frequency === "daily") return true;
  if (rule.frequency === "weekdays") return weekday >= 1 && weekday <= 5;
  if (rule.frequency === "weekly") {
    return weekday === (rule.anchorWeekday ?? 1);
  }
  return false;
}

function addMinutesToTime(timeHHMM: string, durationMinutes: number): string {
  const [h, m] = timeHHMM.split(":").map(Number);
  const total = Math.min(23 * 60 + 59, (h ?? 0) * 60 + (m ?? 0) + durationMinutes);
  const endH = String(Math.floor(total / 60)).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${endH}:${endM}`;
}

/**
 * Materializes recurring task occurrences idempotently for the given date keys.
 */
async function materializeRecurringTasksForDates(
  userId: string,
  timeZone: string,
  dateKeys: readonly string[],
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: templates, error } = await supabase
    .from("tasks")
    .select("id, goal_id, title, description, priority, estimated_minutes, recurrence_rule")
    .eq("user_id", userId)
    .is("parent_task_id", null)
    .not("recurrence_rule", "is", null);

  if (error || !templates || templates.length === 0) return;

  const templateIds = templates.map((t) => t.id);
  const { data: existingRows } = await supabase
    .from("tasks")
    .select("parent_task_id, occurrence_date")
    .eq("user_id", userId)
    .in("parent_task_id", templateIds)
    .in("occurrence_date", [...dateKeys]);

  const existingByTemplate = new Map<string, Set<string>>();
  for (const row of existingRows ?? []) {
    const parentId = row.parent_task_id as string | null;
    const occDate = row.occurrence_date as string | null;
    if (!parentId || !occDate) continue;
    const set = existingByTemplate.get(parentId) ?? new Set<string>();
    set.add(occDate);
    existingByTemplate.set(parentId, set);
  }

  const rowsToInsert: Array<Record<string, unknown>> = [];
  for (const template of templates) {
    const rule = template.recurrence_rule as RecurrenceRule | null;
    if (!rule || !rule.frequency || !rule.startTime) continue;

    const existingDates = existingByTemplate.get(template.id) ?? new Set();
    for (const dateKey of dateKeys) {
      if (!shouldOccurOnDate(rule, dateKey)) continue;
      if (existingDates.has(dateKey)) continue;

      const startIso = localDateTimeToUtcIso(dateKey, rule.startTime, timeZone);
      const endHHMM = addMinutesToTime(
        rule.startTime,
        rule.durationMinutes || template.estimated_minutes || 30,
      );
      const endIso = localDateTimeToUtcIso(dateKey, endHHMM, timeZone);

      rowsToInsert.push({
        user_id: userId,
        goal_id: template.goal_id,
        parent_task_id: template.id,
        title: template.title,
        description: template.description ?? "",
        status: "planned",
        priority: template.priority,
        estimated_minutes:
          rule.durationMinutes || template.estimated_minutes || 30,
        scheduled_start_at: startIso,
        scheduled_end_at: endIso,
        occurrence_date: dateKey,
      });
    }
  }

  if (rowsToInsert.length > 0) {
    // Use insert (not upsert) because tasks_parent_occurrence_unique_idx is a partial unique index.
    const { error: insertError } = await supabase
      .from("tasks")
      .insert(rowsToInsert);

    if (insertError) {
      if (insertError.code === "23505") {
        // Concurrent render already inserted one or more occurrences; insert remaining individually.
        for (const row of rowsToInsert) {
          const { error: singleErr } = await supabase.from("tasks").insert(row);
          if (singleErr && singleErr.code !== "23505") {
            throw new Error(
              `Failed to materialize recurring task: ${singleErr.message}`,
            );
          }
        }
      } else {
        throw new Error(
          `Failed to materialize recurring task: ${insertError.message}`,
        );
      }
    }
  }
}

export async function getPlannerWorkspaceData(
  userId: string,
  anchorDateKey?: string,
): Promise<PlannerWorkspaceData> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, prefsRes, goalsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone, week_starts_on")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("user_preferences")
      .select("planning_day_start, planning_day_end")
      .eq("user_id", userId)
      .maybeSingle(),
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
  if (prefsRes.error) {
    throw new Error(`Failed to load preferences: ${prefsRes.error.message}`);
  }
  if (goalsRes.error) {
    throw new Error(`Failed to load goals: ${goalsRes.error.message}`);
  }

  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const weekStartsOn = (profileRes.data?.week_starts_on ||
    "monday") as WeekStartsOn;
  const planningDayStart =
    (prefsRes.data?.planning_day_start as string | undefined)?.slice(0, 5) ||
    "06:00";
  const planningDayEnd =
    (prefsRes.data?.planning_day_end as string | undefined)?.slice(0, 5) ||
    "22:00";

  const todayDateKey = getLocalDateKey(new Date(), timeZone);
  const weekDateKeys = getWeekDateKeys(
    anchorDateKey || todayDateKey,
    weekStartsOn,
  );

  await materializeRecurringTasksForDates(userId, timeZone, weekDateKeys);

  // Bounded queries: visible week (with 1-day UTC margin) + active unscheduled inbox.
  const weekStartBufIso = `${addDaysToDateKey(weekDateKeys[0]!, -1)}T00:00:00.000Z`;
  const weekEndBufIso = `${addDaysToDateKey(weekDateKeys[weekDateKeys.length - 1]!, 1)}T23:59:59.999Z`;

  const [weekTasksRes, inboxTasksRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .is("recurrence_rule", null)
      .gte("scheduled_start_at", weekStartBufIso)
      .lte("scheduled_start_at", weekEndBufIso)
      .order("scheduled_start_at", { ascending: true, nullsFirst: false }),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .is("recurrence_rule", null)
      .is("scheduled_start_at", null)
      .not("status", "in", "(completed,cancelled)")
      .order("created_at", { ascending: false }),
  ]);

  if (weekTasksRes.error) {
    throw new Error(weekTasksRes.error.message);
  }
  if (inboxTasksRes.error) {
    throw new Error(inboxTasksRes.error.message);
  }

  const taskRows = [
    ...(weekTasksRes.data ?? []),
    ...(inboxTasksRes.data ?? []),
  ];

  const allItems: PlannerTaskItem[] = (taskRows ?? []).map((row) => {
    const startAt = row.scheduled_start_at as string | null;
    const endAt = row.scheduled_end_at as string | null;
    const localDateKey = startAt
      ? getLocalDateKey(new Date(startAt), timeZone)
      : row.occurrence_date;
    const localTimeRange =
      startAt && endAt
        ? `${formatTimeInTimezone(startAt, timeZone)} – ${formatTimeInTimezone(endAt, timeZone)}`
        : null;

    return {
      id: row.id,
      goalId: row.goal_id,
      parentTaskId: row.parent_task_id,
      title: row.title,
      status: row.status,
      priority: row.priority,
      estimatedMinutes: row.estimated_minutes,
      scheduledStartAt: startAt,
      scheduledEndAt: endAt,
      occurrenceDate: row.occurrence_date,
      localDateKey,
      localTimeRange,
    };
  });

  const weekSet = new Set(weekDateKeys);
  const scheduledBlocks = allItems.filter(
    (item) =>
      item.scheduledStartAt &&
      item.scheduledEndAt &&
      item.localDateKey &&
      weekSet.has(item.localDateKey),
  );

  const unscheduledInbox = allItems.filter(
    (item) =>
      !item.scheduledStartAt &&
      item.status !== "completed" &&
      item.status !== "cancelled",
  );

  const todayBlocks = scheduledBlocks
    .filter((b) => b.localDateKey === todayDateKey && b.status !== "cancelled")
    .map((b) => ({
      scheduledStartAt: b.scheduledStartAt!,
      scheduledEndAt: b.scheduledEndAt!,
    }));

  const todayCapacity = calculateDailyCapacity(
    todayBlocks,
    planningDayStart,
    planningDayEnd,
  );

  return {
    timeZone,
    todayDateKey,
    weekDateKeys,
    planningDayStart,
    planningDayEnd,
    todayCapacity,
    scheduledBlocks,
    unscheduledInbox,
    goals: (goalsRes.data ?? []).map((g) => ({ id: g.id, title: g.title })),
  };
}

export async function scheduleTaskTimeBlock(
  userId: string,
  input: {
    taskId: string;
    dateKey: string;
    startTime: string;
    endTime: string;
  },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();

  const timeZone = profile?.timezone || "Africa/Lagos";
  const startIso = localDateTimeToUtcIso(input.dateKey, input.startTime, timeZone);
  const endIso = localDateTimeToUtcIso(input.dateKey, input.endTime, timeZone);

  const { data: existingTask, error: taskError } = await supabase
    .from("tasks")
    .select("id, title, scheduled_start_at")
    .eq("id", input.taskId)
    .eq("user_id", userId)
    .maybeSingle();

  if (taskError || !existingTask) {
    throw new Error("Task not found.");
  }

  const { data: existingBlocks, error: blocksError } = await supabase
    .from("tasks")
    .select("id, title, scheduled_start_at, scheduled_end_at")
    .eq("user_id", userId)
    .neq("status", "cancelled")
    .not("scheduled_start_at", "is", null)
    .not("scheduled_end_at", "is", null);

  if (blocksError) {
    throw new Error(blocksError.message);
  }

  const overlap = findOverlappingTimeBlock(
    startIso,
    endIso,
    (existingBlocks ?? []).map((b) => ({
      id: b.id,
      title: b.title,
      scheduledStartAt: b.scheduled_start_at,
      scheduledEndAt: b.scheduled_end_at,
    })),
    input.taskId,
  );

  if (overlap) {
    throw new Error(
      `Time block overlaps with "${overlap.title}". Choose a non-overlapping window.`,
    );
  }

  const { error: updateError } = await supabase
    .from("tasks")
    .update({
      status: "planned",
      scheduled_start_at: startIso,
      scheduled_end_at: endIso,
      occurrence_date: input.dateKey,
    })
    .eq("id", input.taskId)
    .eq("user_id", userId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  const action = existingTask.scheduled_start_at
    ? "task.rescheduled"
    : "task.scheduled";

  await recordAuditEvent({
    userId,
    action,
    entityType: "task",
    entityId: input.taskId,
    metadata: { dateKey: input.dateKey, startTime: input.startTime },
  });

  await createInAppReminder(userId, {
    type: "scheduled_task",
    title: `Planned: ${existingTask.title}`,
    body: `Scheduled for ${input.dateKey} at ${input.startTime} (${timeZone}).`,
    scheduledAtIso: startIso,
    deduplicationKey: `task-block:${input.taskId}:${input.dateKey}:${input.startTime}`,
    payload: { taskId: input.taskId },
  });
}

export async function createRecurringTaskTemplate(
  userId: string,
  input: {
    title: string;
    goalId?: string;
    frequency: "daily" | "weekdays" | "weekly";
    startTime: string;
    durationMinutes: number;
  },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();
  const timeZone = profile?.timezone || "Africa/Lagos";
  const todayKey = getLocalDateKey(new Date(), timeZone);

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      goal_id: input.goalId ?? null,
      title: input.title,
      status: "planned",
      estimated_minutes: input.durationMinutes,
      recurrence_rule: {
        frequency: input.frequency,
        startTime: input.startTime,
        durationMinutes: input.durationMinutes,
        anchorWeekday: getWeekdayNumber(todayKey),
      },
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create recurring task.");
  }

  await recordAuditEvent({
    userId,
    action: "task.recurring_created",
    entityType: "task",
    entityId: data.id,
    metadata: { frequency: input.frequency },
  });

  return data.id;
}
