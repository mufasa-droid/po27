import Link from "next/link";
import { ArrowRight, CalendarClock, Info } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { OVERVIEW_SAMPLE_DATA } from "./sample-data";

const planStatusLabel = {
  completed: "Sample: Done",
  next: "Up next",
  planned: "Planned",
} as const;

const planStatusTone = {
  completed: "success",
  next: "accent",
  planned: "neutral",
} as const;

const habitStatusLabel = {
  completed: "Sample: Completed",
  scheduled: "Due today",
  rest_day: "Rest day",
} as const;

const habitStatusTone = {
  completed: "success",
  scheduled: "accent",
  rest_day: "neutral",
} as const;

export function OverviewDashboard() {
  const data = OVERVIEW_SAMPLE_DATA;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={data.sampleDateLabel}
        title={data.greeting}
        description="Your daily workspace for Vision 2027 — bringing today's plan, goal health, and habits into one calm view."
        actions={
          <Badge tone="warning" className="py-1">
            Sample Preview · Phase 1
          </Badge>
        }
      />

      {/* Explicit Phase 1 sample data disclosure */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--text-secondary)]"
      >
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <p>{data.previewNotice}</p>
      </div>

      {/* Primary two-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's plan & next action */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Today&apos;s Plan (Sample)</CardTitle>
              <CardDescription>
                {data.dailyCapacity.plannedHoursLabel} of{" "}
                {data.dailyCapacity.availableHoursLabel}
              </CardDescription>
            </div>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Planner
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.todayPlan.map((block) => (
                <li
                  key={block.id}
                  className="flex flex-col gap-2 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {block.timeRange}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">·</span>
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {block.domain}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {block.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {block.durationMinutes}m
                    </span>
                    <Badge tone={planStatusTone[block.status]}>
                      {planStatusLabel[block.status]}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <span>Double-booking checks and live completion arrive in Phase 4.</span>
          </CardFooter>
        </Card>

        {/* Habit check-in */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Habit Check-in (Sample)</CardTitle>
              <CardDescription>
                Rest days are not counted as missed commitments.
              </CardDescription>
            </div>
            <Link
              href="/habits"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              All Habits
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.habits.map((habit) => (
                <li
                  key={habit.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {habit.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {habit.cadence}
                    </p>
                  </div>
                  <Badge tone={habitStatusTone[habit.todayStatus]}>
                    {habitStatusLabel[habit.todayStatus]}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <span>Scheduled-denominator adherence arrives in Phase 4.</span>
          </CardFooter>
        </Card>
      </div>

      {/* Secondary row: Goal health, Deadlines, Concise Insight */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
        {/* Goal health summary */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Goal Health (Sample)</CardTitle>
              <CardDescription>
                Selected Vision 2027 domains
              </CardDescription>
            </div>
            <Link
              href="/goals"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              My Goals
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.goalHealth.map((goal) => (
              <div
                key={goal.id}
                className="flex items-start justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    {goal.domain}
                  </p>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {goal.title}
                  </p>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {goal.cadenceLabel}
                  </p>
                </div>
                <Badge tone={goal.tone} className="shrink-0">
                  {goal.statusLabel}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Upcoming deadlines */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Upcoming Milestones</CardTitle>
            <CardDescription>Sample target dates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {data.upcomingDeadlines.map((deadline) => (
              <div key={deadline.id} className="space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--accent-primary)]">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{deadline.dueLabel}</span>
                </div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {deadline.title}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {deadline.goalTitle}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* One concise insight */}
        <Card className="md:col-span-2 lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Coach Note (Sample)</CardTitle>
              <Badge tone="info">Preview</Badge>
            </div>
            <CardDescription>
              Evidence-based observations with explicit limitations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {data.sampleInsight.title}
            </p>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {data.sampleInsight.observation}
            </p>
            <Separator />
            <div className="space-y-1 text-xs text-[var(--text-muted)]">
              <p>{data.sampleInsight.evidenceNote}</p>
              <p>{data.sampleInsight.limitation}</p>
            </div>
          </CardContent>
          <CardFooter>
            <Link
              href="/coach"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
            >
              View AI Coach spec
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
