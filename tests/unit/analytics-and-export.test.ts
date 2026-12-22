import { describe, expect, it } from "vitest";
import {
  computeDailyTrendSeries,
  computePlannedVsCompleted,
} from "@/features/analytics/metrics";
import { EXPORT_SECTIONS } from "@/features/export/schema";
import { createReflectionSchema } from "@/features/reviews/schemas";
import { updateSettingsSchema } from "@/features/settings/schemas";

describe("Analytics metrics", () => {
  const windowDays = ["2026-12-16", "2026-12-17", "2026-12-18"];

  it("distinguishes no_data from zero activity", () => {
    const empty = computePlannedVsCompleted([], [], windowDays);
    expect(empty.coverageStatus).toBe("no_data");
    expect(empty.completionPercent).toBeNull();

    const zeroCompleted = computePlannedVsCompleted(
      [
        {
          id: "t1",
          localDateKey: "2026-12-18",
          status: "planned",
          estimatedMinutes: 30,
        },
      ],
      [],
      windowDays,
    );
    expect(zeroCompleted.coverageStatus).toBe("measured");
    expect(zeroCompleted.completionPercent).toBe(0);
  });

  it("excludes cancelled tasks and matches daily trend series to source records", () => {
    const tasks = [
      {
        id: "t1",
        localDateKey: "2026-12-17",
        status: "completed" as const,
        estimatedMinutes: 45,
      },
      {
        id: "t2",
        localDateKey: "2026-12-18",
        status: "planned" as const,
        estimatedMinutes: 30,
      },
      {
        id: "t3",
        localDateKey: "2026-12-18",
        status: "cancelled" as const,
        estimatedMinutes: 60,
      },
    ];
    const logs = [{ localDateKey: "2026-12-17", durationMinutes: 50 }];

    const summary = computePlannedVsCompleted(tasks, logs, windowDays);
    expect(summary.plannedCount).toBe(2);
    expect(summary.completedCount).toBe(1);
    expect(summary.completionPercent).toBe(50);
    expect(summary.plannedMinutes).toBe(75);
    expect(summary.loggedMinutes).toBe(50);

    const trend = computeDailyTrendSeries(tasks, logs, windowDays);
    expect(trend).toEqual([
      { dateKey: "2026-12-16", plannedCount: 0, completedCount: 0, loggedMinutes: 0 },
      { dateKey: "2026-12-17", plannedCount: 1, completedCount: 1, loggedMinutes: 50 },
      { dateKey: "2026-12-18", plannedCount: 1, completedCount: 0, loggedMinutes: 0 },
    ]);
  });
});

describe("Reflections, settings, and export validation", () => {
  it("defaults reflection aiContextAllowed to false and rejects inverted periods", () => {
    const parsed = createReflectionSchema.parse({
      reflectionType: "daily",
      periodStart: "2026-12-18",
      periodEnd: "2026-12-18",
      content: "Steady progress on Go exercises.",
    });
    expect(parsed.aiContextAllowed).toBe(false);

    const badRange = createReflectionSchema.safeParse({
      reflectionType: "weekly",
      periodStart: "2026-12-18",
      periodEnd: "2026-12-10",
      content: "Invalid",
    });
    expect(badRange.success).toBe(false);
  });

  it("validates IANA timezones in settings", () => {
    const valid = updateSettingsSchema.safeParse({
      timezone: "Africa/Lagos",
      planningDayStart: "06:00",
      planningDayEnd: "22:00",
      quietHoursStart: "22:00",
      quietHoursEnd: "06:00",
    });
    expect(valid.success).toBe(true);

    const invalid = updateSettingsSchema.safeParse({
      timezone: "Invalid/Zone",
      planningDayStart: "06:00",
      planningDayEnd: "22:00",
      quietHoursStart: "22:00",
      quietHoursEnd: "06:00",
    });
    expect(invalid.success).toBe(false);
  });

  it("includes all Phase 2-7 user data sections in export schema", () => {
    expect(EXPORT_SECTIONS).toContain("profile");
    expect(EXPORT_SECTIONS).toContain("goals");
    expect(EXPORT_SECTIONS).toContain("habits");
    expect(EXPORT_SECTIONS).toContain("activityLogs");
    expect(EXPORT_SECTIONS).toContain("reflections");
    expect(EXPORT_SECTIONS).toContain("recommendations");
    expect(EXPORT_SECTIONS).toContain("recommendationEvents");
    expect(EXPORT_SECTIONS).toContain("aiUsageLogs");
    expect(EXPORT_SECTIONS).toContain("notificationPreferences");
    expect(EXPORT_SECTIONS).toContain("notificationDeliveries");
    expect(EXPORT_SECTIONS).toContain("pushSubscriptions");
  });
});
