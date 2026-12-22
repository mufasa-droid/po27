import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import type { NotificationChannel } from "@/lib/notifications/adapters";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ChannelPreferenceItem {
  channel: NotificationChannel;
  enabled: boolean;
  destinationReference: string | null;
  consentedAt: string | null;
}

export interface DeliveryLogItem {
  id: string;
  channel: string;
  status: string;
  attemptCount: number;
  lastErrorCode: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface NotificationChannelsState {
  preferences: ChannelPreferenceItem[];
  activePushSubscriptions: number;
  deliveries: DeliveryLogItem[];
}

const CHANNELS: readonly NotificationChannel[] = [
  "in_app",
  "web_push",
  "email",
  "whatsapp",
];

export async function getNotificationChannelsState(
  userId: string,
): Promise<NotificationChannelsState> {
  const supabase = await createSupabaseServerClient();

  const [prefsRes, subsRes, deliveriesRes] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select("channel, enabled, destination_reference, consented_at")
      .eq("user_id", userId),
    supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("revoked_at", null),
    supabase
      .from("notification_deliveries")
      .select("id, channel, status, attempt_count, last_error_code, sent_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  if (prefsRes.error) {
    throw new Error(
      `Failed to load notification preferences: ${prefsRes.error.message}`,
    );
  }
  if (subsRes.error) {
    throw new Error(
      `Failed to load push subscriptions: ${subsRes.error.message}`,
    );
  }
  if (deliveriesRes.error) {
    throw new Error(
      `Failed to load notification deliveries: ${deliveriesRes.error.message}`,
    );
  }

  const byChannel = new Map((prefsRes.data ?? []).map((p) => [p.channel, p]));

  const preferences: ChannelPreferenceItem[] = CHANNELS.map((channel) => {
    const existing = byChannel.get(channel);
    return {
      channel,
      enabled: channel === "whatsapp" ? false : (existing?.enabled ?? channel === "in_app"),
      destinationReference: existing?.destination_reference ?? null,
      consentedAt: existing?.consented_at ?? null,
    };
  });

  const deliveries: DeliveryLogItem[] = (deliveriesRes.data ?? []).map((d) => ({
    id: d.id,
    channel: d.channel,
    status: d.status,
    attemptCount: d.attempt_count,
    lastErrorCode: d.last_error_code,
    sentAt: d.sent_at,
    createdAt: d.created_at,
  }));

  return {
    preferences,
    activePushSubscriptions: subsRes.count ?? 0,
    deliveries,
  };
}

export async function updateChannelPreference(
  userId: string,
  input: {
    channel: NotificationChannel;
    enabled: boolean;
    destinationReference?: string | null;
  },
): Promise<void> {
  if (input.channel === "whatsapp" && input.enabled) {
    throw new Error(
      "WhatsApp notifications remain disabled until a provider and policy review are separately approved.",
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: userId,
      channel: input.channel,
      enabled: input.enabled,
      destination_reference: input.destinationReference ?? null,
      consented_at: input.enabled ? new Date().toISOString() : null,
    },
    { onConflict: "user_id,channel" },
  );

  if (error) {
    throw new Error(error.message);
  }

  await recordAuditEvent({
    userId,
    action: "notification_channel.updated",
    entityType: "notification_preference",
    entityId: input.channel,
    metadata: { enabled: input.enabled },
  });
}

export async function savePushSubscription(
  userId: string,
  input: {
    endpoint: string;
    p256dhKey: string;
    authKey: string;
    userAgent?: string | null;
  },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: userId,
      endpoint: input.endpoint,
      p256dh_key: input.p256dhKey,
      auth_key: input.authKey,
      user_agent: input.userAgent ?? null,
      revoked_at: null,
      last_used_at: new Date().toISOString(),
    },
    { onConflict: "user_id,endpoint" },
  );

  if (error) {
    throw new Error(error.message);
  }

  await updateChannelPreference(userId, {
    channel: "web_push",
    enabled: true,
  });
}

export async function revokeAllPushSubscriptions(userId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();

  await Promise.all([
    supabase
      .from("push_subscriptions")
      .update({ revoked_at: nowIso })
      .eq("user_id", userId)
      .is("revoked_at", null),
    updateChannelPreference(userId, {
      channel: "web_push",
      enabled: false,
    }),
  ]);
}
