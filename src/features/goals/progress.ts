export interface MilestoneProgressInput {
  status: "pending" | "in_progress" | "completed" | "skipped";
}

export interface GoalProgressInput {
  metricType:
    | "milestone"
    | "boolean"
    | "count"
    | "duration"
    | "quantity"
    | "qualitative";
  status: "draft" | "active" | "paused" | "completed" | "archived";
  targetValue: number | null;
  currentValue: number | null;
  baselineValue: number | null;
  unit: string | null;
  milestones: readonly MilestoneProgressInput[];
}

export interface DerivedGoalProgress {
  source: "milestones" | "user_entered" | "status_only" | "no_data";
  percent: number | null;
  summary: string;
}

/**
 * Derives transparent goal progress from persisted milestones or explicit user-entered values.
 * Never fabricates progress when no milestones or measurements exist.
 */
export function deriveGoalProgress(
  goal: GoalProgressInput,
): DerivedGoalProgress {
  if (goal.milestones.length > 0) {
    const eligible = goal.milestones.filter((m) => m.status !== "skipped");
    const completed = eligible.filter((m) => m.status === "completed").length;
    if (eligible.length === 0) {
      return {
        source: "no_data",
        percent: null,
        summary: "All milestones skipped",
      };
    }
    const percent = Math.round((completed / eligible.length) * 100);
    return {
      source: "milestones",
      percent,
      summary: `${completed} of ${eligible.length} milestones completed`,
    };
  }

  if (
    goal.targetValue !== null &&
    goal.targetValue > 0 &&
    goal.currentValue !== null
  ) {
    const baseline = goal.baselineValue ?? 0;
    const span = goal.targetValue - baseline;
    const ratio =
      span > 0
        ? (goal.currentValue - baseline) / span
        : goal.currentValue / goal.targetValue;
    const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    const unitSuffix = goal.unit ? ` ${goal.unit}` : "";
    return {
      source: "user_entered",
      percent,
      summary: `${goal.currentValue} / ${goal.targetValue}${unitSuffix} (user-entered)`,
    };
  }

  if (goal.status === "completed") {
    return {
      source: "status_only",
      percent: 100,
      summary: "Marked completed",
    };
  }

  return {
    source: "no_data",
    percent: null,
    summary: "No milestones or measurements recorded yet",
  };
}
