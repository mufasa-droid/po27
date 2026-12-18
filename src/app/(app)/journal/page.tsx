import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { JournalWorkspace } from "@/features/reviews/components/journal-workspace";
import { getJournalWorkspaceData } from "@/features/reviews/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function JournalPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="Journal"
        description="Private daily, weekly, and monthly reflections—excluded from AI context by default."
        phaseLabel="Phase 5"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local and apply Phase 5 migrations to save private reflections."
        plannedCapabilities={[
          "Daily reflection, weekly review, and monthly review templates",
          "AI context permission visibly off by default",
          "Manual activity logging and deletion controls",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getJournalWorkspaceData(user.id);

  return <JournalWorkspace data={data} />;
}
