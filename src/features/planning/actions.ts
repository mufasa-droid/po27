"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  createRecurringTaskSchema,
  scheduleTaskBlockSchema,
} from "./schemas";
import {
  createRecurringTaskTemplate,
  scheduleTaskTimeBlock,
} from "./service";

export interface PlannerActionResult {
  ok: boolean;
  error?: string;
}

export async function scheduleTaskBlockAction(
  _prev: PlannerActionResult,
  formData: FormData,
): Promise<PlannerActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = scheduleTaskBlockSchema.safeParse({
    taskId: formData.get("taskId"),
    dateKey: formData.get("dateKey"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid time block.",
    };
  }

  try {
    await scheduleTaskTimeBlock(user.id, parsed.data);
    revalidatePath("/planner");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to schedule block.",
    };
  }
}

export async function createRecurringTaskAction(
  _prev: PlannerActionResult,
  formData: FormData,
): Promise<PlannerActionResult> {
  const { user } = await requireAuthenticatedUser();
  const weekdays = formData
    .getAll("weekdays")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n));

  const parsed = createRecurringTaskSchema.safeParse({
    title: formData.get("title"),
    goalId: formData.get("goalId") ?? "",
    frequency: formData.get("frequency") || "daily",
    weekdays,
    startTime: formData.get("startTime") || "07:00",
    durationMinutes: formData.get("durationMinutes") || 30,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid recurring task.",
    };
  }

  try {
    await createRecurringTaskTemplate(user.id, parsed.data);
    revalidatePath("/planner");
    revalidatePath("/goals");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create recurring task.",
    };
  }
}
