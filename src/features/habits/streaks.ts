import { addDaysToDateKey, getIsoWeekKey, getWeekDateKeys } from "@/lib/time/timezone";
import type { OccurrenceStatus } from "./adherence";
import {
  isHabitScheduledOnDate,
  type HabitCadenceDefinition,
} from "./cadence";

export interface HeatmapCell {
  dateKey: string;
  completedCount: number;
  scheduledCount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * Counts consecutive completed sessions ending on or before todayDateKey.
 * - For date-bound habits: rest days and `not_applicable` occurrences never break the streak.
 * - For `times_per_week` habits: evaluates week-by-week against `targetPerPeriod` so rest days
 *   never break the streak while still requiring weekly targets to be met in completed weeks.
 */
export function computeHabitStreakDays(
  habit: HabitCadenceDefinition,
  occurrences: readonly { scheduledFor: string; status: OccurrenceStatus }[],
  todayDateKey: string,
  maxLookbackDays = 400,
): number {
  if (habit.cadenceType === "times_per_week") {
    const completedByWeek = new Map<string, number>();
    for (const occ of occurrences) {
      if (occ.scheduledFor > todayDateKey || occ.scheduledFor < habit.activeFrom) {
        continue;
      }
      if (occ.status === "completed") {
        const weekKey = getIsoWeekKey(occ.scheduledFor);
        completedByWeek.set(weekKey, (completedByWeek.get(weekKey) ?? 0) + 1);
      }
    }

    const target = Math.max(1, habit.targetPerPeriod);
    const maxWeeks = Math.ceil(maxLookbackDays / 7);
    let streak = 0;

    for (let weekOffset = 0; weekOffset < maxWeeks; weekOffset += 1) {
      const anchorDate = addDaysToDateKey(todayDateKey, -weekOffset * 7);
      const weekDates = getWeekDateKeys(anchorDate, "monday");
      const weekStart = weekDates[0]!;
      const weekEnd = weekDates[6]!;
      if (weekEnd < habit.activeFrom) break;

      const weekKey = getIsoWeekKey(weekStart);
      const completedCount = completedByWeek.get(weekKey) ?? 0;

      if (weekOffset === 0) {
        // Current week is still in progress: keep any completions so far without failing on unlogged days.
        streak += completedCount;
        continue;
      }

      if (completedCount >= target) {
        streak += completedCount;
      } else {
        break;
      }
    }

    return streak;
  }

  const byDate = new Map(occurrences.map((o) => [o.scheduledFor, o.status]));
  let streak = 0;

  for (let offset = 0; offset < maxLookbackDays; offset += 1) {
    const dateKey = addDaysToDateKey(todayDateKey, -offset);
    if (dateKey < habit.activeFrom) break;
    if (!isHabitScheduledOnDate(habit, dateKey)) continue;

    const status = byDate.get(dateKey);
    if (status === "not_applicable") continue;
    if (status === "completed") {
      streak += 1;
    } else if (offset === 0 && !status) {
      // Today not logged yet does not break an active streak from yesterday.
      continue;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Builds an 84-day (12 weeks x 7 days) consistency heatmap from real habit_occurrences.
 */
export function compute12WeekHabitHeatmap(
  habits: readonly {
    id: string;
    def: HabitCadenceDefinition;
    occurrences: readonly { scheduledFor: string; status: OccurrenceStatus }[];
  }[],
  todayDateKey: string,
): HeatmapCell[] {
  const occLookup = new Map<string, Map<string, OccurrenceStatus>>();
  for (const h of habits) {
    occLookup.set(
      h.id,
      new Map(h.occurrences.map((o) => [o.scheduledFor, o.status])),
    );
  }

  const cells: HeatmapCell[] = [];
  for (let offset = 83; offset >= 0; offset -= 1) {
    const dateKey = addDaysToDateKey(todayDateKey, -offset);
    let scheduledCount = 0;
    let completedCount = 0;

    for (const h of habits) {
      if (!isHabitScheduledOnDate(h.def, dateKey)) continue;
      const status = occLookup.get(h.id)?.get(dateKey);
      if (status === "not_applicable") continue;
      scheduledCount += 1;
      if (status === "completed") {
        completedCount += 1;
      }
    }

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (scheduledCount > 0 && completedCount > 0) {
      const ratio = completedCount / scheduledCount;
      level = ratio >= 0.85 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : 1;
    }

    cells.push({ dateKey, completedCount, scheduledCount, level });
  }

  return cells;
}
