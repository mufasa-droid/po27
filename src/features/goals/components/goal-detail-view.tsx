"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Trash2 } from "lucide-react";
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
import {
  createMilestoneAction,
  createTaskAction,
  deleteMilestoneAction,
  deleteTaskAction,
  setGoalStatusAction,
  setMilestoneStatusAction,
  setTaskStatusAction,
  updateGoalAction,
  type ActionResult,
} from "@/features/goals/actions";
import {
  GOAL_METRIC_TYPES,
  MILESTONE_STATUSES,
  REVIEW_CADENCES,
  TASK_PRIORITIES,
} from "@/features/goals/schemas";
import type { GoalDetailData } from "@/features/goals/types";

const initialActionState: ActionResult = { ok: true };

const statusTone: Record<string, BadgeTone> = {
  active: "accent",
  draft: "neutral",
  paused: "warning",
  completed: "success",
  archived: "neutral",
};

export function GoalDetailView({ data }: { data: GoalDetailData }) {
  const { goal } = data;
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);

  const boundUpdateAction = updateGoalAction.bind(null, goal.id);
  const [editState, editFormAction, editPending] = useActionState(
    boundUpdateAction,
    initialActionState,
  );
  const [milestoneState, milestoneFormAction, milestonePending] = useActionState(
    createMilestoneAction,
    initialActionState,
  );
  const [taskState, taskFormAction, taskPending] = useActionState(
    createTaskAction,
    initialActionState,
  );

  const handleLifecycleChange = (nextStatus: string) => {
    setLifecycleError(null);
    startTransition(async () => {
      const res = await setGoalStatusAction(goal.id, nextStatus);
      if (!res.ok && res.error) {
        setLifecycleError(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/goals"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to My Goals
        </Link>
      </div>

      <PageHeader
        eyebrow={`${goal.domainName} · ${goal.reviewCadence} review`}
        title={goal.title}
        description={goal.specificOutcome || goal.description || undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone[goal.status] ?? "neutral"}>
              {goal.status}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing((prev) => !prev)}
            >
              {editing ? "Close Edit" : "Edit Goal"}
            </Button>
          </div>
        }
      />

      {lifecycleError ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {lifecycleError}
        </p>
      ) : null}

      {/* Lifecycle controls */}
      <div className="flex flex-wrap gap-2">
        {goal.status !== "active" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => handleLifecycleChange("active")}
          >
            Activate
          </Button>
        ) : null}
        {goal.status === "active" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => handleLifecycleChange("paused")}
          >
            Pause
          </Button>
        ) : null}
        {goal.status !== "completed" ? (
          <Button
            size="sm"
            variant="primary"
            disabled={isPending}
            onClick={() => handleLifecycleChange("completed")}
          >
            Mark Completed
          </Button>
        ) : null}
        {goal.status !== "archived" ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={isPending}
            onClick={() => handleLifecycleChange("archived")}
          >
            Archive
          </Button>
        ) : null}
      </div>

      {/* Edit Goal Form */}
      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Goal Details</CardTitle>
          </CardHeader>
          <CardContent>
            {editState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {editState.error}
              </p>
            ) : null}
            <form
              action={editFormAction}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <input type="hidden" name="status" value={goal.status} />
              <div className="space-y-1">
                <label
                  htmlFor="edit-domain"
                  className="block text-xs font-medium"
                >
                  Life Domain
                </label>
                <select
                  id="edit-domain"
                  name="domainId"
                  defaultValue={goal.domainId}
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
                  htmlFor="edit-cadence"
                  className="block text-xs font-medium"
                >
                  Review Cadence
                </label>
                <select
                  id="edit-cadence"
                  name="reviewCadence"
                  defaultValue={goal.reviewCadence}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  {REVIEW_CADENCES.map((cadence) => (
                    <option key={cadence} value={cadence}>
                      {cadence}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="edit-title"
                  className="block text-xs font-medium"
                >
                  Title
                </label>
                <input
                  id="edit-title"
                  name="title"
                  required
                  defaultValue={goal.title}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="edit-outcome"
                  className="block text-xs font-medium"
                >
                  Specific Outcome
                </label>
                <input
                  id="edit-outcome"
                  name="specificOutcome"
                  defaultValue={goal.specificOutcome}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="edit-motivation"
                  className="block text-xs font-medium"
                >
                  Motivation
                </label>
                <input
                  id="edit-motivation"
                  name="motivation"
                  defaultValue={goal.motivation}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-metric"
                  className="block text-xs font-medium"
                >
                  Metric Type
                </label>
                <select
                  id="edit-metric"
                  name="metricType"
                  defaultValue={goal.metricType}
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
                  htmlFor="edit-unit"
                  className="block text-xs font-medium"
                >
                  Unit
                </label>
                <input
                  id="edit-unit"
                  name="unit"
                  defaultValue={goal.unit ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-current"
                  className="block text-xs font-medium"
                >
                  Current Value (user-entered)
                </label>
                <input
                  id="edit-current"
                  name="currentValue"
                  type="number"
                  min={0}
                  step="any"
                  defaultValue={goal.currentValue ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-target"
                  className="block text-xs font-medium"
                >
                  Target Value
                </label>
                <input
                  id="edit-target"
                  name="targetValue"
                  type="number"
                  min={0}
                  step="any"
                  defaultValue={goal.targetValue ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-start-date"
                  className="block text-xs font-medium"
                >
                  Start Date
                </label>
                <input
                  id="edit-start-date"
                  name="startDate"
                  type="date"
                  defaultValue={goal.startDate ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-target-date"
                  className="block text-xs font-medium"
                >
                  Target Date
                </label>
                <input
                  id="edit-target-date"
                  name="targetDate"
                  type="date"
                  defaultValue={goal.targetDate ?? ""}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" disabled={editPending}>
                  {editPending ? "Saving…" : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Progress & SMART Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Progress & Criteria</CardTitle>
          <CardDescription>{goal.progress.summary}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
          {goal.progress.percent !== null ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full bg-[var(--accent-primary)]"
                style={{ width: `${goal.progress.percent}%` }}
              />
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Metric Type</p>
              <p className="font-medium capitalize text-[var(--text-primary)]">
                {goal.metricType}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Start Date</p>
              <p className="font-mono text-xs text-[var(--text-primary)]">
                {goal.startDate ?? "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Target Date</p>
              <p className="font-mono text-xs text-[var(--text-primary)]">
                {goal.targetDate ?? "Not set"}
              </p>
            </div>
          </div>
          {goal.motivation ? (
            <div>
              <p className="text-xs text-[var(--text-muted)]">Motivation</p>
              <p className="text-[var(--text-primary)]">{goal.motivation}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Milestones */}
      <Card>
        <CardHeader>
          <CardTitle>Milestones</CardTitle>
          <CardDescription>
            Break this goal into concrete, verifiable steps.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {milestoneState.error ? (
            <p
              role="alert"
              className="text-xs text-[var(--status-danger-fg)]"
            >
              {milestoneState.error}
            </p>
          ) : null}

          <form
            action={milestoneFormAction}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input type="hidden" name="goalId" value={goal.id} />
            <input
              name="title"
              required
              aria-label="Milestone title"
              placeholder="Add a milestone…"
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-7"
            />
            <input
              name="dueDate"
              type="date"
              aria-label="Milestone due date"
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-3"
            />
            <Button
              type="submit"
              size="md"
              disabled={milestonePending}
              className="sm:col-span-2"
            >
              {milestonePending ? "Adding…" : "Add"}
            </Button>
          </form>

          {goal.milestones.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No milestones added yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {goal.milestones.map((milestone) => (
                <li
                  key={milestone.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {milestone.title}
                    </p>
                    {milestone.dueDate ? (
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        Due: {milestone.dueDate}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${milestone.title}`}
                      value={milestone.status}
                      disabled={isPending}
                      onChange={(e) =>
                        startTransition(async () => {
                          await setMilestoneStatusAction(
                            goal.id,
                            milestone.id,
                            e.target.value,
                          );
                        })
                      }
                      className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs"
                    >
                      {MILESTONE_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={`Delete ${milestone.title}`}
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteMilestoneAction(goal.id, milestone.id);
                        })
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger-fg)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Linked Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>Linked Tasks</CardTitle>
          <CardDescription>
            Actionable tasks connected to this goal.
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
            <input type="hidden" name="goalId" value={goal.id} />
            <input
              name="title"
              required
              aria-label="New linked task title"
              placeholder="Add a task for this goal…"
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-6"
            />
            <select
              name="milestoneId"
              aria-label="Link to milestone"
              defaultValue=""
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm sm:col-span-2"
            >
              <option value="">Any milestone</option>
              {goal.milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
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
              {taskPending ? "Adding…" : "Add"}
            </Button>
          </form>

          {data.tasks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No tasks linked to this goal yet.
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
                            ? `Mark ${task.title} as planned`
                            : `Mark ${task.title} completed`
                        }
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            await setTaskStatusAction(
                              task.id,
                              isDone ? "planned" : "completed",
                              goal.id,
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
                      <span
                        className={`truncate text-sm ${
                          isDone
                            ? "text-[var(--text-muted)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${task.title}`}
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteTaskAction(task.id, goal.id);
                        })
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger-fg)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Audit History */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Append-only audit trail for this goal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.auditEvents.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No audit events recorded yet.
            </p>
          ) : (
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              {data.auditEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 last:border-none"
                >
                  <span className="font-mono text-[var(--text-primary)]">
                    {event.action}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {new Date(event.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
