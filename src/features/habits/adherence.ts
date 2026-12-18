import { addDaysToDateKey, getIsoWeekKey } from "@/lib/time/timezone";
import {
  isHabitScheduledOnDate,
  type HabitCadenceDefinition,
} from "./cadence";

export type OccurrenceStatus =
  | "completed"
  | "partial"
  | "skipped"
  | "not_applicable";

export interface HabitOccurrenceSummary {
  scheduledFor: string;
  status: OccurrenceStatus;
}

export interface HabitAdherenceResult {
  eligibleCount: number;
  completedCount: number;
  partialCount: number;
  skippedCount: number;
  adherencePercent: number | null;
  denominatorLabel: string;
}

/**
 * Calculates habit consistency transparently using only eligible scheduled occurrences.
 * Rest days, unscheduled days, and `not_applicable` occurrences are never counted as failures.
 */
export function calculateHabitAdherence(
  habit: HabitCadenceDefinition,
  occurrences: readonly HabitOccurrenceSummary[],
  windowStartDateKey: string,
  windowEndDateKey: string,
): HabitAdherenceResult {
  const byDate = new Map<string, OccurrenceStatus>();
  for (const occ of occurrences) {
    byDate.set(occ.scheduledFor, occ.status);
  }

  if (habit.cadenceType === "times_per_week") {
    // Group active dates in the window by ISO week
    const weeks = new Set<string>();
    let cursor = windowStartDateKey;
    while (cursor <= windowEndDateKey) {
      if (isHabitScheduledOnDate(habit, cursor)) {
        weeks.add(getIsoWeekKey(cursor));
      }
      cursor = addDaysToDateKey(cursor, 1);
    }

    const eligibleCount = weeks.size * Math.max(1, habit.targetPerPeriod);
    if (eligibleCount === 0) {
      return {
        eligibleCount: 0,
        completedCount: 0,
        partialCount: 0,
        skippedCount: 0,
        adherencePercent: null,
        denominatorLabel: "No scheduled weeks in range",
      };
    }

    let completedCount = 0;
    let partialCount = 0;
    let skippedCount = 0;
    for (const occ of occurrences) {
      if (
        occ.scheduledFor < windowStartDateKey ||
        occ.scheduledFor > windowEndDateKey
      ) {
        continue;
      }
      if (occ.status === "completed") completedCount += 1;
      else if (occ.status === "partial") partialCount += 1;
      else if (occ.status === "skipped") skippedCount += 1;
    }

    const score = completedCount + partialCount * 0.5;
    const adherencePercent = Math.min(
      100,
      Math.round((score / eligibleCount) * 100),
    );

    return {
      eligibleCount,
      completedCount,
      partialCount,
      skippedCount,
      adherencePercent,
      denominatorLabel: `${completedCount} of ${eligibleCount} weekly target sessions`,
    };
  }

  // Date-bound cadences (daily, selected_days, custom)
  let eligibleCount = 0;
  let completedCount = 0;
  let partialCount = 0;
  let skippedCount = 0;

  let cursor = windowStartDateKey;
  while (cursor <= windowEndDateKey) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const status = byDate.get(cursor);
      if (status === "not_applicable") {
        cursor = addDaysToDateKey(cursor, 1);
        continue;
      }
      eligibleCount += 1;
      if (status === "completed") completedCount += 1;
      else if (status === "partial") partialCount += 1;
      else if (status === "skipped") skippedCount += 1;
    }
    cursor = addDaysToDateKey(cursor, 1);
  }

  if (eligibleCount === 0) {
    return {
      eligibleCount: 0,
      completedCount: 0,
      partialCount: 0,
      skippedCount: 0,
      adherencePercent: null,
      denominatorLabel: "No scheduled occurrences in range",
    };
  }

  const score = completedCount + partialCount * 0.5;
  const adherencePercent = Math.round((score / eligibleCount) * 100);

  return {
    eligibleCount,
    completedCount,
    partialCount,
    skippedCount,
    adherencePercent,
    denominatorLabel: `${completedCount} of ${eligibleCount} scheduled days`,
  };
}
