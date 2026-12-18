"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  revokeAllPushSubscriptions,
  updateChannelPreference,
} from "./channels-service";

const channelUpdateSchema = z.object({
  channel: z.enum(["in_app", "web_push", "email", "whatsapp"]),
  enabled: z.boolean(),
  destinationReference: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export async function updateChannelPreferenceAction(
  _prev: { ok: boolean; error?: string },
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const { user } = await requireAuthenticatedUser();
  const parsed = channelUpdateSchema.safeParse({
    channel: formData.get("channel"),
    enabled: formData.get("enabled") === "true",
    destinationReference: formData.get("destinationReference") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid channel preference.",
    };
  }

  try {
    await updateChannelPreference(user.id, parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update channel.",
    };
  }
}

export async function revokePushSubscriptionsAction(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const { user } = await requireAuthenticatedUser();
  try {
    await revokeAllPushSubscriptions(user.id);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to revoke subscriptions.",
    };
  }
}
