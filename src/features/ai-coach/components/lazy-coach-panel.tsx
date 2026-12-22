"use client";

import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-blocks";
import type { CoachAnalysisActionState } from "@/features/ai-coach/actions";
import type { CoachWorkspaceData } from "@/features/ai-coach/service";
import { CoachPanelContent } from "./coach-panel-content";

export interface LazyCoachPanelProps {
  loadCoachWorkspaceAction: () => Promise<{
    ok: boolean;
    data?: CoachWorkspaceData;
    error?: string;
  }>;
  runCoachAnalysisAction: (
    prev: CoachAnalysisActionState,
    formData: FormData,
  ) => Promise<CoachAnalysisActionState>;
  decideRecommendationAction: (
    recommendationId: string,
    decision: "accept" | "edit_accept" | "dismiss",
    editedTitle?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
}

/**
 * Loads AI Coach context & recommendations on demand only when the Assistant side panel opens,
 * avoiding heavy queries on every authenticated page navigation.
 */
export function LazyCoachPanel({
  loadCoachWorkspaceAction,
  runCoachAnalysisAction,
  decideRecommendationAction,
}: LazyCoachPanelProps) {
  const [data, setData] = useState<CoachWorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await loadCoachWorkspaceAction();
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error ?? "Unable to load assistant data.");
    }
    setLoading(false);
  }, [loadCoachWorkspaceAction]);

  useEffect(() => {
    let active = true;
    loadCoachWorkspaceAction()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setData(res.data);
          setError(null);
        } else {
          setError(res.error ?? "Unable to load assistant data.");
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load assistant data.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadCoachWorkspaceAction]);

  const handleRunAnalysis = async (
    prev: CoachAnalysisActionState,
    formData: FormData,
  ) => {
    const res = await runCoachAnalysisAction(prev, formData);
    if (res.ok) {
      const refreshed = await loadCoachWorkspaceAction();
      if (refreshed.ok && refreshed.data) {
        setData(refreshed.data);
      }
    }
    return res;
  };

  const handleDecision = async (
    recommendationId: string,
    decision: "accept" | "edit_accept" | "dismiss",
    editedTitle?: string,
  ) => {
    const res = await decideRecommendationAction(
      recommendationId,
      decision,
      editedTitle,
    );
    if (res.ok) {
      const refreshed = await loadCoachWorkspaceAction();
      if (refreshed.ok && refreshed.data) {
        setData(refreshed.data);
      }
    }
    return res;
  };

  if (loading && !data) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading assistant">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <ErrorState
        title="Unable to load assistant"
        description={error}
        onRetry={loadData}
      />
    );
  }

  if (!data) return null;

  return (
    <CoachPanelContent
      data={data}
      runCoachAnalysisAction={handleRunAnalysis}
      decideRecommendationAction={handleDecision}
      compact
    />
  );
}
