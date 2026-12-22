import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GoalDetailView } from "@/features/goals/components/goal-detail-view";
import { GoalsWorkspace } from "@/features/goals/components/goals-workspace";
import type { GoalDetailData, GoalsWorkspaceData } from "@/features/goals/types";

const mockSetGoalStatusAction = vi.fn(
  async (goalId: string, status: string) => {
    void goalId;
    void status;
    return { ok: true };
  },
);

vi.mock("@/features/goals/actions", () => ({
  createDomainAction: vi.fn(async () => ({ ok: true })),
  createVisionAction: vi.fn(async () => ({ ok: true })),
  createGoalAction: vi.fn(async () => ({ ok: true })),
  updateGoalAction: vi.fn(async () => ({ ok: true })),
  setGoalStatusAction: (goalId: string, status: string) =>
    mockSetGoalStatusAction(goalId, status),
  createMilestoneAction: vi.fn(async () => ({ ok: true })),
  setMilestoneStatusAction: vi.fn(async () => ({ ok: true })),
  deleteMilestoneAction: vi.fn(async () => ({ ok: true })),
  createTaskAction: vi.fn(async () => ({ ok: true })),
  setTaskStatusAction: vi.fn(async () => ({ ok: true })),
  deleteTaskAction: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/features/habits/actions", () => ({
  logHabitOccurrenceAction: vi.fn(async () => ({ ok: true })),
  activateUpcomingHabitsAction: vi.fn(async () => ({ ok: true })),
  updateHabitWeekdaysAction: vi.fn(async () => ({ ok: true })),
  updateHabitDetailsAction: vi.fn(async () => ({ ok: true })),
}));

const sampleWorkspace: GoalsWorkspaceData = {
  domains: [
    {
      id: "dom-1",
      name: "Technical",
      description: "Software engineering",
      colourToken: "teal",
      sortOrder: 0,
      archivedAt: null,
    },
  ],
  visions: [
    {
      id: "vis-1",
      title: "Vision 2027",
      statement: "Steady deliberate growth",
      startDate: "2026-12-01",
      targetDate: "2027-12-31",
      status: "active",
    },
  ],
  goals: [
    {
      id: "goal-1",
      domainId: "dom-1",
      domainName: "Technical",
      visionId: "vis-1",
      title: "Learn Go and build two projects",
      description: "",
      motivation: "Systems fluency",
      specificOutcome: "Ship two CLI/web projects",
      metricType: "milestone",
      targetValue: null,
      currentValue: null,
      baselineValue: null,
      unit: null,
      startDate: "2026-12-17",
      targetDate: "2027-06-30",
      status: "active",
      reviewCadence: "weekly",
      milestones: [
        {
          id: "ms-1",
          goalId: "goal-1",
          title: "Complete Go tour",
          description: "",
          dueDate: "2027-01-15",
          status: "completed",
          sortOrder: 0,
          completedAt: "2026-12-17T00:00:00Z",
        },
      ],
      habits: [
        {
          id: "hab-1",
          goalId: "goal-1",
          title: "Go study & coding (3-5h/week)",
          cadenceType: "times_per_week",
          targetPerPeriod: 3,
          unit: "hours",
        },
      ],
      progress: {
        source: "milestones",
        percent: 100,
        summary: "1 of 1 milestones completed",
      },
    },
  ],
  tasks: [
    {
      id: "task-1",
      goalId: "goal-1",
      milestoneId: "ms-1",
      title: "Read Go concurrency chapter",
      description: "",
      status: "inbox",
      priority: "medium",
      estimatedMinutes: 45,
      dueAt: null,
      completedAt: null,
    },
  ],
};

describe("Goals UI", () => {
  it("renders Plan and Yearly Goals views and done-for-today state", () => {
    const { rerender } = render(
      <GoalsWorkspace
        data={sampleWorkspace}
        habitsData={{
          timeZone: "Africa/Lagos",
          todayDateKey: "2026-12-19",
          weekDateKeys: ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"],
          kpis: {
            doneTodayCount: 0,
            scheduledTodayCount: 1,
            longestStreakDays: 0,
            longestStreakHabitTitle: null,
            consistency30dPercent: null,
          },
          heatmap12w: [],
          goals: [],
          habits: [
            {
              id: "hab-1",
              goalId: "goal-1",
              title: "Daily Quran memorisation (20-30 minutes)",
              description: "",
              cadenceType: "daily",
              cadenceConfig: {},
              targetPerPeriod: 1,
              unit: "minutes",
              activeFrom: "2026-12-01",
              activeUntil: null,
              scheduledToday: true,
              todayStatus: null,
              weekStatuses: {},
              streakDays: 0,
              adherence7d: {
                eligibleCount: 7,
                completedCount: 0,
                partialCount: 0,
                skippedCount: 0,
                adherencePercent: 0,
                denominatorLabel: "0 of 7",
              },
              adherence30d: {
                eligibleCount: 7,
                completedCount: 0,
                partialCount: 0,
                skippedCount: 0,
                adherencePercent: 0,
                denominatorLabel: "0 of 7",
              },
            },
          ],
        }}
      />,
    );

    // Default tab: Plan (Today open, Weekly Schedule collapsed by default)
    expect(
      screen.getByText("Daily Quran memorisation (20-30 minutes)"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Show weekly schedule/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Edit Daily Quran memorisation (20-30 minutes)",
      }),
    ).toBeInTheDocument();

    // Completed state collapses cleanly to "All set for ..."
    rerender(
      <GoalsWorkspace
        data={sampleWorkspace}
        habitsData={{
          timeZone: "Africa/Lagos",
          todayDateKey: "2026-12-19",
          weekDateKeys: ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"],
          kpis: {
            doneTodayCount: 1,
            scheduledTodayCount: 1,
            longestStreakDays: 1,
            longestStreakHabitTitle: "Daily Quran memorisation (20-30 minutes)",
            consistency30dPercent: 100,
          },
          heatmap12w: [],
          goals: [],
          habits: [
            {
              id: "hab-1",
              goalId: "goal-1",
              title: "Daily Quran memorisation (20-30 minutes)",
              description: "",
              cadenceType: "daily",
              cadenceConfig: {},
              targetPerPeriod: 1,
              unit: "minutes",
              activeFrom: "2026-12-01",
              activeUntil: null,
              scheduledToday: true,
              todayStatus: "completed",
              weekStatuses: { "2026-12-19": "completed" },
              streakDays: 1,
              adherence7d: {
                eligibleCount: 7,
                completedCount: 1,
                partialCount: 0,
                skippedCount: 0,
                adherencePercent: 14,
                denominatorLabel: "1 of 7",
              },
              adherence30d: {
                eligibleCount: 7,
                completedCount: 1,
                partialCount: 0,
                skippedCount: 0,
                adherencePercent: 14,
                denominatorLabel: "1 of 7",
              },
            },
          ],
        }}
      />,
    );
    expect(screen.getByText(/All set for/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit check-ins" }),
    ).toBeInTheDocument();

    // Switch to Yearly Goals
    fireEvent.click(screen.getByRole("tab", { name: "Yearly Goals" }));
    expect(screen.getByText("Vision 2027")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Learn Go and build two projects",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("✓ Specific")).toBeInTheDocument();
    expect(
      screen.getAllByText("Read Go concurrency chapter"),
    ).toHaveLength(2);
  });

  it("triggers lifecycle actions on GoalDetailView", async () => {
    const detailData: GoalDetailData = {
      goal: sampleWorkspace.goals[0]!,
      domains: sampleWorkspace.domains,
      visions: sampleWorkspace.visions,
      tasks: sampleWorkspace.tasks,
      auditEvents: [],
    };

    render(<GoalDetailView data={detailData} />);

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    await waitFor(() => {
      expect(mockSetGoalStatusAction).toHaveBeenCalledWith("goal-1", "paused");
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Mark Completed" }),
      ).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Mark Completed" }));
    await waitFor(() => {
      expect(mockSetGoalStatusAction).toHaveBeenCalledWith(
        "goal-1",
        "completed",
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Archive" }),
      ).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    await waitFor(() => {
      expect(mockSetGoalStatusAction).toHaveBeenCalledWith(
        "goal-1",
        "archived",
      );
    });
  });
});
