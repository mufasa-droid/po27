import type { DerivedGoalProgress } from "./progress";

export interface LifeDomainRecord {
  id: string;
  name: string;
  description: string;
  colourToken: string;
  sortOrder: number;
  archivedAt: string | null;
}

export interface VisionRecord {
  id: string;
  title: string;
  statement: string;
  startDate: string | null;
  targetDate: string | null;
  status: "draft" | "active" | "paused" | "completed" | "archived";
}

export interface MilestoneRecord {
  id: string;
  goalId: string;
  title: string;
  description: string;
  dueDate: string | null;
  status: "pending" | "in_progress" | "completed" | "skipped";
  sortOrder: number;
  completedAt: string | null;
}

export interface TaskRecord {
  id: string;
  goalId: string | null;
  milestoneId: string | null;
  title: string;
  description: string;
  status: "inbox" | "planned" | "in_progress" | "completed" | "cancelled";
  priority: "low" | "medium" | "high";
  estimatedMinutes: number | null;
  dueAt: string | null;
  completedAt: string | null;
}

export interface GoalHabitSummary {
  id: string;
  goalId: string;
  title: string;
  cadenceType: "daily" | "selected_days" | "times_per_week" | "custom";
  targetPerPeriod: number;
  unit: string | null;
}

export interface GoalRecord {
  id: string;
  domainId: string;
  domainName: string;
  visionId: string | null;
  title: string;
  description: string;
  motivation: string;
  specificOutcome: string;
  metricType:
    | "milestone"
    | "boolean"
    | "count"
    | "duration"
    | "quantity"
    | "qualitative";
  targetValue: number | null;
  currentValue: number | null;
  baselineValue: number | null;
  unit: string | null;
  startDate: string | null;
  targetDate: string | null;
  status: "draft" | "active" | "paused" | "completed" | "archived";
  reviewCadence: "daily" | "weekly" | "monthly" | "quarterly";
  milestones: MilestoneRecord[];
  habits: GoalHabitSummary[];
  progress: DerivedGoalProgress;
}

export interface AuditEventSummary {
  id: string;
  actorType: string;
  action: string;
  entityType: string;
  createdAt: string;
}

export interface GoalsWorkspaceData {
  domains: LifeDomainRecord[];
  visions: VisionRecord[];
  goals: GoalRecord[];
  tasks: TaskRecord[];
}

export interface GoalDetailData {
  goal: GoalRecord;
  domains: LifeDomainRecord[];
  visions: VisionRecord[];
  tasks: TaskRecord[];
  auditEvents: AuditEventSummary[];
}
