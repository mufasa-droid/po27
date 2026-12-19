import { addDaysToDateKey } from "@/lib/time/timezone";

export interface OverviewTaskInput {
  localDateKey: string | null;
  status: "inbox" | "planned" | "in_progress" | "completed" | "cancelled";
}

export interface WeeklyCompletionPoint {
  weekLabel: string;
  plannedCount: number;
  completedCount: number;
  completionPercent: number | null;
}

export interface LifeBalanceAxis {
  domainId: string;
  domainName: string;
  score: number;
}

export interface LifeBalanceSummary {
  hasMeasuredData: boolean;
  axes: LifeBalanceAxis[];
  strongestDomain: string | null;
  weakestDomain: string | null;
}

/**
 * Computes a 12-week completion percentage series from persisted scheduled tasks.
 * Weeks with zero non-cancelled scheduled tasks return completionPercent: null.
 */
export function computeWeeklyCompletionSeries(
  tasks: readonly OverviewTaskInput[],
  todayDateKey: string,
  weeksCount = 12,
): WeeklyCompletionPoint[] {
  const series: WeeklyCompletionPoint[] = [];

  for (let w = weeksCount - 1; w >= 0; w -= 1) {
    const windowEnd = addDaysToDateKey(todayDateKey, -w * 7);
    const windowStart = addDaysToDateKey(windowEnd, -6);

    const weekTasks = tasks.filter(
      (t) =>
        t.localDateKey !== null &&
        t.localDateKey >= windowStart &&
        t.localDateKey <= windowEnd &&
        t.status !== "cancelled",
    );

    const plannedCount = weekTasks.length;
    const completedCount = weekTasks.filter(
      (t) => t.status === "completed",
    ).length;

    series.push({
      weekLabel: windowStart.slice(5),
      plannedCount,
      completedCount,
      completionPercent:
        plannedCount > 0
          ? Math.round((completedCount / plannedCount) * 100)
          : null,
    });
  }

  return series;
}

/**
 * Computes per-domain balance scores (0..100) from real goal progress percentages.
 * Never fabricates strongest/weakest labels when no domain has measured progress.
 */
export function computeLifeBalanceSummary(
  domains: readonly { id: string; name: string }[],
  goals: readonly {
    domainId: string;
    progressPercent: number | null;
  }[],
): LifeBalanceSummary {
  const axes: LifeBalanceAxis[] = domains.slice(0, 8).map((domain) => {
    const domainGoals = goals.filter(
      (g) => g.domainId === domain.id && g.progressPercent !== null,
    );
    if (domainGoals.length === 0) {
      return { domainId: domain.id, domainName: domain.name, score: 0 };
    }
    const avg = Math.round(
      domainGoals.reduce((sum, g) => sum + (g.progressPercent ?? 0), 0) /
        domainGoals.length,
    );
    return { domainId: domain.id, domainName: domain.name, score: avg };
  });

  const measuredAxes = axes.filter((a) => a.score > 0);
  if (measuredAxes.length === 0) {
    return {
      hasMeasuredData: false,
      axes,
      strongestDomain: null,
      weakestDomain: null,
    };
  }

  const sorted = [...axes].sort((a, b) => b.score - a.score);
  return {
    hasMeasuredData: true,
    axes,
    strongestDomain: sorted[0]?.domainName ?? null,
    weakestDomain: sorted[sorted.length - 1]?.domainName ?? null,
  };
}

/**
 * Computes a time-of-day greeting in the user's local timezone.
 */
export function getTimeOfDayGreeting(
  timeZone: string,
  displayName: string,
): string {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hour12: false,
  }).format(new Date());
  const hour = Number(hourStr);
  const salutation =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return displayName ? `${salutation}, ${displayName}` : salutation;
}
