"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";
import type { GoalRecord } from "@/features/goals/types";
import type { OccurrenceStatus } from "@/features/habits/adherence";
import type { HabitWithAdherence } from "@/features/habits/service";
import type { PlannerTaskItem } from "@/features/planning/service";

export interface WeeklyGoalCardEntry {
  goal: GoalRecord;
  habits: readonly HabitWithAdherence[];
}

export interface GoalsWeekTabProps {
  weeklyGoalCards: readonly WeeklyGoalCardEntry[];
  scheduledBlocks: readonly PlannerTaskItem[];
  monthlyHabits: readonly HabitWithAdherence[];
  isMutating: boolean;
  onHabitCheckIn: (habitId: string, status: OccurrenceStatus) => void;
}

export function GoalsWeekTab({
  weeklyGoalCards,
  scheduledBlocks,
  monthlyHabits,
  isMutating,
  onHabitCheckIn,
}: GoalsWeekTabProps) {
  return (
    <div className="space-y-5">
      {weeklyGoalCards.length === 0 ? (
        <EmptyState
          title="No weekly goal targets configured"
          description="Link measurable daily or weekly habits to your active goals to see your weekly scorecard."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {weeklyGoalCards.map(({ goal, habits }) => (
            <Card key={goal.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {goal.domainName}
                  </span>
                  <Link
                    href={`/goals/${goal.id}`}
                    className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Details
                  </Link>
                </div>
                <CardTitle className="text-base">{goal.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {habits.map((h) => {
                  const completedThisWeek = Object.values(
                    h.weekStatuses,
                  ).filter((s) => s === "completed").length;
                  const weeklyTarget =
                    h.cadenceType === "daily"
                      ? 7
                      : Math.max(1, h.targetPerPeriod);
                  const pct = Math.min(
                    100,
                    Math.round((completedThisWeek / weeklyTarget) * 100),
                  );
                  const doneToday = h.todayStatus === "completed";

                  return (
                    <div key={h.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {h.title}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-xs text-[var(--accent-primary)]">
                            {completedThisWeek} / {weeklyTarget}
                          </span>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              onHabitCheckIn(
                                h.id,
                                doneToday ? "skipped" : "completed",
                              )
                            }
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              doneToday
                                ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                            }`}
                          >
                            {doneToday ? "Done today" : "+1 Today"}
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>This Week&apos;s Scheduled Blocks</CardTitle>
              <CardDescription>
                Workouts &amp; planned sessions across the week
              </CardDescription>
            </div>
            <Link
              href="/planner"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Planner
            </Link>
          </CardHeader>
          <CardContent>
            {scheduledBlocks.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No blocks scheduled this week yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {scheduledBlocks.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {b.localDateKey} · {b.localTimeRange}
                      </p>
                      <p className="truncate font-medium text-[var(--text-primary)]">
                        {b.title}
                      </p>
                    </div>
                    <Badge
                      tone={b.status === "completed" ? "success" : "neutral"}
                    >
                      {b.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Monthly Check-ins</CardTitle>
            <CardDescription>
              30-day review &amp; baseline targets
            </CardDescription>
          </CardHeader>
          <CardContent>
            {monthlyHabits.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No monthly check-ins configured.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {monthlyHabits.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {h.title}
                    </span>
                    <Badge tone="neutral">Monthly</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
