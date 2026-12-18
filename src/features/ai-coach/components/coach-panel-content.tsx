"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Pencil, Sparkles, X } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";
import type { CoachAnalysisActionState } from "@/features/ai-coach/actions";
import type { CoachWorkspaceData } from "@/features/ai-coach/service";

const initialState: CoachAnalysisActionState = { ok: true };

const statusTone: Record<string, BadgeTone> = {
  pending: "accent",
  accepted: "success",
  dismissed: "neutral",
  expired: "warning",
};

export interface CoachPanelContentProps {
  data: CoachWorkspaceData;
  runCoachAnalysisAction: (
    prev: CoachAnalysisActionState,
    formData: FormData,
  ) => Promise<CoachAnalysisActionState>;
  decideRecommendationAction: (
    recommendationId: string,
    decision: "accept" | "edit_accept" | "dismiss",
    editedTitle?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  compact?: boolean;
}

export function CoachPanelContent({
  data,
  runCoachAnalysisAction,
  decideRecommendationAction,
  compact = false,
}: CoachPanelContentProps) {
  const [state, formAction, isPending] = useActionState(
    runCoachAnalysisAction,
    initialState,
  );
  const [isDeciding, startDecision] = useTransition();
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState<string>("");

  const { manifest, recommendations } = data;

  const handleDecision = (
    id: string,
    decision: "accept" | "edit_accept" | "dismiss",
    titleOverride?: string,
  ) => {
    setDecisionError(null);
    startDecision(async () => {
      const res = await decideRecommendationAction(id, decision, titleOverride);
      if (!res.ok && res.error) {
        setDecisionError(res.error);
      } else {
        setEditingId(null);
      }
    });
  };

  if (!manifest.aiEnabled) {
    return (
      <EmptyState
        title="AI Coach is disabled"
        description="Enable AI Coach in Settings when you want on-demand scheduling drafts, reminders, or weekly reviews."
        action={
          <Link
            href="/settings"
            className="inline-flex h-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Open Settings
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Context Transparency */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        Using {manifest.goalsCount} goals, {manifest.habitsCount} habits,{" "}
        {manifest.plannedTasksCount} scheduled tasks, and{" "}
        {manifest.permittedReflectionsCount} permitted reflections (
        {manifest.excludedReflectionsCount} private entries excluded).
      </div>

      {/* On-demand & Weekly prompt */}
      <Card>
        <CardHeader>
          <CardTitle className={compact ? "text-sm" : undefined}>
            Ask Assistant
          </CardTitle>
          <CardDescription>
            Drafts schedules, calls, or reminders for your explicit approval.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.error ? (
            <p
              role="alert"
              className="text-xs text-[var(--status-danger-fg)]"
            >
              {state.error}
            </p>
          ) : null}

          <form action={formAction} className="space-y-2.5">
            <input type="hidden" name="mode" value="on_demand" />
            <textarea
              name="question"
              rows={compact ? 2 : 3}
              aria-label="Ask assistant"
              placeholder='e.g. "Schedule a call tomorrow at 16:00" or "Remind me to revise Al-Mulk at 06:30"'
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={isPending}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isPending ? "Drafting…" : "Ask Assistant"}
              </Button>
            </div>
          </form>

          <form action={formAction}>
            <input type="hidden" name="mode" value="weekly" />
            <input type="hidden" name="question" value="Weekly review" />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={isPending}
            >
              Generate Weekly Analysis
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Latest Insight Observations */}
      {state.insight ? (
        <Card>
          <CardHeader>
            <CardTitle className={compact ? "text-sm" : undefined}>
              Latest Analysis
            </CardTitle>
            <CardDescription>{state.insight.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.insight.observations.map((obs, idx) => (
              <div
                key={idx}
                className="space-y-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
              >
                <p className="font-medium text-[var(--text-primary)]">
                  {obs.statement}
                </p>
                <p className="font-mono text-[var(--text-muted)]">
                  Evidence:{" "}
                  {obs.evidence
                    .map((e) => `${e.metric}: ${e.value} (${e.period})`)
                    .join(" · ")}
                </p>
                {obs.limitation ? (
                  <p className="text-[var(--text-muted)]">{obs.limitation}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Recommendations Queue */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          Proposals & Recommendations
        </h3>

        {decisionError ? (
          <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
            {decisionError}
          </p>
        ) : null}

        {recommendations.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No proposals yet. Ask the assistant above to draft a schedule, reminder, or weekly review.
          </p>
        ) : (
          recommendations.map((rec) => {
            const isEditing = editingId === rec.id;
            return (
              <Card key={rec.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={statusTone[rec.status] ?? "neutral"}>
                      {rec.status}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {rec.confidenceLabel} confidence
                    </span>
                  </div>
                  <CardTitle className="mt-1 text-sm">{rec.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {rec.explanation}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  {rec.evidence.length > 0 ? (
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      Evidence:{" "}
                      {rec.evidence
                        .map((e) => `${e.metric}: ${e.value}`)
                        .join(" · ")}
                    </p>
                  ) : null}

                  {rec.status === "pending" ? (
                    isEditing ? (
                      <div className="space-y-2 pt-1">
                        <input
                          value={editedTitle}
                          onChange={(e) => setEditedTitle(e.target.value)}
                          aria-label="Edit proposal title"
                          className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            disabled={isDeciding}
                            onClick={() =>
                              handleDecision(rec.id, "edit_accept", editedTitle)
                            }
                          >
                            Save & Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          size="sm"
                          disabled={isDeciding}
                          onClick={() => handleDecision(rec.id, "accept")}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isDeciding}
                          onClick={() => {
                            setEditingId(rec.id);
                            setEditedTitle(rec.title);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit & Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isDeciding}
                          onClick={() => handleDecision(rec.id, "dismiss")}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Dismiss
                        </Button>
                      </div>
                    )
                  ) : null}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
