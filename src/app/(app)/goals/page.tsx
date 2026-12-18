import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { GoalsWorkspace } from "@/features/goals/components/goals-workspace";
import { getGoalsWorkspaceData } from "@/features/goals/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function GoalsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="My Goals"
        description="Organise life domains, visions, SMART goals, milestones, and your task inbox."
        phaseLabel="Phase 3"
        emptyTitle="Supabase is not configured"
        emptyDescription="Add your Supabase URL and keys to .env.local and apply migrations to persist goals and tasks."
        plannedCapabilities={[
          "Life domains and reusable vision programmes",
          "SMART goal lifecycle (draft, active, paused, completed, archived)",
          "Milestones and task inbox linked to goals",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getGoalsWorkspaceData(user.id);

  return <GoalsWorkspace data={data} />;
}
