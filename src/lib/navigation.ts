export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
}

/**
 * Primary navigation routes defined in docs/UX_DESIGN_SYSTEM.md.
 */
export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Overview",
    shortLabel: "Today",
    description: "Daily plan, goal health, and habit check-in",
  },
  {
    href: "/goals",
    label: "My Goals",
    shortLabel: "Goals",
    description: "Life domains, Vision 2027 goals, and milestones",
  },
  {
    href: "/planner",
    label: "Planner",
    shortLabel: "Planner",
    description: "Day/week time blocks and unscheduled inbox",
  },
  {
    href: "/habits",
    label: "Habits",
    shortLabel: "Habits",
    description: "Recurring cadences and rest-aware consistency",
  },
  {
    href: "/insights",
    label: "Insights",
    shortLabel: "Insights",
    description: "Planned vs. completed trends and data coverage",
  },
  {
    href: "/coach",
    label: "AI Coach",
    shortLabel: "Coach",
    description: "Evidence-backed recommendations with approval",
  },
  {
    href: "/journal",
    label: "Journal",
    shortLabel: "Journal",
    description: "Private reflections with opt-in AI context",
  },
  {
    href: "/settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Timezone, quiet hours, reminders, and export",
  },
] as const;
