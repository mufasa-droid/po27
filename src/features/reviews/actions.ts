"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createActivityLogSchema, createReflectionSchema } from "./schemas";
import {
  createActivityLog,
  createReflection,
  deleteReflection,
  setReflectionAiPermission,
} from "./service";

export interface ReviewActionResult {
  ok: boolean;
  error?: string;
}

export async function createReflectionAction(
  _prev: ReviewActionResult,
  formData: FormData,
): Promise<ReviewActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = createReflectionSchema.safeParse({
    reflectionType: formData.get("reflectionType") || "daily",
    periodStart: formData.get("periodStart"),
    periodEnd: formData.get("periodEnd"),
    content: formData.get("content"),
    mood: formData.get("mood") ?? "",
    energy: formData.get("energy") ?? "",
    aiContextAllowed: formData.get("aiContextAllowed") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reflection input.",
    };
  }

  try {
    await createReflection(user.id, parsed.data);
    revalidatePath("/journal");
    revalidatePath("/insights");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save reflection.",
    };
  }
}

export async function toggleReflectionAiAction(
  reflectionId: string,
  allowed: boolean,
): Promise<ReviewActionResult> {
  const { user } = await requireAuthenticatedUser();
  try {
    await setReflectionAiPermission(user.id, reflectionId, allowed);
    revalidatePath("/journal");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update AI permission.",
    };
  }
}

export async function deleteReflectionAction(
  reflectionId: string,
): Promise<ReviewActionResult> {
  const { user } = await requireAuthenticatedUser();
  try {
    await deleteReflection(user.id, reflectionId);
    revalidatePath("/journal");
    revalidatePath("/insights");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to delete reflection.",
    };
  }
}

export async function createActivityLogAction(
  _prev: ReviewActionResult,
  formData: FormData,
): Promise<ReviewActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = createActivityLogSchema.safeParse({
    goalId: formData.get("goalId") ?? "",
    activityType: formData.get("activityType"),
    durationMinutes: formData.get("durationMinutes") || undefined,
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid activity log input.",
    };
  }

  try {
    await createActivityLog(user.id, parsed.data);
    revalidatePath("/journal");
    revalidatePath("/insights");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to log activity.",
    };
  }
}
