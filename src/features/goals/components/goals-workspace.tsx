"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Plus, Trash2 } from "lucide-react";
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
  createDomainAction,
  createGoalAction,
  createTaskAction,
  createVisionAction,
  deleteTaskAction,
  setTaskStatusAction,
  type ActionResult,
} from "@/features/goals/actions";
import {
  DOMAIN_COLOURS,
  GOAL_METRIC_TYPES,
  GOAL_STATUSES,
  REVIEW_CADENCES,
  TASK_PRIORITIES,
} from "@/features/goals/schemas";
import type { GoalRecord, GoalsWorkspaceData } from "@/features/goals/types";

const initialActionState: ActionResult = { ok: true };

const statusTone: Record<string, BadgeTone> = {
  active: "accent",
  draft: "neutral",
  paused: "warning",
  completed: "success",
  archived: "neutral",
};

const priorityTone: Record<string, BadgeTone> = {
  high: "danger",
  medium: "info",
  low: "neutral",
};

function getSmartChecks(goal: GoalRecord) {
  return [
    { label: "Specific", ok: Boolean(goal.specificOutcome.trim()) },
    {
      label: "Measurable",
      ok: goal.targetValue !== null || goal.milestones.length > 0,
    },
    { label: "Achievable", ok: Boolean(goal.reviewCadence) },
    { label: "Relevant", ok: Boolean(goal.motivation.trim()) },
    { label: "Time-bound", ok: Boolean(goal.targetDate) },
  ];
}

export function GoalsWorkspace({ data }: { data: GoalsWorkspaceData }) {
  const [selectedDomainId, setSelectedDomainId] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("active");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(
    data.goals[0]?.id ?? null,
  );
  const [showDomainForm, setShowDomainForm] = useState(false);
  const [showVisionForm, setShowVisionForm] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);

  const [domainState, domainFormAction, domainPending] = useActionState(
    createDomainAction,
    initialActionState,
  );
  const [visionState, visionFormAction, visionPending] = useActionState(
    createVisionAction,
    initialActionState,
  );
  const [goalState, goalFormAction, goalPending] = useActionState(
    createGoalAction,
    initialActionState,
  );
  const [taskState, taskFormAction, taskPending] = useActionState(
    createTaskAction,
    initialActionState,
  );
  const [isMutatingTask, startTaskTransition] = useTransition();

  const activeVision =
    data.visions.find((v) => v.status === "active") ?? data.visions[0];

  const activeCount = data.goals.filter((g) => g.status === "active").length;
  const completedCount = data.goals.filter(
    (g) => g.status === "completed",
  ).length;

  const filteredGoals = data.goals.filter((goal) => {
    const matchesDomain =
      selectedDomainId === "all" || goal.domainId === selectedDomainId;
    const matchesStatus = goal.status === selectedStatus;
    return matchesDomain && matchesStatus;
  });

  const inspectedGoal =
    filteredGoals.find((g) => g.id === selectedGoalId) ??
    filteredGoals[0] ??
    null;

  const statusCounts = GOAL_STATUSES.reduce<Record<string, number>>(
    (acc, status) => {
      acc[status] = data.goals.filter(
        (g) =>
          g.status === status &&
          (selectedDomainId === "all" || g.domainId === selectedDomainId),
      ).length;
      return acc;
    },
    {},
  );

  return (
    <div className="space-y-6">
      {/* Header matching mockup */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {data.goals.length} GOALS · {activeCount} ACTIVE · {completedCount}{" "}
            COMPLETED
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
            Goals
          </h1>
          {activeVision ? (
            <p className="text-sm text-[var(--text-secondary)]">
              {activeVision.title}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowVisionForm((prev) => !prev)}
          >
            {showVisionForm ? "Close Vision" : "Vision"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDomainForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Domain
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={data.domains.length === 0}
            onClick={() => setShowGoalForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New goal
          </Button>
        </div>
      </div>

      {/* Collapsible Vision Form */}
      {showVisionForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Add Vision / Programme</CardTitle>
            <CardDescription>
              Define a reusable multi-year or seasonal programme to anchor your goals.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {visionState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {visionState.error}
              </p>
            ) : null}
            <form
              action={visionFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="vision-title"
                  className="block text-xs font-medium"
                >
                  Title
                </label>
                <input
                  id="vision-title"
                  name="title"
                  required
                  placeholder="e.g. Vision 2027"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="vision-statement"
                  className="block text-xs font-medium"
                >
                  Statement
                </label>
                <textarea
                  id="vision-statement"
                  name="statement"
                  rows={2}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="vision-start"
                  className="block text-xs font-medium"
                >
                  Start date
                </label>
                <input
                  id="vision-start"
                  name="startDate"
                  type="date"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="vision-target"
                  className="block text-xs font-medium"
                >
                  Target date
                </label>
                <input
                  id="vision-target"
                  name="targetDate"
                  type="date"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" disabled={visionPending}>
                  {visionPending ? "Saving…" : "Save Vision"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Collapsible New Domain Form */}
      {showDomainForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Life Domain</CardTitle>
            <CardDescription>
              Group goals by areas such as Spiritual, Technical, Reading, or Fitness.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {domainState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {domainState.error}
              </p>
            ) : null}
            <form
              action={domainFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              <div className="space-y-1">
                <label
                  htmlFor="domain-name"
                  className="block text-xs font-medium"
                >
                  Name
                </label>
                <input
                  id="domain-name"
                  name="name"
                  required
                  placeholder="e.g. Technical"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="domain-colour"
                  className="block text-xs font-medium"
                >
                  Colour token
                </label>
                <select
                  id="domain-colour"
                  name="colourToken"
                  defaultValue="teal"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {DOMAIN_COLOURS.map((colour) => (
                    <option key={colour} value={colour}>
                      {colour}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-3">
                <label
                  htmlFor="domain-description"
                  className="block text-xs font-medium"
                >
                  Description
                </label>
                <input
                  id="domain-description"
                  name="description"
                  placeholder="Optional focus summary"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 sm:col-span-3">
                <Button type="submit" size="sm" disabled={domainPending}>
                  {domainPending ? "Creating…" : "Create Domain"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDomainForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Collapsible New SMART Goal Form */}
      {showGoalForm && data.domains.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Create SMART Goal</CardTitle>
            <CardDescription>
              Define the outcome, metric type, and target timeframe.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {goalState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {goalState.error}
              </p>
            ) : null}
            <form
              action={goalFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <div className="space-y-1">
                <label
                  htmlFor="goal-domain"
                  className="block text-xs font-medium"
                >
                  Life Domain
                </label>
                <select
                  id="goal-domain"
                  name="domainId"
                  required
                  defaultValue={data.domains[0]?.id}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {data.domains.map((domain) => (
                    <option key={domain.id} value={domain.id}>
                      {domain.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-vision"
                  className="block text-xs font-medium"
                >
                  Vision (optional)
                </label>
                <select
                  id="goal-vision"
                  name="visionId"
                  defaultValue={activeVision?.id ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="">None</option>
                  {data.visions.map((vision) => (
                    <option key={vision.id} value={vision.id}>
                      {vision.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="goal-title"
                  className="block text-xs font-medium"
                >
                  Goal Title
                </label>
                <input
                  id="goal-title"
                  name="title"
                  required
                  placeholder="e.g. Learn Go and build two practical projects"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="goal-outcome"
                  className="block text-xs font-medium"
                >
                  Specific Outcome
                </label>
                <input
                  id="goal-outcome"
                  name="specificOutcome"
                  placeholder="What concrete result defines completion?"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="goal-motivation"
                  className="block text-xs font-medium"
                >
                  Motivation (Why it matters)
                </label>
                <input
                  id="goal-motivation"
                  name="motivation"
                  placeholder="Why this goal is worth sustained effort"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-metric"
                  className="block text-xs font-medium"
                >
                  Metric Type
                </label>
                <select
                  id="goal-metric"
                  name="metricType"
                  defaultValue="milestone"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {GOAL_METRIC_TYPES.map((metric) => (
                    <option key={metric} value={metric}>
                      {metric}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-cadence"
                  className="block text-xs font-medium"
                >
                  Review Cadence
                </label>
                <select
                  id="goal-cadence"
                  name="reviewCadence"
                  defaultValue="weekly"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {REVIEW_CADENCES.map((cadence) => (
                    <option key={cadence} value={cadence}>
                      {cadence}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-target-val"
                  className="block text-xs font-medium"
                >
                  Target Value (optional)
                </label>
                <input
                  id="goal-target-val"
                  name="targetValue"
                  type="number"
                  min={0}
                  step="any"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-unit"
                  className="block text-xs font-medium"
                >
                  Unit (optional)
                </label>
                <input
                  id="goal-unit"
                  name="unit"
                  placeholder="e.g. books, surahs, hours"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-start-date"
                  className="block text-xs font-medium"
                >
                  Start Date
                </label>
                <input
                  id="goal-start-date"
                  name="startDate"
                  type="date"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-target-date"
                  className="block text-xs font-medium"
                >
                  Target Date
                </label>
                <input
                  id="goal-target-date"
                  name="targetDate"
                  type="date"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" size="sm" disabled={goalPending}>
                  {goalPending ? "Creating…" : "Create Goal"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowGoalForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Main Master-Detail Goals Grid */}
      {data.domains.length === 0 ? (
        <EmptyState
          title="Start by creating a life domain"
          description="Life domains (such as Spiritual, Technical, Reading, or Fitness) keep your goals organised."
          action={
            <Button size="sm" onClick={() => setShowDomainForm(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create first domain
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Status Pills */}
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter by goal status"
          >
            {GOAL_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={selectedStatus === status}
                onClick={() => setSelectedStatus(status)}
                className={`rounded-full border px-3.5 py-1 text-xs font-medium capitalize transition-colors ${
                  selectedStatus === status
                    ? "border-transparent bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {status} ({statusCounts[status] ?? 0})
              </button>
            ))}
          </div>

          {/* Domain Pills */}
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter by domain"
          >
            <Button
              size="sm"
              variant={selectedDomainId === "all" ? "secondary" : "ghost"}
              onClick={() => setSelectedDomainId("all")}
            >
              All areas
            </Button>
            {data.domains.map((domain) => (
              <Button
                key={domain.id}
                size="sm"
                variant={selectedDomainId === domain.id ? "secondary" : "ghost"}
                onClick={() => setSelectedDomainId(domain.id)}
              >
                {domain.name}
              </Button>
            ))}
          </div>

          {filteredGoals.length === 0 ? (
            <EmptyState
              title={`No ${selectedStatus} goals`}
              description="Create a new SMART goal or switch status filters to view other goals."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left 7 cols: 2-column goal card grid */}
              <div className="grid grid-cols-1 gap-4 self-start sm:grid-cols-2 lg:col-span-7">
                {filteredGoals.map((goal) => {
                  const isSelected = inspectedGoal?.id === goal.id;
                  return (
                    <Card
                      key={goal.id}
                      className={`flex flex-col justify-between transition-colors ${
                        isSelected
                          ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]"
                          : "hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            {goal.domainName}
                          </span>
                          <Badge tone={statusTone[goal.status] ?? "neutral"}>
                            {goal.status}
                          </Badge>
                        </div>
                        <CardTitle className="mt-1 text-base leading-snug">
                          <button
                            type="button"
                            onClick={() => setSelectedGoalId(goal.id)}
                            className="text-left hover:text-[var(--accent-primary)]"
                          >
                            {goal.title}
                          </button>
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                            {goal.progress.percent !== null
                              ? `${goal.progress.percent}%`
                              : "—"}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            {goal.targetDate
                              ? `Due ${goal.targetDate}`
                              : goal.reviewCadence}
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent-primary)]"
                            style={{
                              width: `${goal.progress.percent ?? 0}%`,
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="truncate text-[11px] text-[var(--text-muted)]">
                            {goal.milestones.length > 0
                              ? `${goal.milestones.filter((m) => m.status === "completed").length}/${goal.milestones.length} milestones`
                              : goal.progress.summary}
                          </span>
                          <Link
                            href={`/goals/${goal.id}`}
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            Open
                            <ArrowRight
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Right 5 cols: Selected Goal Inspector */}
              {inspectedGoal ? (
                <Card className="self-start lg:sticky lg:top-6 lg:col-span-5">
                  <CardHeader>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      {inspectedGoal.domainName}
                    </p>
                    <CardTitle className="text-lg">
                      {inspectedGoal.title}
                    </CardTitle>
                    {inspectedGoal.specificOutcome ? (
                      <CardDescription>
                        {inspectedGoal.specificOutcome}
                      </CardDescription>
                    ) : null}

                    {/* SMART Check Pills */}
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {getSmartChecks(inspectedGoal).map((chk) => (
                        <Badge
                          key={chk.label}
                          tone={chk.ok ? "accent" : "neutral"}
                        >
                          {chk.ok ? "✓ " : "○ "}
                          {chk.label}
                        </Badge>
                      ))}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div>
                      <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Milestones ({inspectedGoal.milestones.length})
                      </p>
                      {inspectedGoal.milestones.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">
                          No milestones added yet.
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {inspectedGoal.milestones.slice(0, 6).map((ms) => {
                            const done = ms.status === "completed";
                            return (
                              <li
                                key={ms.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                                      done
                                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]"
                                        : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                                    }`}
                                  />
                                  <span
                                    className={`truncate ${
                                      done
                                        ? "text-[var(--text-muted)] line-through"
                                        : "text-[var(--text-primary)]"
                                    }`}
                                  >
                                    {ms.title}
                                  </span>
                                </div>
                                <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                                  {done ? "Done" : (ms.dueDate ?? "Pending")}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <Link
                      href={`/goals/${inspectedGoal.id}`}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 text-xs font-medium text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
                    >
                      Manage goal, milestones &amp; tasks
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Task Inbox */}
      <Card>
        <CardHeader>
          <CardTitle>Task Inbox</CardTitle>
          <CardDescription>
            Capture one-off tasks and optionally link them to a goal.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {taskState.error ? (
            <p
              role="alert"
              className="text-xs text-[var(--status-danger-fg)]"
            >
              {taskState.error}
            </p>
          ) : null}

          <form
            action={taskFormAction}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              name="title"
              required
              aria-label="New task title"
              placeholder="Add a task to your inbox…"
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-5"
            />
            <select
              name="goalId"
              aria-label="Link to goal"
              defaultValue=""
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-3"
            >
              <option value="">No linked goal</option>
              {data.goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
            <select
              name="priority"
              aria-label="Task priority"
              defaultValue="medium"
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-2"
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              size="md"
              disabled={taskPending}
              className="sm:col-span-2"
            >
              {taskPending ? "Adding…" : "Add Task"}
            </Button>
          </form>

          {data.tasks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No tasks recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.tasks.map((task) => {
                const isDone = task.status === "completed";
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        aria-label={
                          isDone
                            ? `Mark ${task.title} as inbox`
                            : `Mark ${task.title} completed`
                        }
                        disabled={isMutatingTask}
                        onClick={() =>
                          startTaskTransition(async () => {
                            await setTaskStatusAction(
                              task.id,
                              isDone ? "inbox" : "completed",
                              task.goalId,
                            );
                          })
                        }
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          isDone
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
                          {task.title}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={priorityTone[task.priority] ?? "neutral"}>
                        {task.priority}
                      </Badge>
                      <button
                        type="button"
                        aria-label={`Delete ${task.title}`}
                        disabled={isMutatingTask}
                        onClick={() =>
                          startTaskTransition(async () => {
                            await deleteTaskAction(task.id, task.goalId);
                          })
                        }
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger-fg)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
