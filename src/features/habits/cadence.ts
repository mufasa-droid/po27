import {
  getIsoWeekKey,
  getWeekdayNumber,
  parseDateKey,
} from "@/lib/time/timezone";

export type CadenceType =
  | "daily"
  | "selected_days"
  | "times_per_week"
  | "custom";

export interface HabitCadenceDefinition {
  cadenceType: CadenceType;
  cadenceConfig: {
    weekdays?: number[];
    intervalDays?: number;
  };
  targetPerPeriod: number;
  activeFrom: string;
  activeUntil: string | null;
}

/**
 * Determines whether a date-bound habit is scheduled on the given YYYY-MM-DD local date.
 * For `times_per_week` habits, any active day in the week is eligible for flexible completion.
 */
export function isHabitScheduledOnDate(
  habit: HabitCadenceDefinition,
  dateKey: string,
): boolean {
  if (dateKey < habit.activeFrom) return false;
  if (habit.activeUntil && dateKey > habit.activeUntil) return false;

  switch (habit.cadenceType) {
    case "daily":
      return true;
    case "selected_days": {
      const days = habit.cadenceConfig.weekdays ?? [];
      return days.includes(getWeekdayNumber(dateKey));
    }
    case "times_per_week":
      // Flexible weekly target: eligible on any active day without penalizing rest days.
      return true;
    case "custom": {
      const interval = Math.max(1, habit.cadenceConfig.intervalDays ?? 1);
      const start = parseDateKey(habit.activeFrom);
      const target = parseDateKey(dateKey);
      const startMs = Date.UTC(start.year, start.month - 1, start.day);
      const targetMs = Date.UTC(target.year, target.month - 1, target.day);
      const diffDays = Math.round((targetMs - startMs) / 86_400_000);
      return diffDays >= 0 && diffDays % interval === 0;
    }
  }
}

/**
 * Builds a deterministic, idempotent occurrence key for habit_occurrences.
 * Date-bound habits key by YYYY-MM-DD; `times_per_week` habits key by date within the ISO week.
 */
export function buildOccurrenceKey(
  cadenceType: CadenceType,
  dateKey: string,
): string {
  if (cadenceType === "times_per_week") {
    return `${getIsoWeekKey(dateKey)}:${dateKey}`;
  }
  return dateKey;
}
