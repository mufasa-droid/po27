export const EXPORT_SECTIONS = [
  "profile",
  "preferences",
  "lifeDomains",
  "visions",
  "goals",
  "milestones",
  "tasks",
  "habits",
  "habitOccurrences",
  "activityLogs",
  "reflections",
  "notifications",
  "recommendations",
  "recommendationEvents",
  "aiUsageLogs",
  "notificationPreferences",
  "notificationDeliveries",
  "pushSubscriptions",
] as const;

export interface UserExportPayload {
  schemaVersion: string;
  exportedAt: string;
  userId: string;
  data: Record<(typeof EXPORT_SECTIONS)[number], unknown>;
}
