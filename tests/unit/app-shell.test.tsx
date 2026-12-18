import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/app-shell";
import { PRIMARY_NAV_ITEMS } from "@/lib/navigation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("AppShell", () => {
  it("renders skip link, primary navigation items, and active route state", () => {
    render(
      <AppShell>
        <div>Dashboard body</div>
      </AppShell>,
    );

    expect(
      screen.getByRole("link", { name: /skip to content/i }),
    ).toHaveAttribute("href", "#main-content");

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    for (const item of PRIMARY_NAV_ITEMS) {
      expect(primaryNav).toHaveTextContent(item.label);
    }

    const overviewLinks = screen.getAllByRole("link", { name: "Overview" });
    expect(overviewLinks[0]).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("main")).toHaveTextContent("Dashboard body");
  });

  it("opens and closes the mobile navigation drawer with button and Escape", () => {
    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const toggleButton = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleButton);
    expect(
      screen.getByRole("dialog", { name: /navigation menu/i }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /navigation menu/i }),
    ).not.toBeInTheDocument();
  });
});
