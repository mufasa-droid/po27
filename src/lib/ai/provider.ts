import "server-only";
import type { CoachContext } from "@/features/ai-coach/context";
import { COACH_SYSTEM_INSTRUCTIONS } from "@/features/ai-coach/prompts";
import type { CoachInsight } from "@/features/ai-coach/schemas";
import { addDaysToDateKey } from "@/lib/time/timezone";

export interface AiGenerateInput {
  mode: "on_demand" | "weekly";
  question: string;
  context: CoachContext;
}

export interface AiGenerateOutput {
  rawJson: unknown;
  inputTokens: number;
  outputTokens: number;
}

export interface AiProvider {
  readonly providerName: string;
  readonly modelName: string;
  generateInsight(input: AiGenerateInput): Promise<AiGenerateOutput>;
}

function extractTimeHint(text: string): string | null {
  const match = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (!match) return null;
  const hour = String(Number(match[1])).padStart(2, "0");
  const minute = match[2];
  return `${hour}:${minute}`;
}

function addOneHour(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = Math.min(23 * 60 + 59, (h ?? 9) * 60 + (m ?? 0) + 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Deterministic local mock assistant for development without paid API keys.
 * Parses scheduling/reminder/call intents into approval-gated structured proposals.
 */
export class MockCoachProvider implements AiProvider {
  readonly providerName = "mock";
  readonly modelName = "local-mock-coach-v1";

  async generateInsight(input: AiGenerateInput): Promise<AiGenerateOutput> {
    const { context, question, mode } = input;
    const qLower = question.toLowerCase();
    const today = context.manifest.todayDateKey;
    const targetDate = qLower.includes("tomorrow")
      ? addDaysToDateKey(today, 1)
      : today;
    const timeHint = extractTimeHint(question);

    const baseEvidence = [
      {
        metric: "Active/tracked goals",
        period: "Current",
        value: `${context.manifest.goalsCount}`,
      },
      {
        metric: "7-day scheduled tasks",
        period: "Last 7 days",
        value:
          context.plannedSummary.coverageStatus === "no_data"
            ? "No scheduled tasks recorded"
            : `${context.plannedSummary.completedCount} of ${context.plannedSummary.plannedCount} completed`,
      },
    ];

    const recommendations: CoachInsight["recommendations"] = [];

    if (qLower.includes("remind")) {
      const reminderTime = timeHint ?? "08:00";
      recommendations.push({
        category: "planning",
        title: `Set reminder for ${targetDate} at ${reminderTime}`,
        rationale:
          "You requested a timely reminder. Approving this creates a deduplicated in-app reminder in your notification centre.",
        suggestedChange: `Create in-app reminder on ${targetDate} at ${reminderTime} (${context.manifest.timeZone}).`,
        expectedBenefit: "Timely nudge without cluttering your daily routine.",
        effort: "low",
        confidenceLabel: "high",
        assumptions: [`Using your configured timezone (${context.manifest.timeZone}).`],
        evidence: baseEvidence,
        proposedAction: {
          type: "create_reminder",
          title: question.slice(0, 120) || "Scheduled reminder",
          body: `Reminder for ${targetDate} at ${reminderTime} (${context.manifest.timeZone}).`,
          dateKey: targetDate,
          time: reminderTime,
        },
        requiresApproval: true,
      });
    } else if (
      qLower.includes("call") ||
      qLower.includes("schedule") ||
      qLower.includes("plan")
    ) {
      const startTime = timeHint ?? "16:00";
      const endTime = addOneHour(startTime);
      const isCall = qLower.includes("call");
      const blockTitle = isCall
        ? "Planned call block"
        : context.goals[0]
          ? `Focus block: ${context.goals[0].title}`
          : "Focused work block";

      recommendations.push({
        category: "planning",
        title: `Schedule "${blockTitle}" (${startTime}–${endTime})`,
        rationale:
          "Drafted a concrete time block based on your request. Approving checks for overlaps in your Planner before saving.",
        suggestedChange: `Add time block on ${targetDate} from ${startTime} to ${endTime}.`,
        expectedBenefit: "Protects dedicated time without double-booking.",
        effort: "low",
        confidenceLabel: "medium",
        assumptions: [
          `Assuming ${startTime}–${endTime} (${context.manifest.timeZone}) is open for you.`,
        ],
        evidence: baseEvidence,
        proposedAction: {
          type: "create_and_schedule_task",
          title: blockTitle,
          dateKey: targetDate,
          startTime,
          endTime,
          goalId: context.goals[0]?.id,
          priority: "medium",
        },
        requiresApproval: true,
      });
    } else {
      recommendations.push({
        category: mode === "weekly" ? "review" : "goal",
        title: "Add a focused 30-minute review task",
        rationale:
          context.plannedSummary.coverageStatus === "no_data"
            ? "No scheduled tasks were recorded in the last 7 days, so starting with one small concrete task builds baseline data."
            : `You completed ${context.plannedSummary.completedCount} of ${context.plannedSummary.plannedCount} scheduled tasks over the last 7 days.`,
        suggestedChange: "Add a 30-minute planning & review task to your inbox.",
        expectedBenefit: "Keeps goals connected to concrete weekly actions.",
        effort: "low",
        confidenceLabel: "medium",
        assumptions: ["Using your last 7 days of persisted records."],
        evidence: baseEvidence,
        proposedAction: {
          type: "create_task",
          title:
            mode === "weekly"
              ? "Weekly plan & milestone check-in"
              : "Next concrete step on active goal",
          goalId: context.goals[0]?.id,
          priority: "medium",
          estimatedMinutes: 30,
        },
        requiresApproval: true,
      });
    }

    const insight: CoachInsight = {
      summary:
        mode === "weekly"
          ? `Weekly review (${context.manifest.timeZone}): ${context.manifest.goalsCount} tracked goals, ${context.manifest.habitsCount} habits, and ${context.plannedSummary.loggedMinutes} logged minutes in the past 7 days.`
          : `Drafted a proposal for your request using ${context.manifest.goalsCount} goals, ${context.manifest.habitsCount} habits, and ${context.manifest.permittedReflectionsCount} permitted reflections.`,
      observations: [
        {
          statement:
            context.plannedSummary.coverageStatus === "no_data"
              ? "No scheduled tasks or activity logs were recorded in the past 7 days."
              : `Completed ${context.plannedSummary.completedCount} of ${context.plannedSummary.plannedCount} scheduled tasks (${context.plannedSummary.loggedMinutes}m logged).`,
          evidence: baseEvidence,
          limitation:
            context.manifest.excludedReflectionsCount > 0
              ? `${context.manifest.excludedReflectionsCount} private journal entries were excluded per your privacy settings.`
              : undefined,
        },
      ],
      recommendations,
      questionsForUser:
        context.manifest.goalsCount === 0
          ? ["Which Vision 2027 domain would you like to prioritise first?"]
          : [],
    };

    return {
      rawJson: insight,
      inputTokens: 0,
      outputTokens: 0,
    };
  }
}

/**
 * Parses JSON returned by an LLM, stripping optional Markdown code fences.
 * Returns null when the content is not valid JSON.
 */
export function parseAiJsonContent(content: string): unknown | null {
  const trimmed = content.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    return null;
  }
}

/**
 * Optional OpenAI-compatible HTTP provider (only active when AI_PROVIDER=openai_compatible + AI_API_KEY).
 */
export class OpenAiCompatibleProvider implements AiProvider {
  readonly providerName = "openai_compatible";
  private readonly endpointUrl: string;

  constructor(
    readonly modelName: string,
    private readonly apiKey: string,
    baseUrl = "https://api.openai.com/v1",
  ) {
    this.endpointUrl = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  }

  async generateInsight(input: AiGenerateInput): Promise<AiGenerateOutput> {
    const response = await fetch(this.endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.modelName,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: COACH_SYSTEM_INSTRUCTIONS },
          {
            role: "user",
            content: JSON.stringify({
              mode: input.mode,
              question: input.question,
              context: input.context,
            }),
          },
        ],
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`AI provider returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const content = payload.choices?.[0]?.message?.content ?? "";
    const parsedJson = parseAiJsonContent(content);

    return {
      rawJson: parsedJson,
      inputTokens: payload.usage?.prompt_tokens ?? 0,
      outputTokens: payload.usage?.completion_tokens ?? 0,
    };
  }
}
