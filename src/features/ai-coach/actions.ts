"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { coachRequestSchema, type CoachInsight } from "./schemas";
import { decideRecommendation, runCoachAnalysis } from "./service";

export interface CoachAnalysisActionState {
  ok: boolean;
  error?: string;
  insight?: CoachInsight;
}

export async function runCoachAnalysisAction(
  _prev: CoachAnalysisActionState,
  formData: FormData,
): Promise<CoachAnalysisActionState> {
  const { user } = await requireAuthenticatedUser();
  const parsed = coachRequestSchema.safeParse({
    mode: formData.get("mode") || "on_demand",
    question: formData.get("question") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid assistant request.",
    };
  }

  try {
    const result = await runCoachAnalysis(user.id, parsed.data);
    revalidatePath("/coach");
    revalidatePath("/", "layout");
    return { ok: true, insight: result.insight };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Unable to run assistant analysis.",
    };
  }
}

export async function decideRecommendationAction(
  recommendationId: string,
  decision: "accept" | "edit_accept" | "dismiss",
  editedTitle?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { user } = await requireAuthenticatedUser();

  try {
    await decideRecommendation(user.id, {
      recommendationId,
      decision,
      editedTitle,
    });
    revalidatePath("/coach");
    revalidatePath("/planner");
    revalidatePath("/goals");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to apply decision.",
    };
  }
}
