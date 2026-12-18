import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";

describe("OverviewDashboard", () => {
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
    expect(
      screen.getByRole("heading", { name: /goal health \(sample\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /upcoming milestones/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /coach note \(sample\)/i }),
    ).toBeInTheDocument();
  });
});
