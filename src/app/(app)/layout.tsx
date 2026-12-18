import type { ReactNode } from "react";
import { AppShell, type ShellNotification } from "@/components/layout/app-shell";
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
      // Allow shell to render gracefully before Phase 4 migration is applied.
      notifications = [];
    }

    return (
      <AppShell
        authEnabled
        userEmail={user.email ?? null}
        signOutAction={signOutAction}
        notifications={notifications}
        markNotificationReadAction={markNotificationReadAction}
      >
        {children}
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
