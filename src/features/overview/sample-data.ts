import type { BadgeTone } from "@/components/ui/badge";

export interface SampleScheduleBlock {
  id: string;
  timeRange: string;
  title: string;
  domain: string;
  durationMinutes: number;
  status: "next" | "planned" | "completed";
}

export interface SampleGoalHealth {
  id: string;
  domain: string;
  title: string;
  cadenceLabel: string;
  statusLabel: string;
  tone: BadgeTone;
}

export interface SampleHabitItem {
  id: string;
  title: string;
  cadence: string;
  todayStatus: "scheduled" | "rest_day" | "completed";
}

export interface SampleDeadline {
  id: string;
  title: string;
  goalTitle: string;
  dueLabel: string;
}

export interface SampleInsight {
  title: string;
  observation: string;
  evidenceNote: string;
  limitation: string;
}

export const OVERVIEW_SAMPLE_DATA = {
  previewNotice:
    "Sample Vision 2027 preview — all items and figures below are static placeholders for Phase 1 layout verification.",
  sampleDateLabel: "Sample Day · Thursday, 17 Dec 2026",
  greeting: "Plan deliberately. Act consistently.",
  dailyCapacity: {
    plannedHoursLabel: "3.5h planned",
    availableHoursLabel: "5.0h focus capacity",
  },
  todayPlan: [
    {
      id: "blk-1",
      timeRange: "06:30 – 07:00",
      title: "Quran memorisation & revision (Al-Mulk)",
      domain: "Spiritual",
      durationMinutes: 30,
      status: "completed",
    },
    {
      id: "blk-2",
      timeRange: "18:00 – 19:00",
      title: "Go concurrency exercises & project notes",
      domain: "Technical",
      durationMinutes: 60,
      status: "next",
    },
    {
      id: "blk-3",
      timeRange: "19:30 – 20:15",
      title: "Home strength session (upper body)",
      domain: "Fitness",
      durationMinutes: 45,
      status: "planned",
    },
    {
      id: "blk-4",
      timeRange: "20:45 – 21:15",
      title: "Reading session & chapter summary",
      domain: "Reading",
      durationMinutes: 30,
      status: "planned",
    },
  ] satisfies readonly SampleScheduleBlock[],
  goalHealth: [
    {
      id: "goal-quran",
      domain: "Spiritual",
      title: "Memorise 5 surahs with revision",
      cadenceLabel: "Daily · 30m",
      statusLabel: "Sample: Active",
      tone: "accent",
    },
    {
      id: "goal-go",
      domain: "Technical",
      title: "Learn Go & build 2 projects",
      cadenceLabel: "3–5h / week",
      statusLabel: "Sample: Active",
      tone: "success",
    },
    {
      id: "goal-fitness",
      domain: "Fitness",
      title: "Home strength & conditioning",
      cadenceLabel: "3 sessions / week",
      statusLabel: "Sample: Steady",
      tone: "success",
    },
    {
      id: "goal-finance",
      domain: "Financial",
      title: "Establish spending & savings baseline",
      cadenceLabel: "Weekly review",
      statusLabel: "Sample: Baseline",
      tone: "neutral",
    },
  ] satisfies readonly SampleGoalHealth[],
  habits: [
    {
      id: "hab-1",
      title: "Quran revision block",
      cadence: "Daily",
      todayStatus: "completed",
    },
    {
      id: "hab-2",
      title: "Mandarin vocabulary (15 words)",
      cadence: "5 days / week",
      todayStatus: "scheduled",
    },
    {
      id: "hab-3",
      title: "Public speaking drill",
      cadence: "3 days / week",
      todayStatus: "rest_day",
    },
  ] satisfies readonly SampleHabitItem[],
  upcomingDeadlines: [
    {
      id: "dl-1",
      title: "Complete Go CLI utility milestone",
      goalTitle: "Learn Go & build 2 projects",
      dueLabel: "Sample: in 10 days",
    },
    {
      id: "dl-2",
      title: "Deliver formal practice talk #1",
      goalTitle: "Public speaking development",
      dueLabel: "Sample: in 18 days",
    },
    {
      id: "dl-3",
      title: "Finish Book 1 notes & takeaways",
      goalTitle: "Read 20 books",
      dueLabel: "Sample: in 24 days",
    },
  ] satisfies readonly SampleDeadline[],
  sampleInsight: {
    title: "Evening blocks have fewer conflicts than mornings",
    observation:
      "In this sample preview, 3 of 4 planned evening blocks are kept free of competing commitments.",
    evidenceNote: "Preview basis: 4 sample schedule blocks.",
    limitation:
      "No real activity logs are connected yet; live evidence-based insights begin in Phase 5–6.",
  } satisfies SampleInsight,
} as const;
