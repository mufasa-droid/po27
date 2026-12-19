import { addDaysToDateKey } from "@/lib/time/timezone";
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
 * Counts consecutive scheduled days completed ending on or before todayDateKey.
 * Rest days and `not_applicable` occurrences do not break the streak.
 */
export function computeHabitStreakDays(
  habit: HabitCadenceDefinition,
  occurrences: readonly { scheduledFor: string; status: OccurrenceStatus }[],
  todayDateKey: string,
  maxLookbackDays = 90,
): number {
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
