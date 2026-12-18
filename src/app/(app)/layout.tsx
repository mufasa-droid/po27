import type { ReactNode } from "react";
import { AppShell, type ShellNotification } from "@/components/layout/app-shell";
import {
  decideRecommendationAction,
  runCoachAnalysisAction,
} from "@/features/ai-coach/actions";
import { CoachPanelContent } from "@/features/ai-coach/components/coach-panel-content";
import {
  getCoachWorkspaceData,
  type CoachWorkspaceData,
} from "@/features/ai-coach/service";
import { signOutAction } from "@/features/auth/actions";
import { markNotificationReadAction } from "@/features/notifications/actions";
import { listInAppNotifications } from "@/features/notifications/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const { user } = await requireAuthenticatedUser();
    let notifications: ShellNotification[] = [];
    try {
      notifications = await listInAppNotifications(user.id, 10);
    } catch {
      notifications = [];
    }

    let coachData: CoachWorkspaceData | null = null;
    try {
      coachData = await getCoachWorkspaceData(user.id);
    } catch {
      coachData = null;
    }

    return (
      <AppShell
        authEnabled
        userEmail={user.email ?? null}
        signOutAction={signOutAction}
        notifications={notifications}
        markNotificationReadAction={markNotificationReadAction}
        assistantPanel={
          coachData ? (
            <CoachPanelContent
              data={coachData}
              runCoachAnalysisAction={runCoachAnalysisAction}
              decideRecommendationAction={decideRecommendationAction}
              compact
            />
          ) : undefined
        }
      >
        {children}
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
