/**
 * Documented, pure analytics metric calculations.
 * Distinguishes `no_data` (missing records) from zero activity.
 */

export interface PlannedTaskMetricInput {
  id: string;
  localDateKey: string | null;
  status: "inbox" | "planned" | "in_progress" | "completed" | "cancelled";
  estimatedMinutes: number | null;
}

export interface ActivityLogMetricInput {
  localDateKey: string;
  durationMinutes: number | null;
}

export interface PlannedVsCompletedSummary {
  coverageStatus: "no_data" | "measured";
  plannedCount: number;
  completedCount: number;
  completionPercent: number | null;
  plannedMinutes: number;
  loggedMinutes: number;
  definition: string;
}

export interface DailyTrendPoint {
  dateKey: string;
  plannedCount: number;
  completedCount: number;
  loggedMinutes: number;
}

/**
 * Computes planned vs. completed task counts and minutes over a dateKey window.
 * Cancelled tasks are excluded from the planned denominator.
 */
export function computePlannedVsCompleted(
  tasks: readonly PlannedTaskMetricInput[],
  activityLogs: readonly ActivityLogMetricInput[],
  windowDateKeys: readonly string[],
): PlannedVsCompletedSummary {
  const windowSet = new Set(windowDateKeys);

  const scheduledTasks = tasks.filter(
    (t) =>
      t.localDateKey !== null &&
      windowSet.has(t.localDateKey) &&
      t.status !== "cancelled",
  );

  const windowLogs = activityLogs.filter((l) => windowSet.has(l.localDateKey));

  if (scheduledTasks.length === 0 && windowLogs.length === 0) {
    return {
      coverageStatus: "no_data",
      plannedCount: 0,
      completedCount: 0,
      completionPercent: null,
      plannedMinutes: 0,
      loggedMinutes: 0,
      definition:
        "No scheduled tasks or activity logs recorded in this window.",
    };
  }

  const plannedCount = scheduledTasks.length;
  const completedCount = scheduledTasks.filter(
    (t) => t.status === "completed",
  ).length;
  const completionPercent =
    plannedCount > 0 ? Math.round((completedCount / plannedCount) * 100) : null;

  const plannedMinutes = scheduledTasks.reduce(
    (sum, t) => sum + (t.estimatedMinutes ?? 0),
    0,
  );
  const loggedMinutes = windowLogs.reduce(
    (sum, l) => sum + (l.durationMinutes ?? 0),
    0,
  );

  return {
    coverageStatus: "measured",
    plannedCount,
    completedCount,
    completionPercent,
    plannedMinutes,
    loggedMinutes,
    definition:
      "Completed non-cancelled scheduled tasks divided by total non-cancelled scheduled tasks in the selected window.",
  };
}

/**
 * Builds a chronological daily trend series matching persisted tasks and activity logs.
 */
export function computeDailyTrendSeries(
  tasks: readonly PlannedTaskMetricInput[],
  activityLogs: readonly ActivityLogMetricInput[],
  windowDateKeys: readonly string[],
): DailyTrendPoint[] {
  return windowDateKeys.map((dateKey) => {
    const dayTasks = tasks.filter(
      (t) => t.localDateKey === dateKey && t.status !== "cancelled",
    );
    const dayLogs = activityLogs.filter((l) => l.localDateKey === dateKey);

    return {
      dateKey,
      plannedCount: dayTasks.length,
      completedCount: dayTasks.filter((t) => t.status === "completed").length,
      loggedMinutes: dayLogs.reduce(
        (sum, l) => sum + (l.durationMinutes ?? 0),
        0,
      ),
    };
  });
}
