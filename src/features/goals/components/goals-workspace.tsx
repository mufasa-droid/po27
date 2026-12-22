"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteTaskAction,
  setTaskStatusAction,
} from "@/features/goals/actions";
import type { GoalsWorkspaceData, TaskRecord } from "@/features/goals/types";
import {
  activateUpcomingHabitsAction,
  logHabitOccurrenceAction,
} from "@/features/habits/actions";
import type { OccurrenceStatus } from "@/features/habits/adherence";
import type { HabitsWorkspaceData } from "@/features/habits/service";
import type { InAppNotification } from "@/features/notifications/service";
import type {
  PlannerTaskItem,
  PlannerWorkspaceData,
} from "@/features/planning/service";
import {
  DomainCreationCard,
  GoalCreationCard,
  VisionCreationCard,
} from "./goals-creation-panels";
import { GoalsTodayTab } from "./goals-today-tab";
import { GoalsWeekTab } from "./goals-week-tab";
import type { HorizonTab } from "./goals-workspace-shared";
import { GoalsYearlyTab } from "./goals-yearly-tab";

export interface GoalsWorkspaceProps {
  data: GoalsWorkspaceData;
  habitsData?: HabitsWorkspaceData;
  plannerData?: PlannerWorkspaceData;
  reminders?: readonly InAppNotification[];
}

export function GoalsWorkspace({
  data,
  habitsData,
  plannerData,
  reminders = [],
}: GoalsWorkspaceProps) {
  const [horizon, setHorizon] = useState<HorizonTab>("today");
  const [selectedStatus, setSelectedStatus] = useState<string>("active");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(
    data.goals[0]?.id ?? null,
  );
  const [showDomainForm, setShowDomainForm] = useState(false);
  const [showVisionForm, setShowVisionForm] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [isMutating, startTransition] = useTransition();

  const activeVision =
    data.visions.find((v) => v.status === "active") ?? data.visions[0];
  const goalTitleMap = new Map(data.goals.map((g) => [g.id, g.title]));

  const activeCount = data.goals.filter((g) => g.status === "active").length;
  const completedCount = data.goals.filter(
    (g) => g.status === "completed",
  ).length;

  const todayWeekday = habitsData
    ? new Date(`${habitsData.todayDateKey}T12:00:00Z`).getUTCDay()
    : new Date().getDay();

  const todayHabits = (habitsData?.habits ?? []).filter(
    (h) =>
      Boolean(h.unit) &&
      (h.cadenceType === "daily" ||
        h.cadenceType === "times_per_week" ||
        (h.cadenceType === "selected_days" &&
          (h.cadenceConfig.weekdays ?? []).includes(todayWeekday))) &&
      (h.scheduledToday ||
        (habitsData && h.activeFrom > habitsData.todayDateKey)),
  );
  const isPreStartPreview =
    (habitsData?.habits ?? []).every(
      (h) => habitsData && h.activeFrom > habitsData.todayDateKey,
    ) && todayHabits.length > 0;

  const todayBlocks = (plannerData?.scheduledBlocks ?? []).filter(
    (b) => b.localDateKey === plannerData?.todayDateKey,
  );

  // Weekly Goal Scorecard: group measurable daily & weekly habits by parent goal
  const weeklyGoalCards = data.goals
    .filter((g) => g.status === "active")
    .map((goal) => {
      const goalHabits = (habitsData?.habits ?? []).filter(
        (h) =>
          h.goalId === goal.id &&
          Boolean(h.unit) &&
          h.cadenceType !== "custom",
      );
      return { goal, habits: goalHabits };
    })
    .filter((entry) => entry.habits.length > 0);

  const monthlyHabits = (habitsData?.habits ?? []).filter(
    (h) => h.cadenceType === "custom",
  );

  const handleHabitCheckIn = (habitId: string, status: OccurrenceStatus) => {
    if (!habitsData) return;
    setCheckInError(null);
    startTransition(async () => {
      const res = await logHabitOccurrenceAction(
        habitId,
        habitsData.todayDateKey,
        status,
      );
      if (!res.ok && res.error) {
        setCheckInError(res.error);
      }
    });
  };

  const handleActivateEarly = () => {
    setCheckInError(null);
    startTransition(async () => {
      const res = await activateUpcomingHabitsAction();
      if (!res.ok && res.error) {
        setCheckInError(res.error);
      }
    });
  };

  const handleToggleBlock = (block: PlannerTaskItem) => {
    const isDone = block.status === "completed";
    startTransition(async () => {
      await setTaskStatusAction(
        block.id,
        isDone ? "planned" : "completed",
        block.goalId,
      );
    });
  };

  const handleToggleTaskStatus = (task: TaskRecord) => {
    const isDone = task.status === "completed";
    startTransition(async () => {
      await setTaskStatusAction(
        task.id,
        isDone ? "inbox" : "completed",
        task.goalId,
      );
    });
  };

  const handleDeleteTask = (task: TaskRecord) => {
    startTransition(async () => {
      await deleteTaskAction(task.id, task.goalId);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {todayHabits.length} TARGETS TODAY · {activeCount} YEARLY GOALS ·{" "}
            {completedCount} COMPLETED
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

      {/* 3-Horizon Switcher: Today | This Week | Yearly Goals */}
      <div
        role="tablist"
        aria-label="Goal time horizon"
        className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
      >
        {(
          [
            ["today", "Today"],
            ["week", "This Week"],
            ["yearly", "Yearly Goals"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={horizon === key}
            onClick={() => setHorizon(key)}
            className={`rounded-[var(--radius-sm)] px-4 py-1.5 text-xs font-medium transition-colors ${
              horizon === key
                ? "bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Collapsible Creation Forms */}
      {showVisionForm ? <VisionCreationCard /> : null}
      {showDomainForm ? (
        <DomainCreationCard onClose={() => setShowDomainForm(false)} />
      ) : null}
      {showGoalForm && data.domains.length > 0 ? (
        <GoalCreationCard
          domains={data.domains}
          visions={data.visions}
          activeVisionId={activeVision?.id}
          onClose={() => setShowGoalForm(false)}
        />
      ) : null}

      {/* Horizon Views */}
      {horizon === "today" ? (
        <GoalsTodayTab
          todayDateKey={habitsData?.todayDateKey}
          todayHabits={todayHabits}
          todayBlocks={todayBlocks}
          reminders={reminders}
          goalTitleMap={goalTitleMap}
          isPreStartPreview={isPreStartPreview}
          isMutating={isMutating}
          checkInError={checkInError}
          onHabitCheckIn={handleHabitCheckIn}
          onActivateEarly={handleActivateEarly}
          onToggleBlock={handleToggleBlock}
        />
      ) : null}

      {horizon === "week" ? (
        <GoalsWeekTab
          weeklyGoalCards={weeklyGoalCards}
          scheduledBlocks={plannerData?.scheduledBlocks ?? []}
          monthlyHabits={monthlyHabits}
          isMutating={isMutating}
          onHabitCheckIn={handleHabitCheckIn}
        />
      ) : null}

      {horizon === "yearly" ? (
        <GoalsYearlyTab
          data={data}
          selectedStatus={selectedStatus}
          selectedGoalId={selectedGoalId}
          isMutating={isMutating}
          onSelectStatus={setSelectedStatus}
          onSelectGoal={setSelectedGoalId}
          onOpenDomainForm={() => setShowDomainForm(true)}
          onToggleTaskStatus={handleToggleTaskStatus}
          onDeleteTask={handleDeleteTask}
        />
      ) : null}
    </div>
  );
}
