import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function CoachPage() {
  return (
    <ModulePlaceholder
      title="AI Coach"
      description="Evidence-backed observations and recommendations that always require your approval."
      phaseLabel="Phase 6"
      emptyTitle="AI Coach arrives in Phase 6"
      emptyDescription="No LLM provider is connected in Phase 1. In Phase 6, the coach will use server-side structured output and an explicit accept/edit/dismiss workflow."
      plannedCapabilities={[
        "On-demand coaching and scheduled weekly/monthly analyses",
        "Evidence citations, assumptions, and missing-data disclosures",
        "Explicit approval required before any goal or schedule change",
        "Strict opt-in for journal context and domain safety guardrails",
      ]}
    />
  );
}
