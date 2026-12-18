"use client";

import { useActionState, useState, useTransition } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  revokePushSubscriptionsAction,
  updateChannelPreferenceAction,
} from "@/features/notifications/channels-actions";
import type { NotificationChannelsState } from "@/features/notifications/channels-service";

const initialChannelState = { ok: true } as { ok: boolean; error?: string };

const deliveryTone: Record<string, BadgeTone> = {
  sent: "success",
  delivered: "success",
  queued: "accent",
  skipped_quiet_hours: "neutral",
  opted_out: "neutral",
  failed: "warning",
  dead_letter: "danger",
};

export function NotificationChannelsPanel({
  channelsState,
  vapidPublicKey,
}: {
  channelsState: NotificationChannelsState;
  vapidPublicKey?: string;
}) {
  const [emailActionState, emailFormAction, emailPending] = useActionState(
    updateChannelPreferenceAction,
    initialChannelState,
  );
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [isPushPending, startPushTransition] = useTransition();

  const emailPref = channelsState.preferences.find(
    (p) => p.channel === "email",
  );
  const pushPref = channelsState.preferences.find(
    (p) => p.channel === "web_push",
  );

  const handleEnableWebPush = () => {
    setPushMessage(null);
    startPushTransition(async () => {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setPushMessage("Web Push is not supported in this browser.");
        return;
      }

      if (!vapidPublicKey) {
        setPushMessage(
          "WEB_PUSH_PUBLIC_KEY is not configured yet. Web Push remains in dry-run mode until VAPID keys are approved.",
        );
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushMessage("Push permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidPublicKey,
      });

      const res = await fetch("/api/notifications/push-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      setPushMessage(
        res.ok
          ? "Web Push subscription registered."
          : "Unable to save Web Push subscription.",
      );
    });
  };

  const handleRevokeWebPush = () => {
    setPushMessage(null);
    startPushTransition(async () => {
      await revokePushSubscriptionsAction();
      setPushMessage("Web Push subscriptions revoked.");
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>
            Each channel is opt-in and respects your quiet hours. External providers stay in dry-run mode until credentials are approved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Web Push */}
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Web Push (PWA)
                </p>
                <Badge tone={pushPref?.enabled ? "success" : "neutral"}>
                  {pushPref?.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Active subscriptions: {channelsState.activePushSubscriptions}
              </p>
              {pushMessage ? (
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {pushMessage}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={isPushPending}
                onClick={handleEnableWebPush}
              >
                Enable Web Push
              </Button>
              {channelsState.activePushSubscriptions > 0 || pushPref?.enabled ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isPushPending}
                  onClick={handleRevokeWebPush}
                >
                  Revoke
                </Button>
              ) : null}
            </div>
          </div>

          {/* Email */}
          <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Email Reminders
              </p>
              <Badge tone={emailPref?.enabled ? "success" : "neutral"}>
                {emailPref?.enabled ? "Opted in" : "Disabled"}
              </Badge>
            </div>

            {emailActionState.error ? (
              <p
                role="alert"
                className="text-xs text-[var(--status-danger-fg)]"
              >
                {emailActionState.error}
              </p>
            ) : null}

            <form
              action={emailFormAction}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input type="hidden" name="channel" value="email" />
              <input
                type="hidden"
                name="enabled"
                value={emailPref?.enabled ? "false" : "true"}
              />
              <input
                name="destinationReference"
                type="email"
                aria-label="Email reminder address"
                defaultValue={emailPref?.destinationReference ?? ""}
                placeholder="you@example.com"
                className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
              />
              <Button type="submit" size="sm" variant="outline" disabled={emailPending}>
                {emailPref?.enabled ? "Disable Email" : "Opt In Email"}
              </Button>
            </form>
          </div>

          {/* WhatsApp (Disabled by policy until approved) */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                WhatsApp
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Disabled pending approved WhatsApp Business provider, opt-in, and policy review.
              </p>
            </div>
            <Badge tone="neutral">Disabled</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Delivery Status Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Delivery Status</CardTitle>
          <CardDescription>
            Recent channel attempts, retries, quiet-hour skips, and dead-letter events.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {channelsState.deliveries.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No external channel deliveries recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {channelsState.deliveries.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-[var(--text-primary)]">
                      {d.channel}
                    </span>
                    <Badge tone={deliveryTone[d.status] ?? "neutral"}>
                      {d.status}
                    </Badge>
                    {d.lastErrorCode ? (
                      <span className="font-mono text-[var(--text-muted)]">
                        {d.lastErrorCode}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono text-[var(--text-muted)]">
                    attempts: {d.attemptCount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
