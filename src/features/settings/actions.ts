"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { updateSettingsSchema } from "./schemas";
import { updateUserSettings } from "./service";

export interface SettingsActionResult {
  ok: boolean;
  saved?: boolean;
  error?: string;
}

export async function updateSettingsAction(
  _prev: SettingsActionResult,
  formData: FormData,
): Promise<SettingsActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = updateSettingsSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    timezone: formData.get("timezone"),
    weekStartsOn: formData.get("weekStartsOn") || "monday",
    planningDayStart: formData.get("planningDayStart") || "06:00",
    planningDayEnd: formData.get("planningDayEnd") || "22:00",
    quietHoursStart: formData.get("quietHoursStart") || "22:00",
    quietHoursEnd: formData.get("quietHoursEnd") || "06:00",
    aiEnabled: formData.get("aiEnabled") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings input.",
    };
  }

  try {
    await updateUserSettings(user.id, parsed.data);
    revalidatePath("/settings");
    revalidatePath("/planner");
    revalidatePath("/habits");
    revalidatePath("/insights");
    return { ok: true, saved: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save settings.",
    };
  }
}
