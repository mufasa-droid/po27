"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  createHabitSchema,
  logHabitOccurrenceSchema,
  updateHabitDetailsSchema,
  updateHabitScheduleSchema,
} from "./schemas";
import {
  activateUpcomingHabitsToday,
  createHabit,
  logHabitOccurrence,
  updateHabitDetails,
  updateHabitWeekdays,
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

export async function updateHabitWeekdaysAction(
  habitId: string,
  weekdays: number[],
): Promise<HabitActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = updateHabitScheduleSchema.safeParse({ habitId, weekdays });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid schedule update.",
    };
  }

  try {
    await updateHabitWeekdays(user.id, parsed.data.habitId, parsed.data.weekdays);
    revalidatePath("/habits");
    revalidatePath("/goals");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update habit days.",
    };
  }
}

export async function updateHabitDetailsAction(
  habitId: string,
  title: string,
  description: string,
): Promise<HabitActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = updateHabitDetailsSchema.safeParse({
    habitId,
    title,
    description,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid habit update.",
    };
  }

  try {
    await updateHabitDetails(user.id, parsed.data.habitId, {
      title: parsed.data.title,
      description: parsed.data.description,
    });
    revalidatePath("/habits");
    revalidatePath("/goals");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update habit details.",
    };
  }
}
