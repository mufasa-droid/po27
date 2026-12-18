import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { HabitsWorkspace } from "@/features/habits/components/habits-workspace";
import { getHabitsWorkspaceData } from "@/features/habits/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function HabitsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="Habits"
        description="Track recurring routines with rest days and non-shaming consistency metrics."
        phaseLabel="Phase 4"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local and apply Phase 4 migrations to track habits."
        plannedCapabilities={[
          "Daily, selected weekdays, weekly target, and custom cadences",
          "Completed, partial, skipped, and not-applicable states",
          "Consistency calculated only from eligible scheduled occurrences",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getHabitsWorkspaceData(user.id);

  return <HabitsWorkspace data={data} />;
}
