import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function InsightsPage() {
  return (
    <ModulePlaceholder
      title="Insights"
      description="Understand planned vs. completed activity, goal trends, and data coverage."
      phaseLabel="Phase 5"
      emptyTitle="Progress analytics arrive in Phase 5"
      emptyDescription="Charts and trend summaries will only render from real persisted records—no fabricated metrics or synthetic streaks."
      plannedCapabilities={[
        "Planned vs. completed activity comparisons",
        "Goal milestone and habit consistency trends",
        "Transparent denominators and explicit data-coverage disclosures",
        "Full export of user data",
      ]}
    />
  );
}
