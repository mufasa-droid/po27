import type { BadgeTone } from "@/components/ui/badge";
import type { ActionResult } from "@/features/goals/actions";
import type { GoalRecord } from "@/features/goals/types";

export const initialActionState: ActionResult = { ok: true };

export const statusTone: Record<string, BadgeTone> = {
  active: "accent",
  draft: "neutral",
  paused: "warning",
  completed: "success",
  archived: "neutral",
};

export const priorityTone: Record<string, BadgeTone> = {
  high: "danger",
  medium: "info",
  low: "neutral",
};

export type HorizonTab = "today" | "week" | "yearly";

export function getSmartChecks(goal: GoalRecord) {
  return [
    { label: "Specific", ok: Boolean(goal.specificOutcome.trim()) },
    {
      label: "Measurable",
      ok: goal.targetValue !== null || goal.milestones.length > 0,
    },
    { label: "Achievable", ok: Boolean(goal.reviewCadence) },
    { label: "Relevant", ok: Boolean(goal.motivation.trim()) },
    { label: "Time-bound", ok: Boolean(goal.targetDate) },
  ];
}
