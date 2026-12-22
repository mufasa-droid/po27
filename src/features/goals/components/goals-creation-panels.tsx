"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createDomainAction,
  createGoalAction,
  createVisionAction,
} from "@/features/goals/actions";
import {
  DOMAIN_COLOURS,
  GOAL_METRIC_TYPES,
  REVIEW_CADENCES,
} from "@/features/goals/schemas";
import type { LifeDomainRecord, VisionRecord } from "@/features/goals/types";
import { initialActionState } from "./goals-workspace-shared";

export function VisionCreationCard() {
  const [visionState, visionFormAction, visionPending] = useActionState(
    createVisionAction,
    initialActionState,
  );

  return (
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
            <label htmlFor="vision-title" className="block text-xs font-medium">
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
            <label htmlFor="vision-start" className="block text-xs font-medium">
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
  );
}

export function DomainCreationCard({ onClose }: { onClose: () => void }) {
  const [domainState, domainFormAction, domainPending] = useActionState(
    createDomainAction,
    initialActionState,
  );

  return (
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
            <label htmlFor="domain-name" className="block text-xs font-medium">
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
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function GoalCreationCard({
  domains,
  visions,
  activeVisionId,
  onClose,
}: {
  domains: readonly LifeDomainRecord[];
  visions: readonly VisionRecord[];
  activeVisionId?: string;
  onClose: () => void;
}) {
  const [goalState, goalFormAction, goalPending] = useActionState(
    createGoalAction,
    initialActionState,
  );

  return (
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
            <label htmlFor="goal-domain" className="block text-xs font-medium">
              Life Domain
            </label>
            <select
              id="goal-domain"
              name="domainId"
              required
              defaultValue={domains[0]?.id}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
              {domains.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="goal-vision" className="block text-xs font-medium">
              Vision (optional)
            </label>
            <select
              id="goal-vision"
              name="visionId"
              defaultValue={activeVisionId ?? ""}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {visions.map((vision) => (
                <option key={vision.id} value={vision.id}>
                  {vision.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="goal-title" className="block text-xs font-medium">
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
            <label htmlFor="goal-outcome" className="block text-xs font-medium">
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
            <label htmlFor="goal-metric" className="block text-xs font-medium">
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
            <label htmlFor="goal-cadence" className="block text-xs font-medium">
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
            <label htmlFor="goal-unit" className="block text-xs font-medium">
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
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
