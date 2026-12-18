import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-blocks";

describe("UI State Primitives", () => {
  it("renders EmptyState with title, description, and action", () => {
    render(
      <EmptyState
        title="No goals yet"
        description="Create your first goal to begin."
        action={<button type="button">Create goal</button>}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "No goals yet" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Create your first goal to begin."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create goal" }),
    ).toBeInTheDocument();
  });

  it("renders ErrorState with alert role and retry handler", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        description="Could not reach local state."
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not reach local state.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders Skeleton as aria-hidden", () => {
    const { container } = render(<Skeleton className="h-4 w-20" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});
