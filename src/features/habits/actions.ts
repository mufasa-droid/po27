"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createHabitSchema, logHabitOccurrenceSchema } from "./schemas";
import {
  activateUpcomingHabitsToday,
  createHabit,
  logHabitOccurrence,
} from "./service";

export interface HabitActionResult {
  ok: boolean;
  error?: string;
}

export async function createHabitAction(
  _prev: HabitActionResult,
  formData: FormData,
): Promise<HabitActionResult> {
  const { user } = await requireAuthenticatedUser();
  const weekdayValues = formData
    .getAll("weekdays")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n));

  const parsed = createHabitSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    goalId: formData.get("goalId") ?? "",
    cadenceType: formData.get("cadenceType") || "daily",
    weekdays: weekdayValues,
    targetPerPeriod: formData.get("targetPerPeriod") || 1,
    intervalDays: formData.get("intervalDays") || 2,
    unit: formData.get("unit") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid habit input.",
    };
  }

  try {
    await createHabit(user.id, parsed.data);
    revalidatePath("/habits");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create habit.",
    };
  }
}

export async function logHabitOccurrenceAction(
  habitId: string,
  dateKey: string,
  status: string,
): Promise<HabitActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = logHabitOccurrenceSchema.safeParse({
    habitId,
    dateKey,
    status,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid occurrence update.",
    };
  }

  try {
    await logHabitOccurrence(user.id, parsed.data);
    revalidatePath("/habits");
    revalidatePath("/goals");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to log occurrence.",
    };
  }
}

export async function activateUpcomingHabitsAction(): Promise<HabitActionResult> {
  const { user } = await requireAuthenticatedUser();
  try {
    await activateUpcomingHabitsToday(user.id);
    revalidatePath("/habits");
    revalidatePath("/goals");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to activate habits.",
    };
  }
}
