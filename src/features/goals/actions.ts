"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  createDomainSchema,
  createVisionSchema,
  goalInputSchema,
  goalStatusSchema,
  milestoneInputSchema,
  milestoneStatusSchema,
  taskInputSchema,
  taskStatusSchema,
} from "./schemas";
import {
  createGoal,
  createLifeDomain,
  createMilestone,
  createTask,
  createVision,
  deleteMilestone,
  deleteTask,
  updateGoal,
  updateGoalStatus,
  updateMilestoneStatus,
  updateTaskStatus,
} from "./service";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function createDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = createDomainSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    colourToken: formData.get("colourToken") || "teal",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid domain input.",
    };
  }

  try {
    await createLifeDomain(user.id, parsed.data);
    revalidatePath("/goals");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create domain.",
    };
  }
}

export async function createVisionAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = createVisionSchema.safeParse({
    title: formData.get("title"),
    statement: formData.get("statement") ?? "",
    startDate: formData.get("startDate") ?? "",
    targetDate: formData.get("targetDate") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid vision input.",
    };
  }

  try {
    await createVision(user.id, parsed.data);
    revalidatePath("/goals");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create vision.",
    };
  }
}

export async function createGoalAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = goalInputSchema.safeParse({
    domainId: formData.get("domainId"),
    visionId: formData.get("visionId") ?? "",
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    motivation: formData.get("motivation") ?? "",
    specificOutcome: formData.get("specificOutcome") ?? "",
    metricType: formData.get("metricType") || "milestone",
    targetValue: formData.get("targetValue") ?? "",
    currentValue: formData.get("currentValue") ?? "",
    baselineValue: formData.get("baselineValue") ?? "",
    unit: formData.get("unit") ?? "",
    startDate: formData.get("startDate") ?? "",
    targetDate: formData.get("targetDate") ?? "",
    status: formData.get("status") || "active",
    reviewCadence: formData.get("reviewCadence") || "weekly",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid goal input.",
    };
  }

  try {
    await createGoal(user.id, parsed.data);
    revalidatePath("/goals");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create goal.",
    };
  }
}

export async function updateGoalAction(
  goalId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = goalInputSchema.safeParse({
    domainId: formData.get("domainId"),
    visionId: formData.get("visionId") ?? "",
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    motivation: formData.get("motivation") ?? "",
    specificOutcome: formData.get("specificOutcome") ?? "",
    metricType: formData.get("metricType") || "milestone",
    targetValue: formData.get("targetValue") ?? "",
    currentValue: formData.get("currentValue") ?? "",
    baselineValue: formData.get("baselineValue") ?? "",
    unit: formData.get("unit") ?? "",
    startDate: formData.get("startDate") ?? "",
    targetDate: formData.get("targetDate") ?? "",
    status: formData.get("status") || "active",
    reviewCadence: formData.get("reviewCadence") || "weekly",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid goal input.",
    };
  }

  try {
    await updateGoal(user.id, goalId, parsed.data);
    revalidatePath("/goals");
    revalidatePath(`/goals/${goalId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update goal.",
    };
  }
}

export async function setGoalStatusAction(
  goalId: string,
  status: string,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = goalStatusSchema.safeParse(status);
  if (!parsed.success) {
    return { ok: false, error: "Invalid goal status." };
  }

  try {
    await updateGoalStatus(user.id, goalId, parsed.data);
    revalidatePath("/goals");
    revalidatePath(`/goals/${goalId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update status.",
    };
  }
}

export async function createMilestoneAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = milestoneInputSchema.safeParse({
    goalId: formData.get("goalId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    dueDate: formData.get("dueDate") ?? "",
    status: formData.get("status") || "pending",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid milestone input.",
    };
  }

  try {
    await createMilestone(user.id, parsed.data);
    revalidatePath("/goals");
    revalidatePath(`/goals/${parsed.data.goalId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to create milestone.",
    };
  }
}

export async function setMilestoneStatusAction(
  goalId: string,
  milestoneId: string,
  status: string,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = milestoneStatusSchema.safeParse(status);
  if (!parsed.success) {
    return { ok: false, error: "Invalid milestone status." };
  }

  try {
    await updateMilestoneStatus(user.id, milestoneId, parsed.data);
    revalidatePath("/goals");
    revalidatePath(`/goals/${goalId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update milestone.",
    };
  }
}

export async function deleteMilestoneAction(
  goalId: string,
  milestoneId: string,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  try {
    await deleteMilestone(user.id, milestoneId);
    revalidatePath("/goals");
    revalidatePath(`/goals/${goalId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to delete milestone.",
    };
  }
}

export async function createTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = taskInputSchema.safeParse({
    goalId: formData.get("goalId") ?? "",
    milestoneId: formData.get("milestoneId") ?? "",
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    status: formData.get("status") || "inbox",
    priority: formData.get("priority") || "medium",
    estimatedMinutes: formData.get("estimatedMinutes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid task input.",
    };
  }

  try {
    await createTask(user.id, parsed.data);
    revalidatePath("/goals");
    if (parsed.data.goalId) {
      revalidatePath(`/goals/${parsed.data.goalId}`);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create task.",
    };
  }
}

export async function setTaskStatusAction(
  taskId: string,
  status: string,
  goalId?: string | null,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  const parsed = taskStatusSchema.safeParse(status);
  if (!parsed.success) {
    return { ok: false, error: "Invalid task status." };
  }

  try {
    await updateTaskStatus(user.id, taskId, parsed.data);
    revalidatePath("/goals");
    if (goalId) {
      revalidatePath(`/goals/${goalId}`);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update task.",
    };
  }
}

export async function deleteTaskAction(
  taskId: string,
  goalId?: string | null,
): Promise<ActionResult> {
  const { user } = await requireAuthenticatedUser();
  try {
    await deleteTask(user.id, taskId);
    revalidatePath("/goals");
    if (goalId) {
      revalidatePath(`/goals/${goalId}`);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete task.",
    };
  }
}
