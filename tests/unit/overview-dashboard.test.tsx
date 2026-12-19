import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveOverviewDashboard } from "@/features/overview/live-overview-dashboard";
import {
  computeLifeBalanceSummary,
  computeWeeklyCompletionSeries,
} from "@/features/overview/metrics";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";

vi.mock("@/features/goals/actions", () => ({
  setTaskStatusAction: vi.fn(async () => ({ ok: true })),
}));

describe("OverviewDashboard (Phase 1 sample preview)", () => {
  it("labels sample preview data clearly and renders core sections", () => {
    render(<OverviewDashboard />);

    expect(screen.getByRole("note")).toHaveTextContent(/static placeholders/i);
    expect(screen.getByText(/Sample Preview · Phase 1/i)).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /today's plan \(sample\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /habit check-in \(sample\)/i }),
    ).toBeInTheDocument();
  });
});

describe("LiveOverviewDashboard & metrics", () => {
  it("computes 12-week completion series and life balance without fabricating missing data", () => {
    const series = computeWeeklyCompletionSeries(
      [
        { localDateKey: "2026-12-19", status: "completed" },
        { localDateKey: "2026-12-19", status: "planned" },
      ],
      "2026-12-19",
      12,
    );
    expect(series).toHaveLength(12);
    expect(series[11]?.completionPercent).toBe(50);
    expect(series[0]?.completionPercent).toBeNull();

    const emptyBalance = computeLifeBalanceSummary(
      [{ id: "d1", name: "Spiritual" }],
      [{ domainId: "d1", progressPercent: null }],
    );
    expect(emptyBalance.hasMeasuredData).toBe(false);
    expect(emptyBalance.strongestDomain).toBeNull();
  });

  it("renders redesigned 4 KPI cards, charts, Today's Plan, and Coach Insights", () => {
    render(
      <LiveOverviewDashboard
        data={{
          greeting: "Good afternoon, Mustapha",
          formattedDate: "SATURDAY, 19 DECEMBER",
          timeZone: "Africa/Lagos",
          todayDateKey: "2026-12-19",
          kpis: {
            momentumScore: 78,
            activeGoalsCount: 12,
            totalGoalsCount: 12,
            habitConsistencyPercent: 86,
            focusHours7d: 14.5,
          },
          weeklyCompletion: [
            {
              weekLabel: "12-13",
              plannedCount: 4,
              completedCount: 3,
              completionPercent: 75,
            },
          ],
          lifeBalance: {
            hasMeasuredData: true,
            axes: [
              { domainId: "d1", domainName: "Spiritual", score: 80 },
              { domainId: "d2", domainName: "Technical", score: 60 },
              { domainId: "d3", domainName: "Speaking", score: 30 },
            ],
            strongestDomain: "Spiritual",
            weakestDomain: "Speaking",
          },
          todayBlocks: [
            {
              id: "t1",
              goalId: "g1",
              title: "Quran review and new lines",
              status: "completed",
              startTimeLabel: "06:00",
            },
          ],
          latestCoachNote: {
            title: "Move practice to Saturday 10:00",
            explanation: "Public speaking is two sessions behind.",
            status: "pending",
          },
        }}
      />,
    );

    expect(screen.getByText("Good afternoon, Mustapha")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "New reflection" }),
    ).toBeInTheDocument();
    expect(screen.getByText("78")).toBeInTheDocument();
    expect(screen.getByText("12 / 12")).toBeInTheDocument();
    expect(screen.getByText("86%")).toBeInTheDocument();
    expect(screen.getByText("14.5h")).toBeInTheDocument();
    expect(
      screen.getByText("Quran review and new lines"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Move practice to Saturday 10:00"),
    ).toBeInTheDocument();
  });
});
