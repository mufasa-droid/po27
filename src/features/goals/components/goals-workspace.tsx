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
  updateHabitDetailsAction,
  updateHabitWeekdaysAction,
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
import { GoalsPlanTab } from "./goals-plan-tab";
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
  const [horizon, setHorizon] = useState<HorizonTab>("plan");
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

  // Strictly concrete measurable goal habits (`unit` present)
  const measurableHabits = (habitsData?.habits ?? []).filter((h) =>
    Boolean(h.unit),
  );

  // Today: ONLY daily habits + selected_days habits scheduled for today's weekday
  const dueTodayHabits = measurableHabits.filter(
    (h) =>
      (h.cadenceType === "daily" ||
        (h.cadenceType === "selected_days" &&
          (h.cadenceConfig.weekdays ?? []).includes(todayWeekday))) &&
      (h.scheduledToday ||
        (habitsData && h.activeFrom > habitsData.todayDateKey)),
  );

  // Weekly board: habits explicitly assigned to weekdays (`selected_days`)
  const scheduledWeekHabits = measurableHabits.filter(
    (h) => h.cadenceType === "selected_days",
  );

  // Any remaining floating `times_per_week` habits (before running schedule SQL)
  const unscheduledWeeklyHabits = measurableHabits.filter(
    (h) => h.cadenceType === "times_per_week",
  );

  const monthlyHabits = (habitsData?.habits ?? []).filter(
    (h) => h.cadenceType === "custom",
  );

  const isPreStartPreview =
    (habitsData?.habits ?? []).every(
      (h) => habitsData && h.activeFrom > habitsData.todayDateKey,
    ) && dueTodayHabits.length > 0;

  const todayBlocks = (plannerData?.scheduledBlocks ?? []).filter(
    (b) => b.localDateKey === plannerData?.todayDateKey,
  );

  const weekDateKeys =
    plannerData?.weekDateKeys ?? habitsData?.weekDateKeys ?? [];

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

  const handleUpdateHabitWeekdays = (habitId: string, weekdays: number[]) => {
    setCheckInError(null);
    startTransition(async () => {
      const res = await updateHabitWeekdaysAction(habitId, weekdays);
      if (!res.ok && res.error) {
        setCheckInError(res.error);
      }
    });
  };

  const handleUpdateHabitDetails = (
    habitId: string,
    title: string,
    description: string,
  ) => {
    setCheckInError(null);
    startTransition(async () => {
      const res = await updateHabitDetailsAction(habitId, title, description);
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
            {dueTodayHabits.length} DUE TODAY · {activeCount} YEARLY GOALS
            {completedCount > 0 ? ` · ${completedCount} COMPLETED` : ""}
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
            variant="outline"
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

      {/* 2-Tab Switcher: Plan | Yearly Goals */}
      <div
        role="tablist"
        aria-label="Goals view"
        className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
      >
        {(
          [
            ["plan", "Plan"],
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

      {/* Unified Plan View: Today + 7-Day Week Board */}
      {horizon === "plan" ? (
        <GoalsPlanTab
          todayDateKey={habitsData?.todayDateKey}
          todayWeekday={todayWeekday}
          weekDateKeys={weekDateKeys}
          dueTodayHabits={dueTodayHabits}
          scheduledWeekHabits={scheduledWeekHabits}
          unscheduledWeeklyHabits={unscheduledWeeklyHabits}
          monthlyHabits={monthlyHabits}
          todayBlocks={todayBlocks}
          weekBlocks={plannerData?.scheduledBlocks ?? []}
          reminders={reminders}
          goalTitleMap={goalTitleMap}
          isPreStartPreview={isPreStartPreview}
          isMutating={isMutating}
          checkInError={checkInError}
          onHabitCheckIn={handleHabitCheckIn}
          onUpdateHabitWeekdays={handleUpdateHabitWeekdays}
          onUpdateHabitDetails={handleUpdateHabitDetails}
          onActivateEarly={handleActivateEarly}
          onToggleBlock={handleToggleBlock}
        />
      ) : null}

      {/* Yearly Goals & Task Inbox */}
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
