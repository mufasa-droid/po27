import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { PlannerWorkspace } from "@/features/planning/components/planner-workspace";
import { getPlannerWorkspaceData } from "@/features/planning/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function PlannerPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="Planner"
        description="Schedule realistic daily and weekly time blocks without double-booking."
        phaseLabel="Phase 4"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local and apply Phase 4 migrations to persist time blocks."
        plannedCapabilities={[
          "Day and week schedule views with realistic daily capacity",
          "Double-booking prevention and rescheduling audit history",
          "Timezone-aware recurring task occurrences",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getPlannerWorkspaceData(user.id);

  return <PlannerWorkspace data={data} />;
}
