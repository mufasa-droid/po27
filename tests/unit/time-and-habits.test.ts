import { describe, expect, it } from "vitest";
import { calculateHabitAdherence } from "@/features/habits/adherence";
import {
  buildOccurrenceKey,
  isHabitScheduledOnDate,
} from "@/features/habits/cadence";
import {
  compute12WeekHabitHeatmap,
  computeHabitStreakDays,
} from "@/features/habits/streaks";
import {
  doesTaskMatchHabit,
  shouldRecurrenceOccurOnDate,
} from "@/features/planning/habit-sync";
import {
  calculateDailyCapacity,
  findOverlappingTimeBlock,
} from "@/features/planning/overlap";
import {
  getLocalDateKey,
  getWeekDateKeys,
  localDateTimeToUtcIso,
} from "@/lib/time/timezone";

describe("Timezone and DST boundaries", () => {
  it("converts local wall-clock times accurately across US DST spring-forward", () => {
    // 2026-03-07 is EST (UTC-5); 2026-03-08 is EDT (UTC-4 after 02:00)
    const beforeDst = localDateTimeToUtcIso(
      "2026-03-07",
      "09:00",
      "America/New_York",
    );
    const afterDst = localDateTimeToUtcIso(
      "2026-03-08",
      "09:00",
      "America/New_York",
    );

    expect(beforeDst).toBe("2026-03-07T14:00:00.000Z");
    expect(afterDst).toBe("2026-03-08T13:00:00.000Z");
  });

  it("derives local date key in Africa/Lagos across midnight UTC", () => {
    // 2026-12-17T23:30:00Z is 2026-12-18 00:30 in Africa/Lagos (UTC+1)
    const dateKey = getLocalDateKey(
      new Date("2026-12-17T23:30:00.000Z"),
      "Africa/Lagos",
    );
    expect(dateKey).toBe("2026-12-18");
  });

  it("computes 7-day week keys respecting week_starts_on", () => {
    // 2026-12-18 is Friday
    const mondayWeek = getWeekDateKeys("2026-12-18", "monday");
    expect(mondayWeek[0]).toBe("2026-12-14");
    expect(mondayWeek[6]).toBe("2026-12-20");

    const sundayWeek = getWeekDateKeys("2026-12-18", "sunday");
    expect(sundayWeek[0]).toBe("2026-12-13");
    expect(sundayWeek[6]).toBe("2026-12-19");
  });
});

describe("Time-block overlap and capacity", () => {
  const existing = [
    {
      id: "t1",
      title: "Morning Quran",
      scheduledStartAt: "2026-12-18T05:30:00.000Z",
      scheduledEndAt: "2026-12-18T06:00:00.000Z",
    },
  ];

  it("detects overlapping blocks and allows adjacent blocks", () => {
    const overlap = findOverlappingTimeBlock(
      "2026-12-18T05:45:00.000Z",
      "2026-12-18T06:30:00.000Z",
      existing,
    );
    expect(overlap?.id).toBe("t1");

    const adjacent = findOverlappingTimeBlock(
      "2026-12-18T06:00:00.000Z",
      "2026-12-18T06:30:00.000Z",
      existing,
    );
    expect(adjacent).toBeNull();

    const selfReschedule = findOverlappingTimeBlock(
      "2026-12-18T05:45:00.000Z",
      "2026-12-18T06:15:00.000Z",
      existing,
      "t1",
    );
    expect(selfReschedule).toBeNull();
  });

  it("computes daily capacity utilization", () => {
    const cap = calculateDailyCapacity(existing, "06:00", "22:00");
    expect(cap.plannedMinutes).toBe(30);
    expect(cap.availableMinutes).toBe(960);
    expect(cap.utilizationPercent).toBe(3);
  });
});

describe("Habit cadence and adherence", () => {
  it("excludes rest days and not_applicable from selected_days denominator", () => {
    // Mon (1), Wed (3), Fri (5) in week 2026-12-14 .. 2026-12-20
    const habit = {
      cadenceType: "selected_days" as const,
      cadenceConfig: { weekdays: [1, 3, 5] },
      targetPerPeriod: 1,
      activeFrom: "2026-12-14",
      activeUntil: null,
    };

    expect(isHabitScheduledOnDate(habit, "2026-12-14")).toBe(true); // Mon
    expect(isHabitScheduledOnDate(habit, "2026-12-15")).toBe(false); // Tue (rest)

    const adherence = calculateHabitAdherence(
      habit,
      [
        { scheduledFor: "2026-12-14", status: "completed" },
        { scheduledFor: "2026-12-16", status: "not_applicable" },
        { scheduledFor: "2026-12-18", status: "partial" },
      ],
      "2026-12-14",
      "2026-12-20",
    );

    // 3 scheduled days - 1 not_applicable = 2 eligible; 1 completed + 0.5 partial = 75%
    expect(adherence.eligibleCount).toBe(2);
    expect(adherence.adherencePercent).toBe(75);
  });

  it("scores times_per_week habits against weekly session target", () => {
    const habit = {
      cadenceType: "times_per_week" as const,
      cadenceConfig: {},
      targetPerPeriod: 3,
      activeFrom: "2026-12-14",
      activeUntil: null,
    };

    const adherence = calculateHabitAdherence(
      habit,
      [
        { scheduledFor: "2026-12-14", status: "completed" },
        { scheduledFor: "2026-12-16", status: "completed" },
        { scheduledFor: "2026-12-18", status: "completed" },
      ],
      "2026-12-14",
      "2026-12-20",
    );

    expect(adherence.eligibleCount).toBe(3);
    expect(adherence.adherencePercent).toBe(100);
    expect(buildOccurrenceKey("times_per_week", "2026-12-18")).toBe(
      "2026-W51:2026-12-18",
    );
  });

  it("computes active streak across rest days and builds 84-day heatmap", () => {
    const habit = {
      cadenceType: "selected_days" as const,
      cadenceConfig: { weekdays: [1, 3, 5] }, // Mon, Wed, Fri
      targetPerPeriod: 1,
      activeFrom: "2026-12-14",
      activeUntil: null,
    };

    const occurrences = [
      { scheduledFor: "2026-12-14", status: "completed" as const },
      { scheduledFor: "2026-12-16", status: "completed" as const },
      { scheduledFor: "2026-12-18", status: "completed" as const },
    ];

    expect(computeHabitStreakDays(habit, occurrences, "2026-12-18")).toBe(3);

    const heatmap = compute12WeekHabitHeatmap(
      [{ id: "h1", def: habit, occurrences }],
      "2026-12-18",
    );
    expect(heatmap).toHaveLength(84);
    expect(heatmap[83]?.level).toBe(4);
    expect(heatmap[0]?.level).toBe(0);
  });

  it("tracks daily streaks past 90 days for full-year programmes", () => {
    const habit = {
      cadenceType: "daily" as const,
      cadenceConfig: {},
      targetPerPeriod: 1,
      activeFrom: "2026-08-01",
      activeUntil: null,
    };

    const occurrences = Array.from({ length: 120 }, (_, i) => {
      const dt = new Date(Date.UTC(2026, 7, 21 + i));
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      return { scheduledFor: `${y}-${m}-${d}`, status: "completed" as const };
    });

    expect(
      computeHabitStreakDays(habit, occurrences, "2026-12-18"),
    ).toBe(120);
  });

  it("does not break times_per_week streaks on rest days", () => {
    const habit = {
      cadenceType: "times_per_week" as const,
      cadenceConfig: {},
      targetPerPeriod: 3,
      activeFrom: "2026-12-07",
      activeUntil: null,
    };

    // Previous week (Dec 7–13): 3 sessions (meets target 3)
    // Current week (Dec 14–20): 1 session on Mon Dec 14; checking on Fri Dec 18 (rest days ignored)
    const occurrences = [
      { scheduledFor: "2026-12-07", status: "completed" as const },
      { scheduledFor: "2026-12-09", status: "completed" as const },
      { scheduledFor: "2026-12-11", status: "completed" as const },
      { scheduledFor: "2026-12-14", status: "completed" as const },
    ];
    expect(computeHabitStreakDays(habit, occurrences, "2026-12-18")).toBe(4);

    // If previous week missed its target (only 2 of 3), streak resets to current week's count (1).
    const missedLastWeek = occurrences.slice(1);
    expect(computeHabitStreakDays(habit, missedLastWeek, "2026-12-18")).toBe(1);
  });
});

describe("Recurring task & habit day sync helpers", () => {
  it("supports selected_days recurrence rules", () => {
    const rule = {
      frequency: "selected_days" as const,
      startTime: "14:00",
      durationMinutes: 45,
      weekdays: [4], // Thursday
    };
    expect(shouldRecurrenceOccurOnDate(rule, "2026-12-17")).toBe(true); // Thu
    expect(shouldRecurrenceOccurOnDate(rule, "2026-12-18")).toBe(false); // Fri
  });

  it("matches sibling weekly templates without touching daily/recovery/planning blocks", () => {
    expect(
      doesTaskMatchHabit(
        "Dedicated Quran revision (45m)",
        "Dedicated Quran revision session (45m)",
      ),
    ).toBe(true);
    expect(
      doesTaskMatchHabit(
        "Quran memorisation (25m)",
        "Dedicated Quran revision session (45m)",
      ),
    ).toBe(false);
    expect(
      doesTaskMatchHabit(
        "Tuesday: Active recovery and walking",
        "Home workout session (strength / cardio / mobility)",
      ),
    ).toBe(false);
    expect(
      doesTaskMatchHabit(
        "Monday: Full-body strength (Home)",
        "Home workout session (strength / cardio / mobility)",
      ),
    ).toBe(true);
    expect(
      doesTaskMatchHabit(
        "General Knowledge #1: Study weekly topic (60m)",
        "Weekly subject deep-dive (60m · pick topic Sunday)",
      ),
    ).toBe(true);
  });
});
