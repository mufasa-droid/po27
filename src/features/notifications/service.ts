import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface InAppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  scheduledAt: string;
  readAt: string | null;
  status: string;
  createdAt: string;
}

/**
 * Creates an in-app notification idempotently using deduplication_key.
 */
export async function createInAppReminder(
  userId: string,
  input: {
    type: string;
    title: string;
    body: string;
    scheduledAtIso: string;
    deduplicationKey: string;
    payload?: Record<string, string | number | boolean | null>;
  },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("notifications").upsert(
    {
      user_id: userId,
      type: input.type,
      title: input.title,
      body: input.body,
      payload: input.payload ?? {},
      scheduled_at: input.scheduledAtIso,
      sent_at: new Date().toISOString(),
      status: "sent",
      deduplication_key: input.deduplicationKey,
    },
    { onConflict: "user_id,deduplication_key", ignoreDuplicates: true },
  );

  if (error) {
    throw new Error(`Failed to create reminder: ${error.message}`);
  }
}

export async function listInAppNotifications(
  userId: string,
  limit = 15,
): Promise<InAppNotification[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, scheduled_at, read_at, status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body ?? "",
    scheduledAt: row.scheduled_at,
    readAt: row.read_at,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
}
