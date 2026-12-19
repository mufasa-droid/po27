import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { GoalsWorkspace } from "@/features/goals/components/goals-workspace";
import { getGoalsWorkspaceData } from "@/features/goals/service";
import { getHabitsWorkspaceData } from "@/features/habits/service";
import { listInAppNotifications } from "@/features/notifications/service";
import { getPlannerWorkspaceData } from "@/features/planning/service";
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
  const [data, habitsData, plannerData, reminders] = await Promise.all([
    getGoalsWorkspaceData(user.id),
    getHabitsWorkspaceData(user.id),
    getPlannerWorkspaceData(user.id),
    listInAppNotifications(user.id, 5).catch(() => []),
  ]);

  return (
    <GoalsWorkspace
      data={data}
      habitsData={habitsData}
      plannerData={plannerData}
      reminders={reminders}
    />
  );
}
