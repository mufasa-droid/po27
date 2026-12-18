import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default function SettingsPage() {
  return (
    <ModulePlaceholder
      title="Settings"
      description="Manage timezone, planning hours, reminder channels, AI consent, and data export."
      phaseLabel="Phase 2 & Phase 7"
      emptyTitle="Account & preference settings arrive in Phase 2"
      emptyDescription="Profile, IANA timezone, quiet hours, notification channels, and data export controls will be connected once authentication and persistence are active."
      plannedCapabilities={[
        "Display name, IANA timezone, and week-start preferences",
        "Daily planning window and quiet hours configuration",
        "Opt-in reminder channels (in-app, Web Push, email)",
        "AI context preferences and account data export/deletion",
      ]}
    />
  );
}
