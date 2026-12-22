"use client";

import { useActionState, useState, useTransition } from "react";
import { Lock, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-blocks";
import {
  createActivityLogAction,
  createReflectionAction,
  deleteReflectionAction,
  toggleReflectionAiAction,
  type ReviewActionResult,
} from "@/features/reviews/actions";
import { REFLECTION_TYPES } from "@/features/reviews/schemas";
import type { JournalWorkspaceData } from "@/features/reviews/service";

const initialState: ReviewActionResult = { ok: true };

const REFLECTION_PLACEHOLDERS: Record<string, string> = {
  daily: "What went well today? What got in the way? What is tomorrow's top priority?",
  weekly:
    "Weekly reset: What worked? What slipped? Pick next week's General Knowledge topic, Mandarin focus, and Go target.",
  monthly:
    "Monthly review: Which milestones moved? Which habits feel effortless, and which need adjusting for next month?",
};

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function JournalWorkspace({ data }: { data: JournalWorkspaceData }) {
  const [reflectionType, setReflectionType] = useState<string>("daily");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [reflectionState, reflectionFormAction, reflectionPending] =
    useActionState(createReflectionAction, initialState);
  const [logState, logFormAction, logPending] = useActionState(
    createActivityLogAction,
    initialState,
  );
  const [isMutating, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Timezone: ${data.timeZone}`}
        title="Journal & Reviews"
        description="Private daily reflections, weekly/monthly reviews, and manual activity logs."
        actions={
          <Badge tone="neutral" className="gap-1">
            <Lock className="h-3 w-3" aria-hidden="true" />
            AI context off by default
          </Badge>
        }
      />

      {actionError ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {actionError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Reflection Editor */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Write Reflection or Review</CardTitle>
            <CardDescription>
              Entries are private by default and excluded from AI analysis unless you explicitly opt in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reflectionState.error ? (
              <p
                role="alert"
                className="mb-3 text-xs text-[var(--status-danger-fg)]"
              >
                {reflectionState.error}
              </p>
            ) : null}

            <form action={reflectionFormAction} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label
                    htmlFor="ref-type"
                    className="block text-xs font-medium"
                  >
                    Type
                  </label>
                  <select
                    id="ref-type"
                    name="reflectionType"
                    value={reflectionType}
                    onChange={(e) => setReflectionType(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  >
                    {REFLECTION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {capitalize(type)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ref-start"
                    className="block text-xs font-medium"
                  >
                    Period start
                  </label>
                  <input
                    id="ref-start"
                    name="periodStart"
                    type="date"
                    defaultValue={data.todayDateKey}
                    required
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ref-end"
                    className="block text-xs font-medium"
                  >
                    Period end
                  </label>
                  <input
                    id="ref-end"
                    name="periodEnd"
                    type="date"
                    defaultValue={data.todayDateKey}
                    required
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ref-content"
                  className="block text-xs font-medium"
                >
                  Reflection
                </label>
                <textarea
                  id="ref-content"
                  name="content"
                  rows={4}
                  required
                  placeholder={
                    REFLECTION_PLACEHOLDERS[reflectionType] ??
                    REFLECTION_PLACEHOLDERS.daily
                  }
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="ref-mood"
                    className="block text-xs font-medium"
                  >
                    Mood (1–5, optional)
                  </label>
                  <input
                    id="ref-mood"
                    name="mood"
                    type="number"
                    min={1}
                    max={5}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ref-energy"
                    className="block text-xs font-medium"
                  >
                    Energy (1–5, optional)
                  </label>
                  <input
                    id="ref-energy"
                    name="energy"
                    type="number"
                    min={1}
                    max={5}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  name="aiContextAllowed"
                  defaultChecked={false}
                />
                Allow AI Coach to read this entry in future analyses (off by default)
              </label>

              <Button type="submit" size="sm" disabled={reflectionPending}>
                {reflectionPending ? "Saving…" : "Save Reflection"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Manual Activity Log */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Log Activity Session</CardTitle>
            <CardDescription>
              Record reading, study, Quran, or workout minutes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {logState.error ? (
              <p
                role="alert"
                className="text-xs text-[var(--status-danger-fg)]"
              >
                {logState.error}
              </p>
            ) : null}

            <form action={logFormAction} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="act-type"
                  className="block text-xs font-medium"
                >
                  Activity
                </label>
                <input
                  id="act-type"
                  name="activityType"
                  required
                  placeholder="e.g. Go study, Reading, Workout"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="act-dur"
                    className="block text-xs font-medium"
                  >
                    Minutes
                  </label>
                  <input
                    id="act-dur"
                    name="durationMinutes"
                    type="number"
                    min={1}
                    max={1440}
                    placeholder="45"
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="act-goal"
                    className="block text-xs font-medium"
                  >
                    Goal (optional)
                  </label>
                  <select
                    id="act-goal"
                    name="goalId"
                    defaultValue=""
                    className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {data.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                name="notes"
                aria-label="Session notes"
                placeholder="Optional notes or takeaways"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm" disabled={logPending}>
                {logPending ? "Logging…" : "Log Session"}
              </Button>
            </form>

            {data.activityLogs.length > 0 ? (
              <ul className="divide-y divide-[var(--border-subtle)] pt-2">
                {data.activityLogs.slice(0, 5).map((log) => (
                  <li key={log.id} className="space-y-0.5 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {log.activityType}
                      </span>
                      <span className="shrink-0 font-mono text-[var(--text-muted)]">
                        {log.durationMinutes
                          ? `${log.durationMinutes}m`
                          : "logged"}
                      </span>
                    </div>
                    {log.notes ? (
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {log.notes}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Saved Reflections */}
      <Card>
        <CardHeader>
          <CardTitle>Past Reflections</CardTitle>
          <CardDescription>
            Toggle AI context permission per entry or delete entries at any time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.reflections.length === 0 ? (
            <EmptyState
              title="No reflections yet"
              description="Write your first daily reflection or weekly review above."
            />
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.reflections.map((ref) => {
                const confirmingDelete = confirmDeleteId === ref.id;
                return (
                  <li
                    key={ref.id}
                    className="space-y-2 py-4 first:pt-1 last:pb-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral">
                          {capitalize(ref.reflectionType)}
                        </Badge>
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          {ref.periodStart}
                          {ref.periodEnd !== ref.periodStart
                            ? ` → ${ref.periodEnd}`
                            : ""}
                        </span>
                        {ref.mood !== null ? (
                          <Badge tone="info">Mood {ref.mood}/5</Badge>
                        ) : null}
                        {ref.energy !== null ? (
                          <Badge tone="accent">Energy {ref.energy}/5</Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isMutating}
                          onClick={() => {
                            setActionError(null);
                            startTransition(async () => {
                              const res = await toggleReflectionAiAction(
                                ref.id,
                                !ref.aiContextAllowed,
                              );
                              if (!res.ok && res.error) {
                                setActionError(res.error);
                              }
                            });
                          }}
                        >
                          {ref.aiContextAllowed
                            ? "AI context: Allowed"
                            : "AI context: Excluded"}
                        </Button>

                        {confirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isMutating}
                              onClick={() => {
                                setActionError(null);
                                startTransition(async () => {
                                  const res = await deleteReflectionAction(
                                    ref.id,
                                  );
                                  if (res.ok) {
                                    setConfirmDeleteId(null);
                                  } else if (res.error) {
                                    setActionError(res.error);
                                  }
                                });
                              }}
                              className="text-[var(--status-danger-fg)]"
                            >
                              Delete
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label="Delete reflection"
                            disabled={isMutating}
                            onClick={() => setConfirmDeleteId(ref.id)}
                            className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger-fg)]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                      {ref.content}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
