"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Pencil, Plus } from "lucide-react";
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
import {
  createHabitAction,
  logHabitOccurrenceAction,
  updateHabitDetailsAction,
  updateHabitWeekdaysAction,
  type HabitActionResult,
} from "@/features/habits/actions";
import type { OccurrenceStatus } from "@/features/habits/adherence";
import { CADENCE_TYPES } from "@/features/habits/schemas";
import type {
  HabitWithAdherence,
  HabitsWorkspaceData,
} from "@/features/habits/service";
import { MomentumRingSvg } from "@/features/overview/components/overview-charts";

const initialState: HabitActionResult = { ok: true };

const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

const WEEKDAY_SHORT: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[var(--bg-subtle)]",
  1: "bg-[#dcdafc]",
  2: "bg-[#b4aff8]",
  3: "bg-[#7f77f0]",
  4: "bg-[var(--accent-primary)]",
};

type HabitFilter = "due_today" | "routines" | "goal_targets" | "all";

function formatCadenceLabel(habit: HabitWithAdherence): string {
  switch (habit.cadenceType) {
    case "daily":
      return "Daily";
    case "selected_days": {
      const days = [...(habit.cadenceConfig.weekdays ?? [])].sort(
        (a, b) => a - b,
      );
      if (days.length === 0) return "No days set";
      if (days.length === 7) return "Every day";
      return days.map((d) => WEEKDAY_SHORT[d] ?? String(d)).join(", ");
    }
    case "times_per_week":
      return `${habit.targetPerPeriod}× / week`;
    case "custom": {
      const interval = habit.cadenceConfig.intervalDays ?? 1;
      return interval === 30 ? "Monthly" : `Every ${interval} days`;
    }
  }
}

function formatFriendlyDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function HabitsWorkspace({ data }: { data: HabitsWorkspaceData }) {
  const [filter, setFilter] = useState<HabitFilter>("due_today");
  const [showCreate, setShowCreate] = useState(false);
  const [cadenceType, setCadenceType] = useState<string>("daily");
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const [createState, createFormAction, createPending] = useActionState(
    async (prev: HabitActionResult, formData: FormData) => {
      const res = await createHabitAction(prev, formData);
      if (res.ok) {
        setShowCreate(false);
        setCadenceType("daily");
      }
      return res;
    },
    initialState,
  );

  const handleStatusUpdate = (
    habitId: string,
    dateKey: string,
    status: OccurrenceStatus,
  ) => {
    setActionError(null);
    startTransition(async () => {
      const res = await logHabitOccurrenceAction(habitId, dateKey, status);
      if (!res.ok && res.error) {
        setActionError(res.error);
      }
    });
  };

  const openEditor = (habit: HabitWithAdherence) => {
    if (editingHabitId === habit.id) {
      setEditingHabitId(null);
      return;
    }
    setEditingHabitId(habit.id);
    setDraftTitle(habit.title);
    setDraftDescription(habit.description);
  };

  const handleSaveDetails = (habitId: string) => {
    if (!draftTitle.trim()) return;
    setActionError(null);
    startTransition(async () => {
      const res = await updateHabitDetailsAction(
        habitId,
        draftTitle.trim(),
        draftDescription.trim(),
      );
      if (res.ok) {
        setEditingHabitId(null);
      } else if (res.error) {
        setActionError(res.error);
      }
    });
  };

  const handleToggleDay = (habit: HabitWithAdherence, weekday: number) => {
    const current =
      habit.cadenceType === "selected_days"
        ? (habit.cadenceConfig.weekdays ?? [])
        : [];
    const exists = current.includes(weekday);
    const next = exists
      ? current.filter((d) => d !== weekday)
      : [...current, weekday].sort((a, b) => a - b);
    if (next.length === 0) {
      setActionError(
        "Keep at least 1 day selected—add another day first, then remove this one.",
      );
      return;
    }
    setActionError(null);
    startTransition(async () => {
      const res = await updateHabitWeekdaysAction(habit.id, next);
      if (!res.ok && res.error) {
        setActionError(res.error);
      }
    });
  };

  const dueTodayList = data.habits.filter((h) => h.scheduledToday);
  const routinesList = data.habits.filter((h) => !h.unit);
  const goalTargetsList = data.habits.filter((h) => Boolean(h.unit));

  const visibleHabits =
    filter === "due_today"
      ? dueTodayList
      : filter === "routines"
        ? routinesList
        : filter === "goal_targets"
          ? goalTargetsList
          : data.habits;

  const todayRingPct =
    data.kpis.scheduledTodayCount > 0
      ? Math.round(
          (data.kpis.doneTodayCount / data.kpis.scheduledTodayCount) * 100,
        )
      : null;

  const friendlyToday = formatFriendlyDate(data.todayDateKey);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {data.habits.length} HABITS · {data.kpis.doneTodayCount} DONE TODAY
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
            Habits
          </h1>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={() => setShowCreate((prev) => !prev)}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New habit
        </Button>
      </div>

      {actionError ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {actionError}
        </p>
      ) : null}

      {/* Create Habit Form */}
      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Habit</CardTitle>
            <CardDescription>
              Rest days and unscheduled days are never counted as missed commitments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {createState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {createState.error}
              </p>
            ) : null}
            <form
              action={createFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="hab-title" className="block text-xs font-medium">
                  Habit Title
                </label>
                <input
                  id="hab-title"
                  name="title"
                  required
                  placeholder="e.g. Home strength workout"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="hab-cadence"
                  className="block text-xs font-medium"
                >
                  Cadence
                </label>
                <select
                  id="hab-cadence"
                  name="cadenceType"
                  value={cadenceType}
                  onChange={(e) => setCadenceType(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {CADENCE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === "selected_days"
                        ? "Selected days"
                        : type === "times_per_week"
                          ? "Times per week"
                          : type === "custom"
                            ? "Custom interval"
                            : "Daily"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="hab-goal" className="block text-xs font-medium">
                  Linked Goal (optional)
                </label>
                <select
                  id="hab-goal"
                  name="goalId"
                  defaultValue=""
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="">None</option>
                  {data.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>

              {cadenceType === "selected_days" ? (
                <div className="space-y-1.5 sm:col-span-2">
                  <span className="block text-xs font-medium">
                    Scheduled Weekdays
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {WEEKDAY_OPTIONS.map((day) => (
                      <label
                        key={day.value}
                        className="inline-flex items-center gap-1.5 text-xs"
                      >
                        <input
                          type="checkbox"
                          name="weekdays"
                          value={day.value}
                        />
                        {day.label}
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              {cadenceType === "times_per_week" ? (
                <div className="space-y-1">
                  <label
                    htmlFor="hab-target"
                    className="block text-xs font-medium"
                  >
                    Sessions per week
                  </label>
                  <input
                    id="hab-target"
                    name="targetPerPeriod"
                    type="number"
                    min={1}
                    max={14}
                    defaultValue={3}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              ) : null}

              {cadenceType === "custom" ? (
                <div className="space-y-1">
                  <label
                    htmlFor="hab-interval"
                    className="block text-xs font-medium"
                  >
                    Repeat every N days
                  </label>
                  <input
                    id="hab-interval"
                    name="intervalDays"
                    type="number"
                    min={1}
                    max={90}
                    defaultValue={2}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              ) : null}

              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" size="sm" disabled={createPending}>
                  {createPending ? "Saving…" : "Create Habit"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Top Row: 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <MomentumRingSvg percent={todayRingPct} />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Today
              </p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {data.kpis.doneTodayCount} / {data.kpis.scheduledTodayCount}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Scheduled for {friendlyToday}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Longest Active Streak
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {data.kpis.longestStreakDays} days
          </p>
          <div className="mt-2">
            <Badge tone="accent">
              {data.kpis.longestStreakHabitTitle ?? "No streak yet"}
            </Badge>
          </div>
        </Card>

        <Card className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            30-Day Consistency
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {data.kpis.consistency30dPercent !== null
              ? `${data.kpis.consistency30dPercent}%`
              : "—"}
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {data.kpis.consistency30dPercent !== null
              ? "Scheduled occurrences only"
              : "No 30d check-ins yet"}
          </p>
        </Card>
      </div>

      {data.habits.length === 0 ? (
        <EmptyState
          title="No habits configured yet"
          description="Create your first daily, selected-weekday, or weekly-target habit."
          action={
            <Button size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create first habit
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter habits"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                ["due_today", `Due Today (${dueTodayList.length})`],
                ["routines", `Routines (${routinesList.length})`],
                ["goal_targets", `Goal Targets (${goalTargetsList.length})`],
                ["all", `All (${data.habits.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                  filter === key
                    ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left 7 cols: Habits List */}
            <Card className="lg:col-span-7">
              <CardHeader className="pb-2">
                <div className="grid grid-cols-12 items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="col-span-7 sm:col-span-5">Habit</span>
                  <span className="col-span-3 hidden text-center sm:block">
                    Last 7 Days
                  </span>
                  <span className="col-span-3 text-right sm:col-span-2">
                    Streak
                  </span>
                  <span className="col-span-2 text-right">30 D</span>
                </div>
              </CardHeader>
              <CardContent>
                {visibleHabits.length === 0 ? (
                  <p className="py-4 text-sm text-[var(--text-muted)]">
                    No habits match this filter.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {visibleHabits.map((habit) => {
                      const isDone = habit.todayStatus === "completed";
                      const isEditing = editingHabitId === habit.id;
                      const activeDays =
                        habit.cadenceType === "selected_days"
                          ? (habit.cadenceConfig.weekdays ?? [])
                          : [];

                      return (
                        <li
                          key={habit.id}
                          className="space-y-2 py-3.5 first:pt-1 last:pb-1"
                        >
                          <div className="grid grid-cols-12 items-center gap-2">
                            <div className="col-span-7 flex min-w-0 items-center gap-3 sm:col-span-5">
                              <button
                                type="button"
                                aria-label={`Mark ${habit.title} completed`}
                                disabled={isPending}
                                onClick={() =>
                                  handleStatusUpdate(
                                    habit.id,
                                    data.todayDateKey,
                                    isDone ? "skipped" : "completed",
                                  )
                                }
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                  isDone
                                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                    : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                                }`}
                              >
                                {isDone ? (
                                  <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </button>
                              <div className="min-w-0">
                                <p
                                  className={`truncate text-sm font-medium ${
                                    isDone
                                      ? "text-[var(--text-muted)] line-through"
                                      : "text-[var(--text-primary)]"
                                  }`}
                                >
                                  {habit.title}
                                </p>
                                <p className="truncate text-[11px] text-[var(--text-muted)]">
                                  {formatCadenceLabel(habit)}
                                </p>
                              </div>
                            </div>

                            {/* Last 7 Days Dots */}
                            <div
                              className="col-span-3 hidden items-center justify-center gap-1 sm:flex"
                              aria-label="Last 7 days"
                            >
                              {data.weekDateKeys.map((dayKey) => {
                                const st = habit.weekStatuses[dayKey];
                                return (
                                  <span
                                    key={dayKey}
                                    title={`${dayKey}: ${st ?? "not logged"}`}
                                    className={`h-2 w-2 rounded-full ${
                                      st === "completed"
                                        ? "bg-[var(--accent-primary)]"
                                        : st === "partial"
                                          ? "bg-[#9d96f5]"
                                          : "bg-[var(--border-subtle)]"
                                    }`}
                                  />
                                );
                              })}
                            </div>

                            {/* Streak */}
                            <span className="col-span-3 whitespace-nowrap text-right font-mono text-xs text-[var(--accent-primary)] sm:col-span-2">
                              {habit.streakDays}d
                            </span>

                            {/* 30-day % */}
                            <span className="col-span-2 whitespace-nowrap text-right font-mono text-xs text-[var(--text-secondary)]">
                              {habit.adherence30d.adherencePercent !== null
                                ? `${habit.adherence30d.adherencePercent}%`
                                : "—"}
                            </span>
                          </div>

                          {/* Non-shaming status pills + inline edit */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pl-8">
                            <div className="flex flex-wrap gap-1.5">
                              {(
                                [
                                  ["completed", "Done"],
                                  ["partial", "Partial"],
                                  ["skipped", "Rest"],
                                  ["not_applicable", "N/A"],
                                ] as const
                              ).map(([statusKey, label]) => (
                                <button
                                  key={statusKey}
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleStatusUpdate(
                                      habit.id,
                                      data.todayDateKey,
                                      statusKey,
                                    )
                                  }
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                                    habit.todayStatus === statusKey
                                      ? "border-transparent bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              aria-label={`Edit ${habit.title}`}
                              aria-expanded={isEditing}
                              onClick={() => openEditor(habit)}
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                                isEditing
                                  ? "border-[var(--accent-primary)] bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                                  : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <Pencil
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          {isEditing ? (
                            <div className="ml-8 space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                              <div className="space-y-1">
                                <label
                                  htmlFor={`hab-edit-title-${habit.id}`}
                                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                                >
                                  Title
                                </label>
                                <input
                                  id={`hab-edit-title-${habit.id}`}
                                  value={draftTitle}
                                  onChange={(e) =>
                                    setDraftTitle(e.target.value)
                                  }
                                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`hab-edit-desc-${habit.id}`}
                                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                                >
                                  Note (optional)
                                </label>
                                <input
                                  id={`hab-edit-desc-${habit.id}`}
                                  value={draftDescription}
                                  onChange={(e) =>
                                    setDraftDescription(e.target.value)
                                  }
                                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                                />
                              </div>

                              {habit.cadenceType === "selected_days" ? (
                                <div className="space-y-1">
                                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                                    Scheduled days
                                  </p>
                                  <div className="flex flex-wrap gap-1">
                                    {WEEKDAY_OPTIONS.map((day) => {
                                      const selected = activeDays.includes(
                                        day.value,
                                      );
                                      return (
                                        <button
                                          key={day.value}
                                          type="button"
                                          disabled={isPending}
                                          aria-pressed={selected}
                                          onClick={() =>
                                            handleToggleDay(habit, day.value)
                                          }
                                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                                            selected
                                              ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                                          }`}
                                        >
                                          {day.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : null}

                              <div className="flex items-center gap-2 pt-1">
                                <Button
                                  size="sm"
                                  disabled={isPending || !draftTitle.trim()}
                                  onClick={() => handleSaveDetails(habit.id)}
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
                )}
              </CardContent>
            </Card>

            {/* Right 5 cols: 12-Week Consistency Heatmap */}
            <Card className="self-start lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Consistency · 12 Weeks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="grid grid-flow-col grid-rows-7 gap-1.5"
                  role="img"
                  aria-label="12-week habit consistency heatmap"
                >
                  {data.heatmap12w.map((cell) => (
                    <div
                      key={cell.dateKey}
                      title={`${cell.dateKey}: ${cell.completedCount}/${cell.scheduledCount} completed`}
                      className={`aspect-square w-full rounded-[4px] ${HEATMAP_LEVEL_CLASSES[cell.level]}`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>Less</span>
                  {([0, 1, 2, 3, 4] as const).map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-2.5 w-2.5 rounded-full ${HEATMAP_LEVEL_CLASSES[lvl]}`}
                    />
                  ))}
                  <span>More</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
