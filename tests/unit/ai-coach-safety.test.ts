import { describe, expect, it, vi } from "vitest";
import { filterPermittedReflections } from "@/features/ai-coach/privacy";
import { COACH_SYSTEM_INSTRUCTIONS } from "@/features/ai-coach/prompts";
import { coachInsightSchema } from "@/features/ai-coach/schemas";

vi.mock("server-only", () => ({}));
import { parseAiJsonContent } from "@/lib/ai/provider";

describe("AI Coach structured output & approval safety", () => {
  it("accepts valid structured output with requiresApproval: true", () => {
    const valid = coachInsightSchema.safeParse({
      summary: "Drafted a call block for 16:00.",
      observations: [
        {
          statement: "No scheduled tasks recorded yet today.",
          evidence: [{ metric: "Scheduled tasks", period: "Today", value: "0" }],
          limitation: "Private reflections were excluded.",
        },
      ],
      recommendations: [
        {
          category: "planning",
          title: "Schedule mentor call (16:00–17:00)",
          rationale: "Protects dedicated time for your speaking goal.",
          suggestedChange: "Add time block 16:00–17:00.",
          expectedBenefit: "Clear commitment without double-booking.",
          effort: "low",
          confidenceLabel: "medium",
          assumptions: ["Assuming 16:00 is open."],
          evidence: [{ metric: "Scheduled tasks", period: "Today", value: "0" }],
          proposedAction: {
            type: "create_and_schedule_task",
            title: "Mentor call",
            dateKey: "2026-12-18",
            startTime: "16:00",
            endTime: "17:00",
            priority: "medium",
          },
          requiresApproval: true,
        },
      ],
      questionsForUser: [],
    });

    expect(valid.success).toBe(true);
  });

  it("rejects recommendations missing requiresApproval: true or malformed evidence", () => {
    const unapproved = coachInsightSchema.safeParse({
      summary: "Auto-updating schedule",
      observations: [],
      recommendations: [
        {
          category: "planning",
          title: "Silent schedule change",
          rationale: "Because",
          suggestedChange: "Move task",
          expectedBenefit: "Time",
          effort: "low",
          evidence: [],
          proposedAction: { type: "none" },
          requiresApproval: false,
        },
      ],
      questionsForUser: [],
    });

    expect(unapproved.success).toBe(false);
  });
});

describe("AI Coach privacy & domain safeguards", () => {
  it("excludes private reflections where aiContextAllowed is false", () => {
    const { permitted, excludedCount } = filterPermittedReflections([
      { id: "r1", content: "Private faith note", aiContextAllowed: false },
      { id: "r2", content: "Shared weekly review", aiContextAllowed: true },
      { id: "r3", content: "Private finance note", aiContextAllowed: false },
    ]);

    expect(excludedCount).toBe(2);
    expect(permitted).toHaveLength(1);
    expect(permitted[0]?.id).toBe("r2");
  });

  it("includes faith, fitness, finance, and non-autonomous safeguards in system instructions", () => {
    expect(COACH_SYSTEM_INSTRUCTIONS).toMatch(/Faith & Quran/i);
    expect(COACH_SYSTEM_INSTRUCTIONS).toMatch(/Fitness & health/i);
    expect(COACH_SYSTEM_INSTRUCTIONS).toMatch(/Finance/i);
    expect(COACH_SYSTEM_INSTRUCTIONS).toMatch(/requiresApproval: true/i);
  });

  it("parses JSON responses safely and strips optional code fences", () => {
    expect(parseAiJsonContent('{"summary":"ok"}')).toEqual({ summary: "ok" });
    expect(parseAiJsonContent('```json\n{"summary":"fenced"}\n```')).toEqual({
      summary: "fenced",
    });
    expect(parseAiJsonContent("not valid json {")).toBeNull();
  });
});
