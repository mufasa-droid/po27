"use client";

import { useActionState } from "react";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  updateSettingsAction,
  type SettingsActionResult,
} from "@/features/settings/actions";
import { deleteAccountAction } from "@/features/settings/delete-account-action";
import type { UserSettingsData } from "@/features/settings/service";

const initialState: SettingsActionResult = { ok: true };

export function SettingsWorkspace({
  initialSettings,
}: {
  initialSettings: UserSettingsData;
}) {
  const [state, formAction, isPending] = useActionState(
    updateSettingsAction,
    initialState,
  );
  const [deleteState, deleteFormAction, deletePending] = useActionState(
    deleteAccountAction,
    {},
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account & Preferences"
        title="Settings"
        description="Configure your IANA timezone, planning hours, AI opt-in, and export your data."
      />

      <Card>
        <CardHeader>
          <CardTitle>Profile & Scheduling Preferences</CardTitle>
          <CardDescription>
            Timestamps are stored in UTC and displayed using your IANA timezone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.error ? (
            <p
              role="alert"
              className="mb-3 text-xs text-[var(--status-danger-fg)]"
            >
              {state.error}
            </p>
          ) : null}
          {state.saved ? (
            <p
              role="status"
              className="mb-3 text-xs text-[var(--status-success-fg)]"
            >
              Settings saved.
            </p>
          ) : null}

          <form
            action={formAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div className="space-y-1">
              <label htmlFor="set-name" className="block text-xs font-medium">
                Display Name
              </label>
              <input
                id="set-name"
                name="displayName"
                defaultValue={initialSettings.displayName}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-tz" className="block text-xs font-medium">
                IANA Timezone
              </label>
              <input
                id="set-tz"
                name="timezone"
                required
                defaultValue={initialSettings.timezone}
                placeholder="Africa/Lagos"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-week" className="block text-xs font-medium">
                Week Starts On
              </label>
              <select
                id="set-week"
                name="weekStartsOn"
                defaultValue={initialSettings.weekStartsOn}
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
                <option value="saturday">Saturday</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="set-plan-start"
                  className="block text-xs font-medium"
                >
                  Day Start
                </label>
                <input
                  id="set-plan-start"
                  name="planningDayStart"
                  type="time"
                  defaultValue={initialSettings.planningDayStart}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="set-plan-end"
                  className="block text-xs font-medium"
                >
                  Day End
                </label>
                <input
                  id="set-plan-end"
                  name="planningDayEnd"
                  type="time"
                  defaultValue={initialSettings.planningDayEnd}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="set-quiet-start"
                  className="block text-xs font-medium"
                >
                  Quiet Hours Start
                </label>
                <input
                  id="set-quiet-start"
                  name="quietHoursStart"
                  type="time"
                  defaultValue={initialSettings.quietHoursStart}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="set-quiet-end"
                  className="block text-xs font-medium"
                >
                  Quiet Hours End
                </label>
                <input
                  id="set-quiet-end"
                  name="quietHoursEnd"
                  type="time"
                  defaultValue={initialSettings.quietHoursEnd}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  name="aiEnabled"
                  defaultChecked={initialSettings.aiEnabled}
                />
                Enable AI Coach features when available (Phase 6)
              </label>
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending ? "Saving…" : "Save Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Your Data</CardTitle>
          <CardDescription>
            Download a complete JSON archive of your profile, goals, milestones, tasks, habits, activity logs, reflections, and notifications.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a
            href="/api/export"
            download
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export All Data (JSON)
          </a>
        </CardContent>
      </Card>

      <Card className="border-[var(--status-danger-border)]">
        <CardHeader>
          <CardTitle className="text-[var(--status-danger-fg)]">
            Delete Account
          </CardTitle>
          <CardDescription>
            Permanently deletes your account and all associated goals, tasks, habits, and reflections. Export your data first.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {deleteState.error ? (
            <p
              role="alert"
              className="text-xs text-[var(--status-danger-fg)]"
            >
              {deleteState.error}
            </p>
          ) : null}
          <form
            action={deleteFormAction}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <input
              name="confirmation"
              aria-label="Type DELETE MY ACCOUNT to confirm"
              placeholder='Type "DELETE MY ACCOUNT"'
              className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={deletePending}
              className="border-[var(--status-danger-border)] text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
            >
              {deletePending ? "Deleting…" : "Delete Account"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
