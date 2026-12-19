import "server-only";
import { recordAuditEvent } from "@/lib/audit/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deriveGoalProgress } from "./progress";
import type {
  AuditEventSummary,
  GoalDetailData,
  GoalHabitSummary,
  GoalRecord,
  GoalsWorkspaceData,
  LifeDomainRecord,
  MilestoneRecord,
  TaskRecord,
  VisionRecord,
} from "./types";

function toNum(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export async function getGoalsWorkspaceData(
  userId: string,
): Promise<GoalsWorkspaceData> {
  const supabase = await createSupabaseServerClient();

  const [domainsRes, visionsRes, goalsRes, milestonesRes, tasksRes, habitsRes] =
    await Promise.all([
      supabase
        .from("life_domains")
        .select("*")
        .eq("user_id", userId)
        .is("archived_at", null)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("visions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("milestones")
        .select("*")
        .eq("user_id", userId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("habits")
        .select("id, goal_id, title, cadence_type, target_per_period, unit")
        .eq("user_id", userId)
        .not("goal_id", "is", null)
        .order("created_at", { ascending: true }),
    ]);

  if (domainsRes.error) throw new Error(domainsRes.error.message);
  if (visionsRes.error) throw new Error(visionsRes.error.message);
  if (goalsRes.error) throw new Error(goalsRes.error.message);
  if (milestonesRes.error) throw new Error(milestonesRes.error.message);
  if (tasksRes.error) throw new Error(tasksRes.error.message);
  if (habitsRes.error) throw new Error(habitsRes.error.message);

  const domains: LifeDomainRecord[] = (domainsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    colourToken: row.colour_token,
    sortOrder: row.sort_order,
    archivedAt: row.archived_at,
  }));

  const domainMap = new Map(domains.map((d) => [d.id, d.name]));

  const visions: VisionRecord[] = (visionsRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    statement: row.statement ?? "",
    startDate: row.start_date,
    targetDate: row.target_date,
    status: row.status,
  }));

  const milestonesByGoal = new Map<string, MilestoneRecord[]>();
  for (const row of milestonesRes.data ?? []) {
    const item: MilestoneRecord = {
      id: row.id,
      goalId: row.goal_id,
      title: row.title,
      description: row.description ?? "",
      dueDate: row.due_date,
      status: row.status,
      sortOrder: row.sort_order,
      completedAt: row.completed_at,
    };
    const existing = milestonesByGoal.get(row.goal_id) ?? [];
    existing.push(item);
    milestonesByGoal.set(row.goal_id, existing);
  }

  const habitsByGoal = new Map<string, GoalHabitSummary[]>();
  for (const row of habitsRes.data ?? []) {
    if (!row.goal_id) continue;
    const item: GoalHabitSummary = {
      id: row.id,
      goalId: row.goal_id,
      title: row.title,
      cadenceType: row.cadence_type,
      targetPerPeriod: row.target_per_period,
      unit: row.unit,
    };
    const existing = habitsByGoal.get(row.goal_id) ?? [];
    existing.push(item);
    habitsByGoal.set(row.goal_id, existing);
  }

  const goals: GoalRecord[] = (goalsRes.data ?? []).map((row) => {
    const milestones = milestonesByGoal.get(row.id) ?? [];
    const habits = habitsByGoal.get(row.id) ?? [];
    const targetValue = toNum(row.target_value);
    const currentValue = toNum(row.current_value);
    const baselineValue = toNum(row.baseline_value);

    return {
      id: row.id,
      domainId: row.domain_id,
      domainName: domainMap.get(row.domain_id) ?? "General",
      visionId: row.vision_id,
      title: row.title,
      description: row.description ?? "",
      motivation: row.motivation ?? "",
      specificOutcome: row.specific_outcome ?? "",
      metricType: row.metric_type,
      targetValue,
      currentValue,
      baselineValue,
      unit: row.unit,
      startDate: row.start_date,
      targetDate: row.target_date,
      status: row.status,
      reviewCadence: row.review_cadence,
      milestones,
      habits,
      progress: deriveGoalProgress({
        metricType: row.metric_type,
        status: row.status,
        targetValue,
        currentValue,
        baselineValue,
        unit: row.unit,
        milestones,
      }),
    };
  });

  const tasks: TaskRecord[] = (tasksRes.data ?? []).map((row) => ({
    id: row.id,
    goalId: row.goal_id,
    milestoneId: row.milestone_id,
    title: row.title,
    description: row.description ?? "",
    status: row.status,
    priority: row.priority,
    estimatedMinutes: row.estimated_minutes,
    dueAt: row.due_at,
    completedAt: row.completed_at,
  }));

  return { domains, visions, goals, tasks };
}

export async function getGoalDetailData(
  userId: string,
  goalId: string,
): Promise<GoalDetailData | null> {
  const workspace = await getGoalsWorkspaceData(userId);
  const goal = workspace.goals.find((g) => g.id === goalId);
  if (!goal) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const auditRes = await supabase
    .from("audit_events")
    .select("id, actor_type, action, entity_type, created_at")
    .eq("user_id", userId)
    .eq("entity_id", goalId)
    .order("created_at", { ascending: false })
    .limit(15);

  if (auditRes.error) {
    throw new Error(auditRes.error.message);
  }

  const auditEvents: AuditEventSummary[] = (auditRes.data ?? []).map(
    (row) => ({
      id: row.id,
      actorType: row.actor_type,
      action: row.action,
      entityType: row.entity_type,
      createdAt: row.created_at,
    }),
  );

  return {
    goal,
    domains: workspace.domains,
    visions: workspace.visions,
    tasks: workspace.tasks.filter((t) => t.goalId === goalId),
    auditEvents,
  };
}

export async function createLifeDomain(
  userId: string,
  input: { name: string; description: string; colourToken: string },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("life_domains")
    .insert({
      user_id: userId,
      name: input.name,
      description: input.description,
      colour_token: input.colourToken,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create life domain.");
  }

  await recordAuditEvent({
    userId,
    action: "domain.created",
    entityType: "life_domain",
    entityId: data.id,
  });

  return data.id;
}

export async function createVision(
  userId: string,
  input: {
    title: string;
    statement: string;
    startDate?: string;
    targetDate?: string;
  },
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("visions")
    .insert({
      user_id: userId,
      title: input.title,
      statement: input.statement,
      start_date: input.startDate ?? null,
      target_date: input.targetDate ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create vision.");
  }

  await recordAuditEvent({
    userId,
    action: "vision.created",
    entityType: "vision",
    entityId: data.id,
  });

  return data.id;
}

async function assertDomainOwned(userId: string, domainId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("life_domains")
    .select("id")
    .eq("id", domainId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    throw new Error("Selected life domain was not found.");
  }
}

async function assertVisionOwned(userId: string, visionId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("visions")
    .select("id")
    .eq("id", visionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    throw new Error("Selected vision was not found.");
  }
}

async function assertGoalOwned(userId: string, goalId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("goals")
    .select("id")
    .eq("id", goalId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    throw new Error("Selected goal was not found.");
  }
}

async function assertMilestoneOwned(
  userId: string,
  milestoneId: string,
  expectedGoalId?: string,
) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("milestones")
    .select("id, goal_id")
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    throw new Error("Selected milestone was not found.");
  }
  if (expectedGoalId && data.goal_id !== expectedGoalId) {
    throw new Error("Milestone does not belong to the selected goal.");
  }
}

export async function createGoal(
  userId: string,
  input: {
    domainId: string;
    visionId?: string;
    title: string;
    description: string;
    motivation: string;
    specificOutcome: string;
    metricType: string;
    targetValue?: number;
    currentValue?: number;
    baselineValue?: number;
    unit?: string;
    startDate?: string;
    targetDate?: string;
    status: string;
    reviewCadence: string;
  },
): Promise<string> {
  await assertDomainOwned(userId, input.domainId);
  if (input.visionId) {
    await assertVisionOwned(userId, input.visionId);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      domain_id: input.domainId,
      vision_id: input.visionId ?? null,
      title: input.title,
      description: input.description,
      motivation: input.motivation,
      specific_outcome: input.specificOutcome,
      metric_type: input.metricType,
      target_value: input.targetValue ?? null,
      current_value: input.currentValue ?? null,
      baseline_value: input.baselineValue ?? null,
      unit: input.unit ?? null,
      start_date: input.startDate ?? null,
      target_date: input.targetDate ?? null,
      status: input.status,
      review_cadence: input.reviewCadence,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create goal.");
  }

  await recordAuditEvent({
    userId,
    action: "goal.created",
    entityType: "goal",
    entityId: data.id,
    metadata: { status: input.status, metricType: input.metricType },
  });

  return data.id;
}

export async function updateGoal(
  userId: string,
  goalId: string,
  input: {
    domainId: string;
    visionId?: string;
    title: string;
    description: string;
    motivation: string;
    specificOutcome: string;
    metricType: string;
    targetValue?: number;
    currentValue?: number;
    baselineValue?: number;
    unit?: string;
    startDate?: string;
    targetDate?: string;
    status: string;
    reviewCadence: string;
  },
): Promise<void> {
  await assertGoalOwned(userId, goalId);
  await assertDomainOwned(userId, input.domainId);
  if (input.visionId) {
    await assertVisionOwned(userId, input.visionId);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("goals")
    .update({
      domain_id: input.domainId,
      vision_id: input.visionId ?? null,
      title: input.title,
      description: input.description,
      motivation: input.motivation,
      specific_outcome: input.specificOutcome,
      metric_type: input.metricType,
      target_value: input.targetValue ?? null,
      current_value: input.currentValue ?? null,
      baseline_value: input.baselineValue ?? null,
      unit: input.unit ?? null,
      start_date: input.startDate ?? null,
      target_date: input.targetDate ?? null,
      status: input.status,
      review_cadence: input.reviewCadence,
    })
    .eq("id", goalId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  await recordAuditEvent({
    userId,
    action: "goal.updated",
    entityType: "goal",
    entityId: goalId,
    metadata: { status: input.status },
  });
}

export async function updateGoalStatus(
  userId: string,
  goalId: string,
  status: string,
): Promise<void> {
  await assertGoalOwned(userId, goalId);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("goals")
    .update({ status })
    .eq("id", goalId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  await recordAuditEvent({
    userId,
    action: "goal.status_changed",
    entityType: "goal",
    entityId: goalId,
    metadata: { status },
  });
}

export async function createMilestone(
  userId: string,
  input: {
    goalId: string;
    title: string;
    description: string;
    dueDate?: string;
    status: string;
  },
): Promise<string> {
  await assertGoalOwned(userId, input.goalId);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("milestones")
    .insert({
      user_id: userId,
      goal_id: input.goalId,
      title: input.title,
      description: input.description,
      due_date: input.dueDate ?? null,
      status: input.status,
      completed_at:
        input.status === "completed" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create milestone.");
  }

  await recordAuditEvent({
    userId,
    action: "milestone.created",
    entityType: "goal",
    entityId: input.goalId,
    metadata: { milestoneId: data.id },
  });

  return data.id;
}

export async function updateMilestoneStatus(
  userId: string,
  milestoneId: string,
  status: string,
): Promise<void> {
  await assertMilestoneOwned(userId, milestoneId);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("milestones")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .select("goal_id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update milestone.");
  }

  await recordAuditEvent({
    userId,
    action: "milestone.status_changed",
    entityType: "goal",
    entityId: data.goal_id,
    metadata: { milestoneId, status },
  });
}

export async function deleteMilestone(
  userId: string,
  milestoneId: string,
): Promise<void> {
  await assertMilestoneOwned(userId, milestoneId);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", milestoneId)
    .eq("user_id", userId)
    .select("goal_id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to delete milestone.");
  }

  await recordAuditEvent({
    userId,
    action: "milestone.deleted",
    entityType: "goal",
    entityId: data.goal_id,
    metadata: { milestoneId },
  });
}

export async function createTask(
  userId: string,
  input: {
    goalId?: string;
    milestoneId?: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    estimatedMinutes?: number;
  },
): Promise<string> {
  if (input.goalId) {
    await assertGoalOwned(userId, input.goalId);
  }
  if (input.milestoneId) {
    await assertMilestoneOwned(userId, input.milestoneId, input.goalId);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      goal_id: input.goalId ?? null,
      milestone_id: input.milestoneId ?? null,
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      estimated_minutes: input.estimatedMinutes ?? null,
      completed_at:
        input.status === "completed" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create task.");
  }

  await recordAuditEvent({
    userId,
    action: "task.created",
    entityType: input.goalId ? "goal" : "task",
    entityId: input.goalId ?? data.id,
    metadata: { taskId: data.id, status: input.status },
  });

  return data.id;
}

export async function updateTaskStatus(
  userId: string,
  taskId: string,
  status: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("user_id", userId)
    .select("id, goal_id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Task not found.");
  }

  await recordAuditEvent({
    userId,
    action: "task.status_changed",
    entityType: data.goal_id ? "goal" : "task",
    entityId: data.goal_id ?? data.id,
    metadata: { taskId, status },
  });
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", userId)
    .select("id, goal_id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Task not found.");
  }

  await recordAuditEvent({
    userId,
    action: "task.deleted",
    entityType: data.goal_id ? "goal" : "task",
    entityId: data.goal_id ?? data.id,
    metadata: { taskId },
  });
}
