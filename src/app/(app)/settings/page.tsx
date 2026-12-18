import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { getNotificationChannelsState } from "@/features/notifications/channels-service";
import { NotificationChannelsPanel } from "@/features/notifications/components/notification-channels-panel";
import { SettingsWorkspace } from "@/features/settings/components/settings-workspace";
import { getUserSettings } from "@/features/settings/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="Settings"
        description="Manage timezone, planning hours, notification channels, AI opt-in, and data export."
        phaseLabel="Phase 2 & Phase 7"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local to manage profile settings, notification channels, and data export."
        plannedCapabilities={[
          "Display name, IANA timezone, and week-start preferences",
          "Daily planning window and quiet hours configuration",
          "Opt-in Web Push & Email channels with delivery status",
          "Full JSON account data export",
        ]}
      />
    );
  }

  const { user } = await requireAuthenticatedUser();
  const [settings, channelsState] = await Promise.all([
    getUserSettings(user.id),
    getNotificationChannelsState(user.id).catch(() => ({
      preferences: [],
      activePushSubscriptions: 0,
      deliveries: [],
    })),
  ]);

  return (
    <div className="space-y-6">
      <SettingsWorkspace initialSettings={settings} />
      <NotificationChannelsPanel
        channelsState={channelsState}
        vapidPublicKey={process.env.WEB_PUSH_PUBLIC_KEY || undefined}
      />
    </div>
  );
}
