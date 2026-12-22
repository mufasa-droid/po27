import { z } from "zod";
import { pgUuid } from "@/lib/validation/uuid";

export const RECURRENCE_FREQUENCIES = [
  "none",
  "daily",
  "weekdays",
  "weekly",
  "selected_days",
] as const;

export const scheduleTaskBlockSchema = z
  .object({
    taskId: pgUuid("Invalid task."),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM time."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM time."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

export const createRecurringTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Task title is required.").max(160),
    goalId: pgUuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    frequency: z.enum(["daily", "weekdays", "weekly", "selected_days"]),
    weekdays: z.array(z.number().int().min(0).max(6)).optional().default([]),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM time."),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(5, "Minimum 5 minutes.")
      .max(480, "Maximum 8 hours."),
  })
  .refine(
    (data) =>
      data.frequency !== "selected_days" || (data.weekdays?.length ?? 0) > 0,
    {
      message: "Select at least one weekday.",
      path: ["weekdays"],
    },
  );
