import { describe, expect, it } from "vitest";
import { deriveGoalProgress } from "@/features/goals/progress";
import {
  createVisionSchema,
  goalInputSchema,
  taskInputSchema,
} from "@/features/goals/schemas";
import { logHabitOccurrenceSchema } from "@/features/habits/schemas";

describe("Goals validation schemas", () => {
  const validDomainId = "11111111-1111-4111-8111-111111111111";

  it("accepts a valid SMART goal and rejects inverted dates", () => {
    const valid = goalInputSchema.safeParse({
      domainId: validDomainId,
      title: "Learn Go and build two practical projects",
      metricType: "milestone",
      startDate: "2026-12-01",
      targetDate: "2027-06-30",
    });
    expect(valid.success).toBe(true);

    const invalidDates = goalInputSchema.safeParse({
      domainId: validDomainId,
      title: "Invalid range",
      startDate: "2027-06-30",
      targetDate: "2026-12-01",
    });
    expect(invalidDates.success).toBe(false);
  });

  it("rejects negative target values and non-positive task estimates", () => {
    const negTarget = goalInputSchema.safeParse({
      domainId: validDomainId,
      title: "Read 20 books",
      targetValue: -5,
    });
    expect(negTarget.success).toBe(false);

    const badTask = taskInputSchema.safeParse({
      title: "Read chapter 1",
      estimatedMinutes: 0,
    });
    expect(badTask.success).toBe(false);
  });

  it("validates vision date ordering", () => {
    const badVision = createVisionSchema.safeParse({
      title: "Vision 2027",
      startDate: "2027-01-01",
      targetDate: "2026-01-01",
    });
    expect(badVision.success).toBe(false);
  });

  it("accepts deterministic md5-derived PostgreSQL UUIDs in habit and goal schemas", () => {
    const md5Uuid = "d41d8cd9-8f00-0204-2980-0998ecf8427e";
    const ok = logHabitOccurrenceSchema.safeParse({
      habitId: md5Uuid,
      dateKey: "2026-12-21",
      status: "completed",
    });
    expect(ok.success).toBe(true);

    const bad = logHabitOccurrenceSchema.safeParse({
      habitId: "not-a-uuid",
      dateKey: "2026-12-21",
      status: "completed",
    });
    expect(bad.success).toBe(false);
  });
});

describe("deriveGoalProgress", () => {
  it("computes milestone completion excluding skipped milestones", () => {
    const progress = deriveGoalProgress({
      metricType: "milestone",
      status: "active",
      targetValue: null,
      currentValue: null,
      baselineValue: null,
      unit: null,
      milestones: [
        { status: "completed" },
        { status: "pending" },
        { status: "skipped" },
      ],
    });

    expect(progress.source).toBe("milestones");
    expect(progress.percent).toBe(50);
    expect(progress.summary).toBe("1 of 2 milestones completed");
  });

  it("computes user-entered numeric progress with baseline", () => {
    const progress = deriveGoalProgress({
      metricType: "count",
      status: "active",
      baselineValue: 0,
      currentValue: 5,
      targetValue: 20,
      unit: "books",
      milestones: [],
    });

    expect(progress.source).toBe("user_entered");
    expect(progress.percent).toBe(25);
    expect(progress.summary).toContain("5 / 20 books (user-entered)");
  });

  it("returns no_data instead of fabricating progress when unmeasured", () => {
    const progress = deriveGoalProgress({
      metricType: "qualitative",
      status: "active",
      targetValue: null,
      currentValue: null,
      baselineValue: null,
      unit: null,
      milestones: [],
    });

    expect(progress.source).toBe("no_data");
    expect(progress.percent).toBeNull();
  });
});
