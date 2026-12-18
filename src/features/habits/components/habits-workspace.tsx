"use client";

import { useActionState, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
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
  type HabitActionResult,
} from "@/features/habits/actions";
import type { OccurrenceStatus } from "@/features/habits/adherence";
import { CADENCE_TYPES } from "@/features/habits/schemas";
import type { HabitsWorkspaceData } from "@/features/habits/service";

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

const statusTone: Record<OccurrenceStatus, BadgeTone> = {
  completed: "success",
  partial: "info",
  skipped: "neutral",
  not_applicable: "neutral",
};

export function HabitsWorkspace({ data }: { data: HabitsWorkspaceData }) {
  const [showCreate, setShowCreate] = useState(false);
  const [cadenceType, setCadenceType] = useState<string>("daily");
  const [isPending, startTransition] = useTransition();
  const [logError, setLogError] = useState<string | null>(null);

  const [createState, createFormAction, createPending] = useActionState(
    createHabitAction,
    initialState,
  );

  const handleStatusUpdate = (
    habitId: string,
    dateKey: string,
    status: OccurrenceStatus,
  ) => {
    setLogError(null);
    startTransition(async () => {
      const res = await logHabitOccurrenceAction(habitId, dateKey, status);
      if (!res.ok && res.error) {
        setLogError(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Today: ${data.todayDateKey} (${data.timeZone})`}
        title="Habits"
        description="Track recurring routines with rest days and non-shaming consistency metrics."
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Habit
          </Button>
        }
      />

      {logError ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {logError}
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
                      {type}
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

      {/* Habits List */}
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
          {data.habits.map((habit) => (
            <Card key={habit.id}>
              <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                <div>
                  <CardTitle>{habit.title}</CardTitle>
                  <CardDescription>
                    Cadence: {habit.cadenceType}
                    {habit.cadenceType === "times_per_week"
                      ? ` (${habit.targetPerPeriod}x / week)`
                      : ""}
                    {" · "}
                    {habit.adherence7d.denominatorLabel}
                  </CardDescription>
                </div>
                <Badge
                  tone={
                    habit.todayStatus
                      ? statusTone[habit.todayStatus]
                      : habit.scheduledToday
                        ? "accent"
                        : "neutral"
                  }
                >
                  {habit.todayStatus
                    ? habit.todayStatus
                    : habit.scheduledToday
                      ? "Scheduled today"
                      : "Rest day"}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Today's Check-in Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["completed", "Completed"],
                      ["partial", "Partial"],
                      ["skipped", "Skipped (Rest)"],
                      ["not_applicable", "N/A"],
                    ] as const
                  ).map(([statusKey, label]) => (
                    <Button
                      key={statusKey}
                      size="sm"
                      variant={
                        habit.todayStatus === statusKey ? "primary" : "outline"
                      }
                      disabled={isPending}
                      onClick={() =>
                        handleStatusUpdate(
                          habit.id,
                          data.todayDateKey,
                          statusKey,
                        )
                      }
                    >
                      {label}
                    </Button>
                  ))}
                </div>

                {/* 7-Day Week Strip */}
                <div className="grid grid-cols-7 gap-1.5">
                  {data.weekDateKeys.map((dayKey) => {
                    const dayStatus = habit.weekStatuses[dayKey];
                    return (
                      <div
                        key={dayKey}
                        className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-center"
                      >
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">
                          {dayKey.slice(5)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium capitalize text-[var(--text-primary)]">
                          {dayStatus ?? "—"}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {habit.adherence7d.adherencePercent !== null ? (
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    7-day consistency: {habit.adherence7d.adherencePercent}%
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
