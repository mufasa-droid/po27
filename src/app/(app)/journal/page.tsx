import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function JournalPage() {
  return (
    <ModulePlaceholder
      title="Journal"
      description="Private daily, weekly, and monthly reflections—excluded from AI context by default."
      phaseLabel="Phase 5"
      emptyTitle="Reflections and journal arrive in Phase 5"
      emptyDescription="Journal entries will be private by default, protected by Row Level Security, and excluded from AI analysis unless you explicitly opt in."
      plannedCapabilities={[
        "Daily reflection, weekly review, and monthly review templates",
        "AI context permission visibly off by default",
        "Export and deletion controls for all personal entries",
      ]}
    />
  );
}
