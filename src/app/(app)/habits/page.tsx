import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function HabitsPage() {
  return (
    <ModulePlaceholder
      title="Habits"
      description="Track recurring routines with rest days and non-shaming consistency metrics."
      phaseLabel="Phase 4"
      emptyTitle="Habit engine arrives in Phase 4"
      emptyDescription="Scheduled habit occurrences, partial/skipped/rest states, and accurate adherence denominators will be implemented in Phase 4."
      plannedCapabilities={[
        "Daily, selected weekdays, weekly target, and custom cadences",
        "Completed, partial, skipped, and not-applicable states",
        "Consistency calculated only from eligible scheduled occurrences",
        "Idempotent occurrence generation across timezones",
      ]}
    />
  );
}
