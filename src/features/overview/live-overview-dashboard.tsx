import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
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
import type { LiveOverviewData } from "./service";

export function LiveOverviewDashboard({ data }: { data: LiveOverviewData }) {
  const greeting = data.displayName
    ? `Welcome back, ${data.displayName}`
    : "Plan deliberately. Act consistently.";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${data.todayDateKey} · ${data.timeZone}`}
        title={greeting}
        description="Your daily workspace for today's plan, habits, active goals, and upcoming milestones."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's plan */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Today&apos;s Plan</CardTitle>
              <CardDescription>
                {data.todayCapacity.plannedMinutes}m planned of{" "}
                {data.todayCapacity.availableMinutes}m focus capacity (
                {data.todayCapacity.utilizationPercent}%)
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
            {data.todayBlocks.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No time blocks scheduled for today yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {data.todayBlocks.map((block) => (
                  <li
                    key={block.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {block.localTimeRange}
                      </p>
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {block.title}
                      </p>
                    </div>
                    <Badge
                      tone={block.status === "completed" ? "success" : "accent"}
                    >
                      {block.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Habit Check-in */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Habit Check-in</CardTitle>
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
            {data.habits.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No habits configured yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {data.habits.map((habit) => (
                  <li
                    key={habit.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {habit.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {habit.cadenceType}
                      </p>
                    </div>
                    <Badge
                      tone={
                        habit.todayStatus === "completed"
                          ? "success"
                          : habit.scheduledToday
                            ? "accent"
                            : "neutral"
                      }
                    >
                      {habit.todayStatus ??
                        (habit.scheduledToday ? "Due today" : "Rest day")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Secondary row: Goal health, Deadlines, Latest Coach Note */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Active Goals</CardTitle>
              <CardDescription>Persisted goal progress</CardDescription>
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
            {data.goals.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No active goals yet.
              </p>
            ) : (
              data.goals.map((goal) => (
                <Link
                  key={goal.id}
                  href={`/goals/${goal.id}`}
                  className="block rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 hover:border-[var(--border-strong)]"
                >
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    {goal.domainName}
                  </p>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {goal.title}
                  </p>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {goal.progressSummary}
                  </p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Upcoming Milestones</CardTitle>
            <CardDescription>Next due dates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {data.upcomingMilestones.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No upcoming milestone deadlines.
              </p>
            ) : (
              data.upcomingMilestones.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--accent-primary)]">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{m.dueDate}</span>
                  </div>
                  <Link
                    href={`/goals/${m.goalId}`}
                    className="block text-sm font-medium text-[var(--text-primary)] hover:underline"
                  >
                    {m.title}
                  </Link>
                  <p className="text-xs text-[var(--text-muted)]">
                    {m.goalTitle}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2 lg:col-span-4">
          <CardHeader>
            <CardTitle>Coach Note</CardTitle>
            <CardDescription>Latest assistant recommendation</CardDescription>
          </CardHeader>
          <CardContent>
            {data.latestCoachNote ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {data.latestCoachNote.title}
                  </p>
                  <Badge tone="neutral">{data.latestCoachNote.status}</Badge>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  {data.latestCoachNote.explanation}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                No assistant recommendations generated yet.
              </p>
            )}
          </CardContent>
          <CardFooter>
            <Link
              href="/coach"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open AI Coach
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
