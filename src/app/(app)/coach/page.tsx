import { PageHeader } from "@/components/layout/page-header";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import {
  decideRecommendationAction,
  runCoachAnalysisAction,
} from "@/features/ai-coach/actions";
import { CoachPanelContent } from "@/features/ai-coach/components/coach-panel-content";
import { getCoachWorkspaceData } from "@/features/ai-coach/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function CoachPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="AI Coach"
        description="Evidence-backed observations and recommendations that always require your approval."
        phaseLabel="Phase 6"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local and apply Phase 6 migrations to use the AI Coach."
        plannedCapabilities={[
          "On-demand assistant and weekly performance analysis",
          "Explicit context allowlist excluding private reflections by default",
          "1-click Accept, Edit & Accept, or Dismiss workflow",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getCoachWorkspaceData(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Timezone: ${data.manifest.timeZone}`}
        title="AI Coach"
        description="Evidence-backed scheduling drafts, reminders, and weekly reviews—always requiring your explicit approval."
      />
      <CoachPanelContent
        data={data}
        runCoachAnalysisAction={runCoachAnalysisAction}
        decideRecommendationAction={decideRecommendationAction}
      />
    </div>
  );
}
