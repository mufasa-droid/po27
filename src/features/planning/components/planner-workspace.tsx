"use client";

import { useActionState, useState, useTransition } from "react";
import { CalendarClock, Check, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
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
import { setTaskStatusAction } from "@/features/goals/actions";
import {
  createRecurringTaskAction,
  scheduleTaskBlockAction,
  type PlannerActionResult,
} from "@/features/planning/actions";
import { calculateDailyCapacity } from "@/features/planning/overlap";
import type {
  PlannerTaskItem,
  PlannerWorkspaceData,
} from "@/features/planning/service";

const initialState: PlannerActionResult = { ok: true };

const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

function formatShortDay(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
  }).format(parsed);
}

function formatDayHeading(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function parseTimeRange(range: string | null): {
  start: string;
  end: string;
} {
  if (!range) return { start: "09:00", end: "10:00" };
  const [rawStart, rawEnd] = range.split("–").map((s) => s.trim());
  return {
    start: rawStart && /^\d{2}:\d{2}$/.test(rawStart) ? rawStart : "09:00",
    end: rawEnd && /^\d{2}:\d{2}$/.test(rawEnd) ? rawEnd : "10:00",
  };
}

export function PlannerWorkspace({ data }: { data: PlannerWorkspaceData }) {
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [selectedDateKey, setSelectedDateKey] = useState(data.todayDateKey);
  const [schedulingTask, setSchedulingTask] = useState<PlannerTaskItem | null>(
    null,
  );
  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [recFrequency, setRecFrequency] = useState<string>("daily");
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [isMutating, startTransition] = useTransition();

  const [scheduleState, scheduleFormAction, schedulePending] = useActionState(
    async (prev: PlannerActionResult, formData: FormData) => {
      const result = await scheduleTaskBlockAction(prev, formData);
      if (result.ok) {
        setSchedulingTask(null);
      }
      return result;
    },
    initialState,
  );

  const [recurringState, recurringFormAction, recurringPending] =
    useActionState(async (prev: PlannerActionResult, formData: FormData) => {
      const result = await createRecurringTaskAction(prev, formData);
      if (result.ok) {
        setShowRecurringForm(false);
        setRecFrequency("daily");
      }
      return result;
    }, initialState);

  const visibleDates =
    viewMode === "day" ? [selectedDateKey] : data.weekDateKeys;

  const blocksByDate = new Map<string, typeof data.scheduledBlocks>();
  for (const dateKey of visibleDates) {
    blocksByDate.set(
      dateKey,
      data.scheduledBlocks.filter((b) => b.localDateKey === dateKey),
    );
  }

  // Capacity follows the selected day in Day view (or today in Week view)
  const capacityDateKey =
    viewMode === "day" ? selectedDateKey : data.todayDateKey;
  const capacityBlocks = data.scheduledBlocks
    .filter(
      (b) =>
        b.localDateKey === capacityDateKey &&
        b.status !== "cancelled" &&
        b.scheduledStartAt &&
        b.scheduledEndAt,
    )
    .map((b) => ({
      scheduledStartAt: b.scheduledStartAt!,
      scheduledEndAt: b.scheduledEndAt!,
    }));
  const displayCapacity = calculateDailyCapacity(
    capacityBlocks,
    data.planningDayStart,
    data.planningDayEnd,
  );

  const schedulingDefaults = schedulingTask
    ? parseTimeRange(schedulingTask.localTimeRange)
    : { start: "09:00", end: "10:00" };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Timezone: ${data.timeZone}`}
        title="Planner"
        description="Schedule realistic time blocks without double-booking, and manage recurring commitments."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Planner view mode"
              className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("day")}
                className={`rounded-[var(--radius-sm)] px-3 py-1 text-xs font-medium ${
                  viewMode === "day"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => setViewMode("week")}
                className={`rounded-[var(--radius-sm)] px-3 py-1 text-xs font-medium ${
                  viewMode === "week"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Week
              </button>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowRecurringForm((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Recurring Task
            </Button>
          </div>
        }
      />

      {toggleError ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {toggleError}
        </p>
      ) : null}

      {/* Daily Capacity Indicator */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>
              {capacityDateKey === data.todayDateKey
                ? "Today's Capacity"
                : `Capacity · ${formatShortDay(capacityDateKey)}`}
            </CardTitle>
            <CardDescription>
              Planning window {data.planningDayStart} – {data.planningDayEnd} (
              {data.timeZone})
            </CardDescription>
          </div>
          <span className="shrink-0 font-mono text-xs text-[var(--text-primary)]">
            {displayCapacity.plannedMinutes}m /{" "}
            {displayCapacity.availableMinutes}m (
            {displayCapacity.utilizationPercent}%)
          </span>
        </CardHeader>
        <CardContent>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${displayCapacity.utilizationPercent}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Collapsible Recurring Task Form */}
      {showRecurringForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Recurring Task</CardTitle>
            <CardDescription>
              Occurrences are generated idempotently in your local timezone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recurringState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {recurringState.error}
              </p>
            ) : null}
            <form
              action={recurringFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <input
                name="title"
                required
                placeholder="e.g. Quran revision session"
                aria-label="Recurring task title"
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-2"
              />
              <select
                name="frequency"
                aria-label="Recurrence frequency"
                value={recFrequency}
                onChange={(e) => setRecFrequency(e.target.value)}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekly">Weekly</option>
                <option value="selected_days">Selected days</option>
              </select>
              <select
                name="goalId"
                aria-label="Linked goal"
                defaultValue=""
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="">No linked goal</option>
                {data.goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>

              {recFrequency === "selected_days" ? (
                <div className="space-y-1.5 sm:col-span-4">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">
                    Repeat on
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

              <div className="space-y-1">
                <label
                  htmlFor="rec-start"
                  className="block text-xs text-[var(--text-muted)]"
                >
                  Start time
                </label>
                <input
                  id="rec-start"
                  name="startTime"
                  type="time"
                  defaultValue="06:30"
                  required
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rec-dur"
                  className="block text-xs text-[var(--text-muted)]"
                >
                  Duration (min)
                </label>
                <input
                  id="rec-dur"
                  name="durationMinutes"
                  type="number"
                  min={5}
                  max={480}
                  defaultValue={30}
                  required
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end gap-2 sm:col-span-2">
                <Button type="submit" size="md" disabled={recurringPending}>
                  {recurringPending ? "Saving…" : "Save Recurring Task"}
                </Button>
                <Button
                  type="button"
                  size="md"
                  variant="ghost"
                  onClick={() => setShowRecurringForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Friendly Day selector when in Day view */}
      {viewMode === "day" ? (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Select day"
        >
          {data.weekDateKeys.map((dateKey) => {
            const isToday = dateKey === data.todayDateKey;
            const isSelected = selectedDateKey === dateKey;
            return (
              <Button
                key={dateKey}
                size="sm"
                variant={isSelected ? "primary" : "outline"}
                onClick={() => setSelectedDateKey(dateKey)}
              >
                <span>{formatShortDay(dateKey)}</span>
                {isToday ? (
                  <span className="ml-1 opacity-80">(Today)</span>
                ) : null}
              </Button>
            );
          })}
        </div>
      ) : null}

      {/* Schedule Columns + Unscheduled Inbox */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {visibleDates.map((dateKey) => {
            const blocks = blocksByDate.get(dateKey) ?? [];
            return (
              <Card key={dateKey}>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="text-sm">
                      {formatDayHeading(dateKey)}
                      {dateKey === data.todayDateKey ? " · Today" : ""}
                    </CardTitle>
                  </div>
                  <Badge tone="neutral">{blocks.length} blocks</Badge>
                </CardHeader>
                <CardContent>
                  {blocks.length === 0 ? (
                    <p className="text-sm text-[var(--text-muted)]">
                      No time blocks scheduled for this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {blocks.map((block) => {
                        const isDone = block.status === "completed";
                        return (
                          <li
                            key={block.id}
                            className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <button
                                type="button"
                                aria-label={
                                  isDone
                                    ? `Mark ${block.title} planned`
                                    : `Mark ${block.title} completed`
                                }
                                disabled={isMutating}
                                onClick={() => {
                                  setToggleError(null);
                                  startTransition(async () => {
                                    const res = await setTaskStatusAction(
                                      block.id,
                                      isDone ? "planned" : "completed",
                                      block.goalId,
                                    );
                                    if (!res.ok && res.error) {
                                      setToggleError(res.error);
                                    }
                                  });
                                }}
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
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
                                <p className="font-mono text-xs text-[var(--text-muted)]">
                                  {block.localTimeRange}
                                </p>
                                <p
                                  className={`truncate text-sm font-medium ${
                                    isDone
                                      ? "text-[var(--text-muted)] line-through"
                                      : "text-[var(--text-primary)]"
                                  }`}
                                >
                                  {block.title}
                                </p>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="shrink-0"
                              onClick={() => setSchedulingTask(block)}
                            >
                              Reschedule
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Unscheduled Task Inbox & Time-Block Scheduler */}
        <div className="space-y-4 lg:col-span-5">
          {schedulingTask ? (
            <Card key={schedulingTask.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  {schedulingTask.scheduledStartAt
                    ? "Reschedule Block"
                    : "Schedule Block"}
                </CardTitle>
                <CardDescription className="truncate">
                  {schedulingTask.title} · Overlaps are checked automatically.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {scheduleState.error ? (
                  <p
                    role="alert"
                    className="mb-3 text-xs text-[var(--status-danger-fg)]"
                  >
                    {scheduleState.error}
                  </p>
                ) : null}
                <form action={scheduleFormAction} className="space-y-3">
                  <input
                    type="hidden"
                    name="taskId"
                    value={schedulingTask.id}
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor="block-date"
                      className="block text-xs font-medium"
                    >
                      Date
                    </label>
                    <input
                      id="block-date"
                      name="dateKey"
                      type="date"
                      defaultValue={
                        schedulingTask.localDateKey ?? selectedDateKey
                      }
                      required
                      className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="block-start"
                        className="block text-xs font-medium"
                      >
                        Start
                      </label>
                      <input
                        id="block-start"
                        name="startTime"
                        type="time"
                        defaultValue={schedulingDefaults.start}
                        required
                        className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="block-end"
                        className="block text-xs font-medium"
                      >
                        End
                      </label>
                      <input
                        id="block-end"
                        name="endTime"
                        type="time"
                        defaultValue={schedulingDefaults.end}
                        required
                        className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={schedulePending}>
                      {schedulePending ? "Saving…" : "Confirm Block"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSchedulingTask(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Unscheduled Inbox</CardTitle>
              <CardDescription>
                Tasks awaiting a scheduled time block.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.unscheduledInbox.length === 0 ? (
                <EmptyState
                  title="Inbox is clear"
                  description="Add tasks on the My Goals page or create a recurring task above."
                />
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {data.unscheduledInbox.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {task.priority} priority
                          {task.estimatedMinutes
                            ? ` · ${task.estimatedMinutes}m`
                            : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => setSchedulingTask(task)}
                      >
                        <CalendarClock
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Schedule
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
