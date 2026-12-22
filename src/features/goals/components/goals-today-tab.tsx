"use client";

import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";
import type { OccurrenceStatus } from "@/features/habits/adherence";
import type { HabitWithAdherence } from "@/features/habits/service";
import type { InAppNotification } from "@/features/notifications/service";
import type { PlannerTaskItem } from "@/features/planning/service";

export interface GoalsTodayTabProps {
  todayDateKey?: string;
  todayHabits: readonly HabitWithAdherence[];
  todayBlocks: readonly PlannerTaskItem[];
  reminders: readonly InAppNotification[];
  goalTitleMap: ReadonlyMap<string, string>;
  isPreStartPreview: boolean;
  isMutating: boolean;
  checkInError: string | null;
  onHabitCheckIn: (habitId: string, status: OccurrenceStatus) => void;
  onActivateEarly: () => void;
  onToggleBlock: (block: PlannerTaskItem) => void;
}

export function GoalsTodayTab({
  todayDateKey,
  todayHabits,
  todayBlocks,
  reminders,
  goalTitleMap,
  isPreStartPreview,
  isMutating,
  checkInError,
  onHabitCheckIn,
  onActivateEarly,
  onToggleBlock,
}: GoalsTodayTabProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 7 cols: Today's Goal Actions */}
      <div className="space-y-5 lg:col-span-7">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>
                {isPreStartPreview
                  ? "Today's Goal Actions (Preview · Starts 2027-01-01)"
                  : "Today's Goal Actions"}
              </CardTitle>
              <CardDescription>
                Concrete daily &amp; weekly goal sessions you can log today
                {todayDateKey ? ` (${todayDateKey})` : ""}.
              </CardDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isPreStartPreview ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isMutating}
                  onClick={onActivateEarly}
                >
                  Start today
                </Button>
              ) : null}
              <Link
                href="/habits"
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                All Habits
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {checkInError ? (
              <p
                role="alert"
                className="text-xs text-[var(--status-danger-fg)]"
              >
                {checkInError}
              </p>
            ) : null}
            {todayHabits.length === 0 ? (
              <EmptyState
                title="No measurable goal actions scheduled today"
                description="Create a habit with a unit (minutes, pages, sessions) or schedule a block in Planner."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {todayHabits.map((habit) => {
                  const parentGoal = habit.goalId
                    ? goalTitleMap.get(habit.goalId)
                    : null;
                  const isDone = habit.todayStatus === "completed";
                  return (
                    <li
                      key={habit.id}
                      className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {parentGoal ? (
                            <span className="truncate font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)]">
                              {parentGoal}
                            </span>
                          ) : null}
                          <Badge tone="neutral">
                            {habit.cadenceType === "times_per_week"
                              ? `${habit.targetPerPeriod}x/wk`
                              : "daily"}
                          </Badge>
                        </div>
                        <p
                          className={`mt-0.5 text-sm font-medium ${
                            isDone
                              ? "text-[var(--text-muted)] line-through"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {habit.title}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {(
                          [
                            ["completed", "Done"],
                            ["partial", "Partial"],
                            ["skipped", "Rest"],
                          ] as const
                        ).map(([st, label]) => (
                          <button
                            key={st}
                            type="button"
                            disabled={isMutating}
                            onClick={() => onHabitCheckIn(habit.id, st)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              habit.todayStatus === st
                                ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right 5 cols: Scheduled Blocks, Daily Reminders & Habits link */}
      <div className="space-y-5 lg:col-span-5">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Scheduled for Today</CardTitle>
              <CardDescription>
                Time-blocked sessions from Planner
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
            {todayBlocks.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No time blocks scheduled for today.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {todayBlocks.map((block) => {
                  const isDone = block.status === "completed";
                  return (
                    <li
                      key={block.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <button
                          type="button"
                          aria-label={`Toggle ${block.title}`}
                          disabled={isMutating}
                          onClick={() => onToggleBlock(block)}
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                            isDone
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                          }`}
                        >
                          {isDone ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : null}
                        </button>
                        <span
                          className={`truncate text-sm ${
                            isDone
                              ? "text-[var(--text-muted)] line-through"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {block.title}
                        </span>
                      </div>
                      {block.localTimeRange ? (
                        <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
                          {block.localTimeRange}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <Bell
                className="h-4 w-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <CardTitle className="text-sm">Daily Reminders</CardTitle>
            </div>
            <Link
              href="/settings"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Configure
            </Link>
          </CardHeader>
          <CardContent>
            {reminders.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No active reminders yet. Schedule a block in Planner or ask the Assistant Panel to set a reminder.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {reminders.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <p className="font-medium text-[var(--text-primary)]">
                      {r.title}
                    </p>
                    {r.body ? (
                      <p className="text-[var(--text-muted)]">{r.body}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm">
                Character &amp; Self-Care Routines
              </CardTitle>
              <CardDescription>
                Daily hygiene, posture, patience &amp; reflection habits
              </CardDescription>
            </div>
            <Link
              href="/habits"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Habits
            </Link>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
