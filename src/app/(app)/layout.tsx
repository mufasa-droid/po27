import type { ReactNode } from "react";
import { AppShell, type ShellNotification } from "@/components/layout/app-shell";
import {
  decideRecommendationAction,
  loadCoachWorkspaceAction,
  runCoachAnalysisAction,
} from "@/features/ai-coach/actions";
import { LazyCoachPanel } from "@/features/ai-coach/components/lazy-coach-panel";
import { signOutAction } from "@/features/auth/actions";
import { markNotificationReadAction } from "@/features/notifications/actions";
import { listInAppNotifications } from "@/features/notifications/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { logEvent } from "@/lib/logging/logger";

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
    } catch (err) {
      logEvent("error", "layout.notifications_fetch_failed", {
        metadata: {
          userId: user.id,
          reason: err instanceof Error ? err.message : "unknown",
        },
      });
      notifications = [];
    }

    return (
      <AppShell
        authEnabled
        userEmail={user.email ?? null}
        signOutAction={signOutAction}
        notifications={notifications}
        markNotificationReadAction={markNotificationReadAction}
        assistantPanel={
          <LazyCoachPanel
            loadCoachWorkspaceAction={loadCoachWorkspaceAction}
            runCoachAnalysisAction={runCoachAnalysisAction}
            decideRecommendationAction={decideRecommendationAction}
          />
        }
      >
        {children}
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
