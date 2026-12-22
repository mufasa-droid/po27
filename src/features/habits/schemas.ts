import { z } from "zod";
import { pgUuid } from "@/lib/validation/uuid";

export const CADENCE_TYPES = [
  "daily",
  "selected_days",
  "times_per_week",
  "custom",
] as const;

export const OCCURRENCE_STATUSES = [
  "completed",
  "partial",
  "skipped",
  "not_applicable",
] as const;

export const createHabitSchema = z.object({
  title: z.string().trim().min(1, "Habit title is required.").max(140),
  description: z.string().trim().max(500).optional().default(""),
  goalId: pgUuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  cadenceType: z.enum(CADENCE_TYPES).default("daily"),
  weekdays: z.array(z.number().int().min(0).max(6)).optional().default([]),
  targetPerPeriod: z.coerce.number().int().min(1).max(14).default(1),
  intervalDays: z.coerce.number().int().min(1).max(90).default(2),
  unit: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
});

export const logHabitOccurrenceSchema = z.object({
  habitId: pgUuid("Invalid habit."),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
  status: z.enum(OCCURRENCE_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const updateHabitScheduleSchema = z.object({
  habitId: pgUuid("Invalid habit."),
  weekdays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Select at least one day.")
    .max(7),
});

export const updateHabitDetailsSchema = z.object({
  habitId: pgUuid("Invalid habit."),
  title: z.string().trim().min(1, "Title is required.").max(140),
  description: z.string().trim().max(500).optional().default(""),
});
