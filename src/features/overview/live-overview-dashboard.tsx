"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { setTaskStatusAction } from "@/features/goals/actions";
import {
  LifeBalanceRadarSvg,
  MomentumRingSvg,
  WeeklyCompletionChartSvg,
} from "./components/overview-charts";
import type { LiveOverviewData } from "./service";

export function LiveOverviewDashboard({ data }: { data: LiveOverviewData }) {
  const [isPending, startTransition] = useTransition();

  const latestWeekPct =
    data.weeklyCompletion[data.weeklyCompletion.length - 1]
      ?.completionPercent ?? null;

  return (
    <div className="space-y-6">
      {/* Header: Date Eyebrow, Greeting, New reflection CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {data.formattedDate}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
            {data.greeting}
          </h1>
        </div>

        <Link
          href="/journal"
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          New reflection
        </Link>
      </div>

      {/* Top Row: 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Momentum */}
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <MomentumRingSvg percent={data.kpis.momentumScore} />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Momentum
              </p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {data.kpis.momentumScore !== null
                  ? data.kpis.momentumScore
                  : "—"}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {data.kpis.momentumScore !== null
                  ? "7-day task & habit index"
                  : "No 7d activity yet"}
              </p>
            </div>
          </div>
        </Card>

        {/* 2. Goals */}
        <Card className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Active Goals
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {data.kpis.activeGoalsCount} / {data.kpis.totalGoalsCount}
          </p>
          <div className="mt-2">
            <Badge tone="accent">Vision 2027</Badge>
          </div>
        </Card>

        {/* 3. Habit Consistency */}
        <Card className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Habit Consistency
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {data.kpis.habitConsistencyPercent !== null
              ? `${data.kpis.habitConsistencyPercent}%`
              : "—"}
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {data.kpis.habitConsistencyPercent !== null
              ? "Last 7 scheduled days"
              : "No check-ins yet"}
          </p>
        </Card>

        {/* 4. Focus Hours */}
        <Card className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Focus Hours
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {data.kpis.focusHours7d}h
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Logged in past 7 days
          </p>
        </Card>
      </div>

      {/* Middle Row: 12-Week Completion Chart + Life Balance Radar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Weekly Completion · 12 Weeks
            </CardTitle>
            <Badge tone="accent">
              {latestWeekPct !== null ? `${latestWeekPct}% now` : "No data yet"}
            </Badge>
          </CardHeader>
          <CardContent className="pt-2">
            <WeeklyCompletionChartSvg points={data.weeklyCompletion} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-1">
            <CardTitle className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Life Balance
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-between gap-2 pt-1">
            <LifeBalanceRadarSvg
              axes={data.lifeBalance.axes}
              hasMeasuredData={data.lifeBalance.hasMeasuredData}
            />
            <p className="text-center text-xs text-[var(--text-secondary)]">
              {data.lifeBalance.hasMeasuredData &&
              data.lifeBalance.strongestDomain &&
              data.lifeBalance.weakestDomain ? (
                <>
                  Strongest{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {data.lifeBalance.strongestDomain}
                  </span>{" "}
                  · Focus next{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {data.lifeBalance.weakestDomain}
                  </span>
                </>
              ) : (
                "Complete milestones or log goal progress to populate domain balance."
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Today's Plan + Coach Insights */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Today&apos;s Plan
            </CardTitle>
            <Link
              href="/planner"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open Planner
            </Link>
          </CardHeader>
          <CardContent>
            {data.todayBlocks.length === 0 ? (
              <p className="py-4 text-sm text-[var(--text-muted)]">
                No time blocks scheduled for today yet.{" "}
                <Link
                  href="/planner"
                  className="font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Schedule a block
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {data.todayBlocks.map((block) => {
                  const isDone = block.status === "completed";
                  return (
                    <li
                      key={block.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          aria-label={
                            isDone
                              ? `Mark ${block.title} planned`
                              : `Mark ${block.title} completed`
                          }
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await setTaskStatusAction(
                                block.id,
                                isDone ? "planned" : "completed",
                                block.goalId,
                              );
                            })
                          }
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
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
                              : "font-medium text-[var(--text-primary)]"
                          }`}
                        >
                          {block.title}
                        </span>
                      </div>
                      {block.startTimeLabel ? (
                        <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
                          {block.startTimeLabel}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Coach Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-4">
            {data.latestCoachNote ? (
              <div className="space-y-2 text-sm">
                <p className="font-medium text-[var(--text-primary)]">
                  {data.latestCoachNote.title}
                </p>
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  {data.latestCoachNote.explanation}
                </p>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Ask the AI Coach for a weekly review or schedule proposal once
                you have recorded tasks, habits, or reflections.
              </p>
            )}

            <div>
              <Link
                href="/coach"
                className="inline-flex h-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 text-xs font-medium text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                Open AI Coach
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
