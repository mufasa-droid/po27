import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface UserSettingsData {
  displayName: string;
  timezone: string;
  weekStartsOn: "monday" | "sunday" | "saturday";
  planningDayStart: string;
  planningDayEnd: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  aiEnabled: boolean;
}

export async function getUserSettings(
  userId: string,
): Promise<UserSettingsData> {
  const supabase = await createSupabaseServerClient();

  const [profileRes, prefsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  return {
    displayName: profileRes.data?.display_name ?? "",
    timezone: profileRes.data?.timezone ?? "Africa/Lagos",
    weekStartsOn: (profileRes.data?.week_starts_on ?? "monday") as
      | "monday"
      | "sunday"
      | "saturday",
    planningDayStart:
      (prefsRes.data?.planning_day_start as string | undefined)?.slice(0, 5) ??
      "06:00",
    planningDayEnd:
      (prefsRes.data?.planning_day_end as string | undefined)?.slice(0, 5) ??
      "22:00",
    quietHoursStart:
      (prefsRes.data?.quiet_hours_start as string | undefined)?.slice(0, 5) ??
      "22:00",
    quietHoursEnd:
      (prefsRes.data?.quiet_hours_end as string | undefined)?.slice(0, 5) ??
      "06:00",
    aiEnabled: prefsRes.data?.ai_enabled ?? false,
  };
}

export async function updateUserSettings(
  userId: string,
  input: UserSettingsData,
): Promise<void> {
  const supabase = await createSupabaseServerClient();

  const [profileErr, prefsErr] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        display_name: input.displayName,
        timezone: input.timezone,
        week_starts_on: input.weekStartsOn,
      })
      .eq("id", userId)
      .then((r) => r.error),
    supabase
      .from("user_preferences")
      .update({
        planning_day_start: input.planningDayStart,
        planning_day_end: input.planningDayEnd,
        quiet_hours_start: input.quietHoursStart,
        quiet_hours_end: input.quietHoursEnd,
        ai_enabled: input.aiEnabled,
      })
      .eq("user_id", userId)
      .then((r) => r.error),
  ]);

  if (profileErr) throw new Error(profileErr.message);
  if (prefsErr) throw new Error(prefsErr.message);

  await recordAuditEvent({
    userId,
    action: "settings.updated",
    entityType: "profile",
    entityId: userId,
    metadata: { timezone: input.timezone, aiEnabled: input.aiEnabled },
  });
}
