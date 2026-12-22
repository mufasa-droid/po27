import { getWeekdayNumber } from "@/lib/time/timezone";

export interface RecurrenceRule {
  frequency: "daily" | "weekdays" | "weekly" | "selected_days";
  startTime: string;
  durationMinutes: number;
  anchorWeekday?: number;
  weekdays?: number[];
}

/**
 * Returns the explicit list of active weekdays (0=Sun..6=Sat) for a recurrence rule.
 */
export function getRuleWeekdays(rule: RecurrenceRule): number[] {
  if (rule.frequency === "daily") return [0, 1, 2, 3, 4, 5, 6];
  if (rule.frequency === "weekdays") return [1, 2, 3, 4, 5];
  if (rule.frequency === "selected_days") {
    return [...new Set(rule.weekdays ?? [])].sort((a, b) => a - b);
  }
  return [rule.anchorWeekday ?? 1];
}

/**
 * Checks whether a recurring task template should occur on a given YYYY-MM-DD local date.
 */
export function shouldRecurrenceOccurOnDate(
  rule: RecurrenceRule,
  dateKey: string,
): boolean {
  const weekday = getWeekdayNumber(dateKey);
  if (rule.frequency === "daily") return true;
  if (rule.frequency === "weekdays") return weekday >= 1 && weekday <= 5;
  if (rule.frequency === "selected_days") {
    return (rule.weekdays ?? []).includes(weekday);
  }
  if (rule.frequency === "weekly") {
    return weekday === (rule.anchorWeekday ?? 1);
  }
  return false;
}

/**
 * Matches a recurring Planner task template title to a weekly habit title
 * while protecting unrelated daily/recovery/planning templates in the same goal.
 */
export function doesTaskMatchHabit(
  taskTitle: string,
  habitTitle: string,
): boolean {
  const t = taskTitle.toLowerCase();
  const h = habitTitle.toLowerCase();

  // Protect distinct anchor blocks from being overwritten by sibling habits
  if (t.includes("quran memorisation") && !h.includes("memorise")) return false;
  if (t.includes("daily reading") && !h.includes("read")) return false;
  if (t.includes("active recovery") && !h.includes("recovery")) return false;
  if (t.includes("weekly planning") && !h.includes("weekly planning")) {
    return false;
  }

  // Specific topic pairs
  if (h.includes("quran revision")) return t.includes("quran revision");
  if (h.includes("subject deep-dive") || h.includes("general knowledge")) {
    return t.includes("general knowledge");
  }
  if (h.includes("mandarin")) return t.includes("mandarin");
  if (h.includes("go study") || h.includes("go programming")) {
    return t.startsWith("go ") || t.includes(" go ");
  }
  if (h.includes("record") && h.includes("speaking")) {
    return t.includes("record 1 talk") || t.includes("record");
  }
  if (h.includes("public speaking") || h.includes("speaking practice")) {
    return t.includes("speaking drill");
  }
  if (h.includes("workout")) {
    return (
      t.includes("strength") ||
      t.includes("cardio") ||
      t.includes("conditioning") ||
      t.includes("workout")
    );
  }

  // Generic exact/prefix match fallback for user-created habits
  return t === h || t.includes(h) || h.includes(t);
}
