"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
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

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const WEEKDAY_SHORT: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

export interface GoalsPlanTabProps {
  todayDateKey?: string;
  todayWeekday: number;
  weekDateKeys: readonly string[];
  dueTodayHabits: readonly HabitWithAdherence[];
  scheduledWeekHabits: readonly HabitWithAdherence[];
  unscheduledWeeklyHabits: readonly HabitWithAdherence[];
  monthlyHabits: readonly HabitWithAdherence[];
  todayBlocks: readonly PlannerTaskItem[];
  weekBlocks: readonly PlannerTaskItem[];
  reminders: readonly InAppNotification[];
  goalTitleMap: ReadonlyMap<string, string>;
  isPreStartPreview: boolean;
  isMutating: boolean;
  checkInError: string | null;
  onHabitCheckIn: (habitId: string, status: OccurrenceStatus) => void;
  onUpdateHabitWeekdays: (habitId: string, weekdays: number[]) => void;
  onUpdateHabitDetails: (
    habitId: string,
    title: string,
    description: string,
  ) => void;
  onActivateEarly: () => void;
  onToggleBlock: (block: PlannerTaskItem) => void;
}

function formatFriendlyDate(dateKey?: string): string | null {
  if (!dateKey) return null;
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function getWeekdayFromDateKey(dateKey: string): number {
  return new Date(`${dateKey}T12:00:00Z`).getUTCDay();
}

function formatDayNumber(dateKey: string): string {
  return dateKey.slice(8, 10);
}

export function GoalsPlanTab({
  todayDateKey,
  todayWeekday,
  weekDateKeys,
  dueTodayHabits,
  scheduledWeekHabits,
  unscheduledWeeklyHabits,
  monthlyHabits,
  todayBlocks,
  weekBlocks,
  reminders,
  goalTitleMap,
  isPreStartPreview,
  isMutating,
  checkInError,
  onHabitCheckIn,
  onUpdateHabitWeekdays,
  onUpdateHabitDetails,
  onActivateEarly,
  onToggleBlock,
}: GoalsPlanTabProps) {
  const [showCompletedToday, setShowCompletedToday] = useState(false);
  const [showWeeklySchedule, setShowWeeklySchedule] = useState(false);
  const [showDayEditor, setShowDayEditor] = useState(false);
  const [dayEditorHint, setDayEditorHint] = useState<string | null>(null);

  // Inline editor state for Today's Plan rows
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");

  const friendlyDate = formatFriendlyDate(todayDateKey);
  const completedCount = dueTodayHabits.filter(
    (h) => h.todayStatus === "completed",
  ).length;
  const resolvedCount = dueTodayHabits.filter(
    (h) => h.todayStatus === "completed" || h.todayStatus === "skipped",
  ).length;
  const allDoneForToday =
    dueTodayHabits.length > 0 && resolvedCount === dueTodayHabits.length;

  const displayWeekDates = weekDateKeys.length === 7 ? weekDateKeys : [];

  const openInlineEditor = (habit: HabitWithAdherence) => {
    if (editingHabitId === habit.id) {
      setEditingHabitId(null);
      return;
    }
    setEditingHabitId(habit.id);
    setDraftTitle(habit.title);
    setDraftDescription(habit.description);
  };

  const handleSaveInlineEdit = (habitId: string) => {
    if (!draftTitle.trim()) return;
    onUpdateHabitDetails(habitId, draftTitle.trim(), draftDescription.trim());
    setEditingHabitId(null);
  };

  const handleToggleDay = (habit: HabitWithAdherence, weekday: number) => {
    setDayEditorHint(null);
    const current =
      habit.cadenceType === "selected_days"
        ? (habit.cadenceConfig.weekdays ?? [])
        : [];
    const exists = current.includes(weekday);
    const next = exists
      ? current.filter((d) => d !== weekday)
      : [...current, weekday].sort((a, b) => a - b);
    if (next.length === 0) {
      setDayEditorHint(
        "Keep at least 1 day selected—add another day first, then remove this one.",
      );
      return;
    }
    onUpdateHabitWeekdays(habit.id, next);
  };

  // Identify goal IDs managed by scheduledWeekHabits so weekly board stays in sync with Adjust weekly days
  const scheduledHabitGoalIds = new Set(
    scheduledWeekHabits
      .map((h) => h.goalId)
      .filter((id): id is string => Boolean(id)),
  );

  // Keep daily/recovery/planning blocks even when their goal also has a weekly habit
  const isStandaloneBlock = (block: PlannerTaskItem) => {
    const t = block.title.toLowerCase();
    if (
      t.includes("quran memorisation") ||
      t.includes("daily reading") ||
      t.includes("active recovery") ||
      t.includes("weekly planning")
    ) {
      return true;
    }
    return !(block.goalId && scheduledHabitGoalIds.has(block.goalId));
  };

  return (
    <div className="space-y-5">
      {/* ================================================================= */}
      {/* TOP: CALM, EDITABLE TODAY'S PLAN + BLOCKS + REMINDERS             */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle>
                  {isPreStartPreview
                    ? "Today's Plan (Preview · Starts 2027-01-01)"
                    : "Today's Plan"}
                </CardTitle>
                <CardDescription>
                  {friendlyDate ? `${friendlyDate} · ` : ""}
                  {dueTodayHabits.length > 0
                    ? `${completedCount} of ${dueTodayHabits.length} completed today`
                    : "No goal habits assigned to today"}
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
                {dueTodayHabits.length > 0 ? (
                  <Badge tone={allDoneForToday ? "success" : "accent"}>
                    {resolvedCount}/{dueTodayHabits.length} done
                  </Badge>
                ) : null}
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

              {dueTodayHabits.length === 0 ? (
                <EmptyState
                  title="Nothing assigned to today"
                  description="Your rest day is clear. Expand the Weekly Schedule below if you'd like to move a session to today."
                />
              ) : allDoneForToday && !showCompletedToday ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success-fg)]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[var(--status-success-fg)]">
                          All set for {friendlyDate ?? "today"}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {completedCount} completed
                          {resolvedCount - completedCount > 0
                            ? `, ${resolvedCount - completedCount} rested`
                            : ""}
                          . Check the optional weekly schedule below whenever you want to plan ahead.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCompletedToday(true)}
                      className="shrink-0 whitespace-nowrap"
                    >
                      Edit check-ins
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {allDoneForToday && showCompletedToday ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowCompletedToday(false)}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        Collapse completed
                      </button>
                    </div>
                  ) : null}

                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {dueTodayHabits.map((habit) => {
                      const parentGoal = habit.goalId
                        ? (goalTitleMap.get(habit.goalId) ?? null)
                        : null;
                      const isDone = habit.todayStatus === "completed";
                      const isEditing = editingHabitId === habit.id;
                      const activeDays =
                        habit.cadenceType === "selected_days"
                          ? (habit.cadenceConfig.weekdays ?? [])
                          : [];

                      return (
                        <li key={habit.id} className="py-3 first:pt-1 last:pb-1">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex min-w-0 items-center gap-2">
                                {parentGoal && habit.goalId ? (
                                  <Link
                                    href={`/goals/${habit.goalId}`}
                                    title={parentGoal}
                                    className="min-w-0 truncate font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)] hover:underline"
                                  >
                                    {parentGoal}
                                  </Link>
                                ) : parentGoal ? (
                                  <span
                                    title={parentGoal}
                                    className="min-w-0 truncate font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)]"
                                  >
                                    {parentGoal}
                                  </span>
                                ) : null}
                                <Badge tone="neutral" className="shrink-0">
                                  {habit.cadenceType === "daily"
                                    ? "daily"
                                    : (WEEKDAY_SHORT[todayWeekday] ??
                                      "scheduled")}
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
                              ).map(([st, label]) => {
                                const active = habit.todayStatus === st;
                                const isPrimary = st === "completed";
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={isMutating}
                                    onClick={() => onHabitCheckIn(habit.id, st)}
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                      active
                                        ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                        : isPrimary
                                          ? "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-secondary)]"
                                    }`}
                                  >
                                    {active && isPrimary ? (
                                      <Check
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                    ) : null}
                                    {label}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                aria-label={`Edit ${habit.title}`}
                                aria-expanded={isEditing}
                                onClick={() => openInlineEditor(habit)}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                                  isEditing
                                    ? "border-[var(--accent-primary)] bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                                    : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                                }`}
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>

                          {/* Inline Editor: Edit title/focus topic & assigned days right in place */}
                          {isEditing ? (
                            <div className="mt-3 space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                              <div className="space-y-1">
                                <label
                                  htmlFor={`edit-title-${habit.id}`}
                                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                                >
                                  Title / This week&apos;s focus
                                </label>
                                <input
                                  id={`edit-title-${habit.id}`}
                                  value={draftTitle}
                                  onChange={(e) =>
                                    setDraftTitle(e.target.value)
                                  }
                                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`edit-desc-${habit.id}`}
                                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                                >
                                  Session note (optional)
                                </label>
                                <input
                                  id={`edit-desc-${habit.id}`}
                                  value={draftDescription}
                                  onChange={(e) =>
                                    setDraftDescription(e.target.value)
                                  }
                                  placeholder="e.g. Topic: Philosophy — Stoicism intro"
                                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                                />
                              </div>

                              {habit.cadenceType === "selected_days" ? (
                                <div className="space-y-1">
                                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                                    Scheduled days
                                  </p>
                                  <div className="flex flex-wrap gap-1">
                                    {WEEKDAY_ORDER.map((day) => {
                                      const selected = activeDays.includes(day);
                                      return (
                                        <button
                                          key={day}
                                          type="button"
                                          disabled={isMutating}
                                          aria-pressed={selected}
                                          onClick={() =>
                                            handleToggleDay(habit, day)
                                          }
                                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                                            selected
                                              ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                                          }`}
                                        >
                                          {WEEKDAY_SHORT[day]}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : null}

                              <div className="flex items-center gap-2 pt-1">
                                <Button
                                  size="sm"
                                  disabled={isMutating || !draftTitle.trim()}
                                  onClick={() => handleSaveInlineEdit(habit.id)}
                                >
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingHabitId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Today's Planner time blocks, reminders, routines */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Scheduled Blocks Today</CardTitle>
                <CardDescription>
                  Time-blocked sessions from Planner
                </CardDescription>
              </div>
              <Link
                href="/planner"
                className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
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
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
              <div className="flex items-center gap-2">
                <Bell
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <CardTitle className="text-sm">Daily Reminders</CardTitle>
              </div>
              <Link
                href="/settings"
                className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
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
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
              <div className="min-w-0">
                <CardTitle className="text-sm">
                  Character &amp; Self-Care Routines
                </CardTitle>
                <CardDescription>
                  Daily hygiene, posture, patience &amp; reflection habits
                </CardDescription>
              </div>
              <Link
                href="/habits"
                className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Open Habits
              </Link>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* ================================================================= */}
      {/* OPTIONAL COLLAPSIBLE WEEKLY SCHEDULE & SUMMARY (collapsed default) */}
      {/* ================================================================= */}
      <Card>
        <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CalendarDays
              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Weekly Schedule &amp; Summary
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Optional Mon–Sun overview · {weekBlocks.length} scheduled blocks
                {monthlyHabits.length > 0
                  ? ` · ${monthlyHabits.length} monthly check-ins`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showWeeklySchedule}
              onClick={() => setShowWeeklySchedule((prev) => !prev)}
            >
              {showWeeklySchedule ? (
                <>
                  Hide schedule
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Show weekly schedule
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </div>

        {showWeeklySchedule ? (
          <CardContent className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            {/* De-duplicated 7-day board driven directly by your live weekly habit days + standalone blocks */}
            {displayWeekDates.length === 7 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                {displayWeekDates.map((dateKey) => {
                  const weekday = getWeekdayFromDateKey(dateKey);
                  const isToday = dateKey === todayDateKey;
                  const dayBlocks = weekBlocks.filter(
                    (b) => b.localDateKey === dateKey,
                  );
                  const standaloneBlocks = dayBlocks.filter(isStandaloneBlock);
                  const dayHabits = scheduledWeekHabits.filter(
                    (h) =>
                      h.cadenceType === "selected_days" &&
                      (h.cadenceConfig.weekdays ?? []).includes(weekday),
                  );

                  // Lookup optional start time from any matching goal block on this day
                  const timeByGoal = new Map<string, string>();
                  for (const b of dayBlocks) {
                    if (b.goalId && b.localTimeRange && !isStandaloneBlock(b)) {
                      const start = b.localTimeRange.split("–")[0]?.trim();
                      if (start && !timeByGoal.has(b.goalId)) {
                        timeByGoal.set(b.goalId, start);
                      }
                    }
                  }

                  return (
                    <div
                      key={dateKey}
                      className={`rounded-[var(--radius-md)] border p-2.5 ${
                        isToday
                          ? "border-[var(--accent-primary)] bg-[var(--accent-tint)]/35"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span
                          className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                            isToday
                              ? "text-[var(--accent-primary)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {WEEKDAY_SHORT[weekday]}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {formatDayNumber(dateKey)}
                        </span>
                      </div>

                      {standaloneBlocks.length === 0 &&
                      dayHabits.length === 0 ? (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Rest / open
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {standaloneBlocks.map((b) => (
                            <li
                              key={b.id}
                              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] leading-snug"
                            >
                              {b.localTimeRange ? (
                                <span className="block font-mono text-[10px] text-[var(--text-muted)]">
                                  {b.localTimeRange.split("–")[0]?.trim()}
                                </span>
                              ) : null}
                              <span className="line-clamp-2 font-medium text-[var(--text-primary)]">
                                {b.title}
                              </span>
                            </li>
                          ))}
                          {dayHabits.map((h) => {
                            const startTime = h.goalId
                              ? timeByGoal.get(h.goalId)
                              : undefined;
                            return (
                              <li
                                key={h.id}
                                className="rounded-[var(--radius-sm)] bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] leading-snug ring-1 ring-[var(--border-subtle)]"
                              >
                                {startTime ? (
                                  <span className="block font-mono text-[10px] text-[var(--text-muted)]">
                                    {startTime}
                                  </span>
                                ) : null}
                                <span className="line-clamp-2 font-medium text-[var(--text-secondary)]">
                                  {h.title}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Collapsible day-assignment controls & links */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {scheduledWeekHabits.length > 0 ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-expanded={showDayEditor}
                    onClick={() => setShowDayEditor((prev) => !prev)}
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    {showDayEditor
                      ? "Hide weekly day settings"
                      : "Adjust weekly days"}
                  </Button>
                  {isMutating ? (
                    <span className="text-xs text-[var(--text-muted)]">
                      Saving…
                    </span>
                  ) : null}
                </div>
              ) : (
                <span />
              )}
              <Link
                href="/planner"
                className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Open Full Planner
              </Link>
            </div>

            {checkInError ? (
              <p
                role="alert"
                className="text-xs text-[var(--status-danger-fg)]"
              >
                {checkInError}
              </p>
            ) : null}
            {dayEditorHint ? (
              <p className="text-xs text-[var(--status-warning-fg)]">
                {dayEditorHint}
              </p>
            ) : null}

            {showDayEditor && scheduledWeekHabits.length > 0 ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {scheduledWeekHabits.map((h) => {
                    const activeDays = h.cadenceConfig.weekdays ?? [];
                    return (
                      <li
                        key={h.id}
                        className="flex flex-col gap-2 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="min-w-0 truncate text-xs font-medium text-[var(--text-secondary)]">
                          {h.title}
                        </span>
                        <div className="flex shrink-0 flex-wrap gap-1">
                          {WEEKDAY_ORDER.map((day) => {
                            const selected = activeDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                disabled={isMutating}
                                aria-pressed={selected}
                                onClick={() => handleToggleDay(h, day)}
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                                  selected
                                    ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                                }`}
                              >
                                {WEEKDAY_SHORT[day]}
                              </button>
                            );
                          })}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {/* Fallback prompt only if floating times_per_week habits remain */}
            {unscheduledWeeklyHabits.length > 0 ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5">
                <p className="text-xs font-semibold text-[var(--status-warning-fg)]">
                  Unassigned Weekly Targets ({unscheduledWeeklyHabits.length})
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Pick a day below to assign each floating weekly target:
                </p>
                <ul className="mt-2 divide-y divide-[var(--status-warning-border)]/60">
                  {unscheduledWeeklyHabits.map((h) => (
                    <li
                      key={h.id}
                      className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="min-w-0 truncate text-xs font-medium text-[var(--text-primary)]">
                        {h.title}
                      </span>
                      <div className="flex shrink-0 flex-wrap gap-1">
                        {WEEKDAY_ORDER.map((day) => (
                          <button
                            key={day}
                            type="button"
                            disabled={isMutating}
                            onClick={() => onUpdateHabitWeekdays(h.id, [day])}
                            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                          >
                            {WEEKDAY_SHORT[day]}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {monthlyHabits.length > 0 ? (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Monthly Check-ins ({monthlyHabits.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {monthlyHabits.map((h) => (
                    <Badge key={h.id} tone="neutral">
                      {h.title}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}
