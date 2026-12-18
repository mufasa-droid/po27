import "server-only";
import {
  DisabledWhatsAppAdapter,
  DryRunEmailAdapter,
  DryRunWebPushAdapter,
  type NotificationChannel,
  type NotificationChannelAdapter,
} from "@/lib/notifications/adapters";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeRetryDecision } from "./delivery-policy";
import { isWithinQuietHours } from "./quiet-hours";

export function getDefaultAdapters(): Record<
  Exclude<NotificationChannel, "in_app">,
  NotificationChannelAdapter
> {
  return {
    web_push: new DryRunWebPushAdapter(),
    email: new DryRunEmailAdapter(),
    whatsapp: new DisabledWhatsAppAdapter(),
  };
}

/**
 * Dispatches an existing notification across requested external channels idempotently.
 * Enforces opt-in consent, quiet hours, deduplication, retry backoff, and subscription revocation.
 */
export async function dispatchNotificationToChannels(
  userId: string,
  notificationId: string,
  channels: readonly Exclude<NotificationChannel, "in_app">[],
  adapters = getDefaultAdapters(),
): Promise<void> {
  const supabase = await createSupabaseServerClient();

  const [notifRes, profileRes, prefsRes, channelPrefsRes, subRes] =
    await Promise.all([
      supabase
        .from("notifications")
        .select("id, title, body")
        .eq("id", notificationId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("user_preferences")
        .select("quiet_hours_start, quiet_hours_end")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("notification_preferences")
        .select("channel, enabled, destination_reference, consented_at")
        .eq("user_id", userId),
      supabase
        .from("push_subscriptions")
        .select("id, endpoint, p256dh_key, auth_key")
        .eq("user_id", userId)
        .is("revoked_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  if (!notifRes.data) {
    throw new Error("Notification not found.");
  }

  const timeZone = profileRes.data?.timezone || "Africa/Lagos";
  const quietStart =
    (prefsRes.data?.quiet_hours_start as string | undefined)?.slice(0, 5) ||
    "22:00";
  const quietEnd =
    (prefsRes.data?.quiet_hours_end as string | undefined)?.slice(0, 5) ||
    "06:00";
  const prefMap = new Map(
    (channelPrefsRes.data ?? []).map((p) => [p.channel, p]),
  );

  for (const channel of channels) {
    // Check existing delivery row for idempotency
    const { data: existing } = await supabase
      .from("notification_deliveries")
      .select("id, status, attempt_count")
      .eq("notification_id", notificationId)
      .eq("channel", channel)
      .maybeSingle();

    if (existing?.status === "sent" || existing?.status === "delivered") {
      continue;
    }

    const pref = prefMap.get(channel);
    const isOptedIn =
      channel !== "whatsapp" && Boolean(pref?.enabled && pref?.consented_at);

    if (!isOptedIn) {
      await supabase.from("notification_deliveries").upsert(
        {
          user_id: userId,
          notification_id: notificationId,
          channel,
          status: "opted_out",
          last_error_code:
            channel === "whatsapp" ? "WHATSAPP_DISABLED" : "CHANNEL_OPTED_OUT",
        },
        { onConflict: "notification_id,channel" },
      );
      continue;
    }

    if (isWithinQuietHours(new Date(), quietStart, quietEnd, timeZone)) {
      await supabase.from("notification_deliveries").upsert(
        {
          user_id: userId,
          notification_id: notificationId,
          channel,
          status: "skipped_quiet_hours",
        },
        { onConflict: "notification_id,channel" },
      );
      continue;
    }

    const adapter = adapters[channel];
    const sendResult = await adapter.send({
      notificationId,
      userId,
      title: notifRes.data.title,
      body: notifRes.data.body ?? "",
      destinationReference: pref?.destination_reference ?? null,
      pushSubscription: subRes.data
        ? {
            id: subRes.data.id,
            endpoint: subRes.data.endpoint,
            p256dhKey: subRes.data.p256dh_key,
            authKey: subRes.data.auth_key,
          }
        : null,
    });

    const prevAttempts = existing?.attempt_count ?? 0;
    const decision = computeRetryDecision(prevAttempts, sendResult);

    if (
      decision.shouldRevokeSubscription &&
      channel === "web_push" &&
      subRes.data
    ) {
      await supabase
        .from("push_subscriptions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", subRes.data.id)
        .eq("user_id", userId);
    }

    await supabase.from("notification_deliveries").upsert(
      {
        user_id: userId,
        notification_id: notificationId,
        channel,
        provider_message_id: sendResult.providerMessageId ?? null,
        status: decision.status,
        attempt_count: prevAttempts + 1,
        next_retry_at: decision.nextRetryAt,
        last_error_code: sendResult.errorCode ?? null,
        sent_at: decision.status === "sent" ? new Date().toISOString() : null,
      },
      { onConflict: "notification_id,channel" },
    );
  }
}
