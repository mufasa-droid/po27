import "server-only";
import { createTask } from "@/features/goals/service";
import { createInAppReminder } from "@/features/notifications/service";
import { scheduleTaskTimeBlock } from "@/features/planning/service";
import {
  MockCoachProvider,
  OpenAiCompatibleProvider,
  type AiProvider,
} from "@/lib/ai/provider";
import { recordAuditEvent } from "@/lib/audit/logger";
import { getAiConfig } from "@/lib/env.server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { localDateTimeToUtcIso } from "@/lib/time/timezone";
import { buildCoachContext, type ContextManifest } from "./context";
import { PROMPT_VERSION } from "./prompts";
import { checkAiDailyQuota } from "./rate-limit";
import {
  coachInsightSchema,
  proposedActionSchema,
  type CoachInsight,
  type ProposedAction,
} from "./schemas";

export interface StoredRecommendation {
  id: string;
  category: string;
  title: string;
  explanation: string;
  evidence: Array<{ metric: string; period: string; value: string }>;
  assumptions: string[];
  confidenceLabel: "low" | "medium" | "high";
  proposedAction: ProposedAction;
  status: "pending" | "accepted" | "dismissed" | "expired";
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  createdAt: string;
  decidedAt: string | null;
}

export interface CoachWorkspaceData {
  manifest: ContextManifest;
  recommendations: StoredRecommendation[];
}

function getActiveAiProvider(): AiProvider {
  const cfg = getAiConfig();
  if (cfg.provider === "openai_compatible" && cfg.apiKey) {
    return new OpenAiCompatibleProvider(cfg.model, cfg.apiKey, cfg.baseUrl);
  }
  return new MockCoachProvider();
}

export async function getCoachWorkspaceData(
  userId: string,
): Promise<CoachWorkspaceData> {
  const [context, supabase] = await Promise.all([
    buildCoachContext(userId),
    createSupabaseServerClient(),
  ]);

  const { data, error } = await supabase
    .from("recommendations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(error.message);
  }

  const recommendations: StoredRecommendation[] = (data ?? []).map((row) => {
    const parsedAction = proposedActionSchema.safeParse(row.proposed_action);
    return {
      id: row.id,
      category: row.category,
      title: row.title,
      explanation: row.explanation,
      evidence: Array.isArray(row.evidence) ? row.evidence : [],
      assumptions: Array.isArray(row.assumptions) ? row.assumptions : [],
      confidenceLabel: row.confidence_label,
      proposedAction: parsedAction.success
        ? parsedAction.data
        : { type: "none" },
      status: row.status,
      modelProvider: row.model_provider,
      modelName: row.model_name,
      promptVersion: row.prompt_version,
      createdAt: row.created_at,
      decidedAt: row.decided_at,
    };
  });

  return {
    manifest: context.manifest,
    recommendations,
  };
}

export async function runCoachAnalysis(
  userId: string,
  input: { mode: "on_demand" | "weekly"; question: string },
): Promise<{
  insight: CoachInsight;
  manifest: ContextManifest;
}> {
  const context = await buildCoachContext(userId);
  if (!context.manifest.aiEnabled) {
    throw new Error(
      "AI Coach is currently disabled in Settings. Enable it there when you want assistant suggestions.",
    );
  }

  const provider = getActiveAiProvider();
  const quota = await checkAiDailyQuota(userId);
  const supabase = await createSupabaseServerClient();

  if (!quota.allowed) {
    await supabase.from("ai_usage_logs").insert({
      user_id: userId,
      mode: input.mode,
      model_provider: provider.providerName,
      model_name: provider.modelName,
      prompt_version: PROMPT_VERSION,
      status: "rate_limited",
    });
    throw new Error(
      `Daily assistant limit reached (${quota.limit} requests per 24 hours).`,
    );
  }

  const startedAt = Date.now();
  let output;
  try {
    output = await provider.generateInsight({
      mode: input.mode,
      question: input.question,
      context,
    });
  } catch (err) {
    await supabase.from("ai_usage_logs").insert({
      user_id: userId,
      mode: input.mode,
      model_provider: provider.providerName,
      model_name: provider.modelName,
      prompt_version: PROMPT_VERSION,
      latency_ms: Date.now() - startedAt,
      status: "provider_error",
    });
    throw err;
  }

  const validated = coachInsightSchema.safeParse(output.rawJson);
  if (!validated.success) {
    await supabase.from("ai_usage_logs").insert({
      user_id: userId,
      mode: input.mode,
      model_provider: provider.providerName,
      model_name: provider.modelName,
      prompt_version: PROMPT_VERSION,
      input_tokens: output.inputTokens,
      output_tokens: output.outputTokens,
      latency_ms: Date.now() - startedAt,
      status: "validation_failed",
    });
    throw new Error("Assistant response failed structured schema validation.");
  }

  await supabase.from("ai_usage_logs").insert({
    user_id: userId,
    mode: input.mode,
    model_provider: provider.providerName,
    model_name: provider.modelName,
    prompt_version: PROMPT_VERSION,
    input_tokens: output.inputTokens,
    output_tokens: output.outputTokens,
    latency_ms: Date.now() - startedAt,
    status: "success",
  });

  // Persist recommendations as pending; never mutate user schedules/goals here.
  for (const rec of validated.data.recommendations) {
    const { data: inserted, error: insertError } = await supabase
      .from("recommendations")
      .insert({
        user_id: userId,
        category: rec.category,
        title: rec.title,
        explanation: rec.rationale,
        evidence: rec.evidence,
        assumptions: rec.assumptions,
        confidence_label: rec.confidenceLabel,
        proposed_action: rec.proposedAction,
        status: "pending",
        model_provider: provider.providerName,
        model_name: provider.modelName,
        prompt_version: PROMPT_VERSION,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      throw new Error(
        `Failed to save assistant recommendation: ${insertError?.message ?? "unknown error"}`,
      );
    }

    await supabase.from("recommendation_events").insert({
      user_id: userId,
      recommendation_id: inserted.id,
      event_type: "generated",
      event_payload: { mode: input.mode },
    });
  }

  return {
    insight: validated.data,
    manifest: context.manifest,
  };
}

export async function decideRecommendation(
  userId: string,
  input: {
    recommendationId: string;
    decision: "accept" | "edit_accept" | "dismiss";
    editedTitle?: string;
  },
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: rec, error } = await supabase
    .from("recommendations")
    .select("*")
    .eq("id", input.recommendationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !rec) {
    throw new Error("Recommendation not found.");
  }

  if (rec.status !== "pending") {
    throw new Error("This recommendation has already been decided.");
  }

  const nowIso = new Date().toISOString();

  if (input.decision === "dismiss") {
    const { data: claimed, error: dismissError } = await supabase
      .from("recommendations")
      .update({ status: "dismissed", decided_at: nowIso })
      .eq("id", rec.id)
      .eq("user_id", userId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (dismissError) {
      throw new Error(
        `Failed to dismiss recommendation: ${dismissError.message}`,
      );
    }
    if (!claimed) {
      throw new Error("This recommendation has already been decided.");
    }

    await supabase.from("recommendation_events").insert({
      user_id: userId,
      recommendation_id: rec.id,
      event_type: "dismissed",
    });

    await recordAuditEvent({
      userId,
      actorType: "user",
      action: "recommendation.dismissed",
      entityType: "recommendation",
      entityId: rec.id,
    });
    return;
  }

  const parsedAction = proposedActionSchema.safeParse(rec.proposed_action);
  if (!parsedAction.success) {
    throw new Error("Stored recommendation action is invalid.");
  }

  // Atomically claim the recommendation before executing side effects to prevent double-click duplicates.
  const { data: claimed, error: claimError } = await supabase
    .from("recommendations")
    .update({ status: "accepted", decided_at: nowIso })
    .eq("id", rec.id)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (claimError) {
    throw new Error(`Failed to claim recommendation: ${claimError.message}`);
  }
  if (!claimed) {
    throw new Error("This recommendation has already been decided.");
  }

  const action = parsedAction.data;
  const overrideTitle = input.editedTitle?.trim();

  try {
    if (action.type === "create_and_schedule_task") {
      const title = overrideTitle || action.title;
      const taskId = await createTask(userId, {
        goalId: action.goalId,
        title,
        description: "Scheduled via approved AI Coach proposal",
        status: "inbox",
        priority: action.priority,
      });
      await scheduleTaskTimeBlock(userId, {
        taskId,
        dateKey: action.dateKey,
        startTime: action.startTime,
        endTime: action.endTime,
      });
    } else if (action.type === "create_reminder") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("timezone")
        .eq("id", userId)
        .maybeSingle();
      const timeZone = profile?.timezone || "Africa/Lagos";
      const scheduledAtIso = localDateTimeToUtcIso(
        action.dateKey,
        action.time,
        timeZone,
      );
      await createInAppReminder(userId, {
        type: "ai_approved_reminder",
        title: overrideTitle || action.title,
        body: action.body,
        scheduledAtIso,
        deduplicationKey: `ai-rec:${rec.id}`,
        payload: { recommendationId: rec.id },
      });
    } else if (action.type === "create_task") {
      await createTask(userId, {
        goalId: action.goalId,
        title: overrideTitle || action.title,
        description: "Created via approved AI Coach proposal",
        status: "inbox",
        priority: action.priority,
        estimatedMinutes: action.estimatedMinutes,
      });
    }
  } catch (sideEffectError) {
    // Release claim so the user can retry after resolving the error (e.g. overlap conflict).
    await supabase
      .from("recommendations")
      .update({ status: "pending", decided_at: null })
      .eq("id", rec.id)
      .eq("user_id", userId);
    throw sideEffectError;
  }

  await supabase.from("recommendation_events").insert({
    user_id: userId,
    recommendation_id: rec.id,
    event_type:
      input.decision === "edit_accept" ? "edited_and_accepted" : "accepted",
    event_payload: overrideTitle ? { editedTitle: overrideTitle } : {},
  });

  await recordAuditEvent({
    userId,
    actorType: "ai_approved_action",
    action: `recommendation.${action.type}`,
    entityType: "recommendation",
    entityId: rec.id,
    metadata: { decision: input.decision },
  });
}
