import { z } from "zod";
import { pgUuid } from "@/lib/validation/uuid";

export const REFLECTION_TYPES = [
  "daily",
  "weekly",
  "monthly",
  "quarterly",
  "freeform",
] as const;

const optionalScore = z
  .union([z.number(), z.string()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === "") return undefined;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isInteger(n) ? n : Number.NaN;
  })
  .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 1 && v <= 5), {
    message: "Score must be between 1 and 5.",
  });

export const createReflectionSchema = z
  .object({
    reflectionType: z.enum(REFLECTION_TYPES).default("daily"),
    periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
    periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
    content: z.string().trim().min(1, "Reflection content is required.").max(10_000),
    mood: optionalScore,
    energy: optionalScore,
    aiContextAllowed: z.boolean().default(false),
  })
  .refine((data) => data.periodEnd >= data.periodStart, {
    message: "Period end cannot be earlier than period start.",
    path: ["periodEnd"],
  });

export const createActivityLogSchema = z.object({
  goalId: pgUuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  activityType: z.string().trim().min(1, "Activity type is required.").max(80),
  durationMinutes: z.coerce.number().int().min(1).max(1440).optional(),
  notes: z.string().trim().max(500).optional().default(""),
});
