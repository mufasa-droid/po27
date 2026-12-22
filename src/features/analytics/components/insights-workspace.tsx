import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";
import type { InsightsSnapshot } from "@/features/analytics/service";

function formatFriendlyDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function InsightsWorkspace({ snapshot }: { snapshot: InsightsSnapshot }) {
  const maxTrendPlanned = Math.max(
    1,
    ...snapshot.trendSeries.map((p) => p.plannedCount),
  );

  // Show measured habits first, then active habits up to a clean scannable cap
  const sortedHabits = [...snapshot.habitConsistency].sort((a, b) => {
    const aHas = a.adherence.adherencePercent !== null ? 0 : 1;
    const bHas = b.adherence.adherencePercent !== null ? 0 : 1;
    if (aHas !== bHas) return aHas - bHas;
    return (
      (b.adherence.adherencePercent ?? -1) -
      (a.adherence.adherencePercent ?? -1)
    );
  });
  const displayedHabits = sortedHabits.slice(0, 12);
  const hiddenHabitsCount = sortedHabits.length - displayedHabits.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${formatFriendlyDate(snapshot.windowStart)} – ${formatFriendlyDate(snapshot.windowEnd)} (${snapshot.timeZone})`}
        title="Insights"
        description="Progress metrics computed strictly from persisted tasks, habits, milestones, and activity logs."
        actions={
          <div
            role="group"
            aria-label="Analytics range"
            className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            <Link
              href="/insights?range=7"
              className={`rounded-[var(--radius-sm)] px-3 py-1 text-xs font-medium ${
                snapshot.rangeDays === 7
                  ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              7 days
            </Link>
            <Link
              href="/insights?range=30"
              className={`rounded-[var(--radius-sm)] px-3 py-1 text-xs font-medium ${
                snapshot.rangeDays === 30
                  ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              30 days
            </Link>
          </div>
        }
      />

      {/* Planned vs Completed */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Planned vs. Completed</CardTitle>
            <CardDescription>
              {snapshot.plannedVsCompleted.coverageStatus === "no_data"
                ? "No data in window"
                : `${snapshot.plannedVsCompleted.completedCount} of ${snapshot.plannedVsCompleted.plannedCount} scheduled tasks`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-[var(--text-primary)]">
              {snapshot.plannedVsCompleted.completionPercent !== null
                ? `${snapshot.plannedVsCompleted.completionPercent}%`
                : "No data"}
            </p>
          </CardContent>
          <CardFooter>
            <span>{snapshot.plannedVsCompleted.definition}</span>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Logged Focus Time</CardTitle>
            <CardDescription>
              Manual activity logs vs. planned estimates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-[var(--text-primary)]">
              {snapshot.plannedVsCompleted.loggedMinutes}m
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
              Planned estimates: {snapshot.plannedVsCompleted.plannedMinutes}m
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reflections Recorded</CardTitle>
            <CardDescription>
              Private entries stored in your journal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-[var(--text-primary)]">
              {snapshot.reflectionCount}
            </p>
          </CardContent>
          <CardFooter>
            <Link
              href="/journal"
              className="font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Journal
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Daily Trend */}
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Daily Completion Trend</CardTitle>
            <CardDescription>
              Each bar reflects persisted scheduled tasks and logged minutes for that date.
            </CardDescription>
          </div>
          <div className="hidden shrink-0 items-center gap-3 text-[11px] text-[var(--text-muted)] sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
              Planned
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {snapshot.plannedVsCompleted.coverageStatus === "no_data" ? (
            <EmptyState
              title="No scheduled tasks or activity logs yet"
              description="Schedule time blocks in the Planner or log an activity in your Journal to see real trends here."
            />
          ) : (
            <div className="space-y-2.5">
              {snapshot.trendSeries.slice(-10).map((point) => {
                const plannedPct = Math.round(
                  (point.plannedCount / maxTrendPlanned) * 100,
                );
                const completedPct = Math.round(
                  (point.completedCount / maxTrendPlanned) * 100,
                );
                return (
                  <div
                    key={point.dateKey}
                    className="grid grid-cols-12 items-center gap-3 text-xs"
                  >
                    <span className="col-span-3 font-mono text-[var(--text-muted)] sm:col-span-2">
                      {formatFriendlyDate(point.dateKey)}
                    </span>
                    <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)] sm:col-span-7">
                      <div
                        className="relative h-full rounded-full bg-[var(--border-strong)]"
                        style={{ width: `${plannedPct}%` }}
                      >
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{
                            width:
                              plannedPct > 0
                                ? `${Math.round((completedPct / plannedPct) * 100)}%`
                                : "0%",
                          }}
                        />
                      </div>
                    </div>
                    <span className="col-span-3 whitespace-nowrap text-right font-mono text-[var(--text-secondary)]">
                      {point.completedCount}/{point.plannedCount} ·{" "}
                      {point.loggedMinutes}m
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Goal Milestone Progress & Habit Consistency */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Goal Progress</CardTitle>
              <CardDescription>
                Calculated from persisted milestones or user-entered measurements.
              </CardDescription>
            </div>
            <Link
              href="/goals"
              className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Goals
            </Link>
          </CardHeader>
          <CardContent>
            {snapshot.goalProgress.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No active, paused, or completed goals yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {snapshot.goalProgress.map((g) => (
                  <li key={g.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/goals/${g.id}`}
                        className="truncate text-sm font-medium text-[var(--text-primary)] hover:underline"
                      >
                        {g.title}
                      </Link>
                      <Badge tone="neutral" className="shrink-0">
                        {g.status}
                      </Badge>
                    </div>
                    {g.progress.percent !== null ? (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${g.progress.percent}%` }}
                        />
                      </div>
                    ) : null}
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {g.progress.percent !== null
                        ? `${g.progress.percent}% · `
                        : ""}
                      {g.progress.summary}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Habit Consistency</CardTitle>
              <CardDescription>
                Rest days and N/A occurrences are excluded from denominators.
              </CardDescription>
            </div>
            <Link
              href="/habits"
              className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              All Habits
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {displayedHabits.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No habits configured yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {displayedHabits.map((h) => (
                  <li key={h.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {h.title}
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-mono text-xs text-[var(--accent-primary)]">
                        {h.adherence.adherencePercent !== null
                          ? `${h.adherence.adherencePercent}%`
                          : "No data"}
                      </span>
                    </div>
                    {h.adherence.adherencePercent !== null ? (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${h.adherence.adherencePercent}%` }}
                        />
                      </div>
                    ) : null}
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {h.adherence.denominatorLabel}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {hiddenHabitsCount > 0 ? (
              <p className="border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                Showing top {displayedHabits.length} of {sortedHabits.length}{" "}
                habits.{" "}
                <Link
                  href="/habits"
                  className="font-medium text-[var(--accent-primary)] hover:underline"
                >
                  View all in Habits
                </Link>
                .
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
