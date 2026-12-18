import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function PlannerPage() {
  return (
    <ModulePlaceholder
      title="Planner"
      description="Schedule realistic daily and weekly time blocks without double-booking."
      phaseLabel="Phase 4"
      emptyTitle="Day and week planner arrives in Phase 4"
      emptyDescription="Task inbox, timezone-aware time blocks, and daily capacity indicators will be wired to persisted tasks in Phase 4."
      plannedCapabilities={[
        "Day and week schedule views with realistic daily capacity",
        "Unscheduled task inbox and backlog management",
        "Double-booking prevention and rescheduling audit history",
        "Timezone-aware recurring task occurrences",
      ]}
    />
  );
}
