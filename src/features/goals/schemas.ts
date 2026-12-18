import { z } from "zod";

export const DOMAIN_COLOURS = [
  "slate",
  "teal",
  "sage",
  "amber",
  "stone",
  "indigo",
] as const;

export const GOAL_METRIC_TYPES = [
  "milestone",
  "boolean",
  "count",
  "duration",
  "quantity",
  "qualitative",
] as const;

export const GOAL_STATUSES = [
  "draft",
  "active",
  "paused",
  "completed",
  "archived",
] as const;

export const REVIEW_CADENCES = [
  "daily",
  "weekly",
  "monthly",
  "quarterly",
] as const;

export const MILESTONE_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "skipped",
] as const;

export const TASK_STATUSES = [
  "inbox",
  "planned",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

const optionalDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
  .optional()
  .or(z.literal("").transform(() => undefined));

const optionalNonNegativeNumber = z
  .union([z.number(), z.string()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === "") return undefined;
    const parsed = typeof val === "number" ? val : Number(val);
    return Number.isNaN(parsed) ? Number.NaN : parsed;
  })
  .refine((val) => val === undefined || (!Number.isNaN(val) && val >= 0), {
    message: "Value must be a non-negative number.",
  });

export const createDomainSchema = z.object({
  name: z.string().trim().min(1, "Domain name is required.").max(80),
  description: z.string().trim().max(400).optional().default(""),
  colourToken: z.enum(DOMAIN_COLOURS).default("teal"),
});

export const createVisionSchema = z
  .object({
    title: z.string().trim().min(1, "Vision title is required.").max(120),
    statement: z.string().trim().max(1000).optional().default(""),
    startDate: optionalDateString,
    targetDate: optionalDateString,
  })
  .refine(
    (data) =>
      !data.startDate || !data.targetDate || data.targetDate >= data.startDate,
    {
      message: "Target date cannot be earlier than start date.",
      path: ["targetDate"],
    },
  );

export const goalInputSchema = z
  .object({
    domainId: z.string().uuid("Select a valid life domain."),
    visionId: z
      .string()
      .uuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    title: z.string().trim().min(1, "Goal title is required.").max(140),
    description: z.string().trim().max(1000).optional().default(""),
    motivation: z.string().trim().max(500).optional().default(""),
    specificOutcome: z.string().trim().max(500).optional().default(""),
    metricType: z.enum(GOAL_METRIC_TYPES).default("milestone"),
    targetValue: optionalNonNegativeNumber,
    currentValue: optionalNonNegativeNumber,
    baselineValue: optionalNonNegativeNumber,
    unit: z
      .string()
      .trim()
      .max(40)
      .optional()
      .transform((v) => (v === "" ? undefined : v)),
    startDate: optionalDateString,
    targetDate: optionalDateString,
    status: z.enum(GOAL_STATUSES).default("active"),
    reviewCadence: z.enum(REVIEW_CADENCES).default("weekly"),
  })
  .refine(
    (data) =>
      !data.startDate || !data.targetDate || data.targetDate >= data.startDate,
    {
      message: "Target date cannot be earlier than start date.",
      path: ["targetDate"],
    },
  );

export const goalStatusSchema = z.enum(GOAL_STATUSES);

export const milestoneInputSchema = z.object({
  goalId: z.string().uuid("Invalid goal."),
  title: z.string().trim().min(1, "Milestone title is required.").max(140),
  description: z.string().trim().max(600).optional().default(""),
  dueDate: optionalDateString,
  status: z.enum(MILESTONE_STATUSES).default("pending"),
});

export const milestoneStatusSchema = z.enum(MILESTONE_STATUSES);

export const taskInputSchema = z.object({
  goalId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  milestoneId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  title: z.string().trim().min(1, "Task title is required.").max(160),
  description: z.string().trim().max(600).optional().default(""),
  status: z.enum(TASK_STATUSES).default("inbox"),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  estimatedMinutes: z
    .union([z.number(), z.string()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === "") return undefined;
      const parsed = typeof val === "number" ? val : Number(val);
      return Number.isInteger(parsed) ? parsed : Number.NaN;
    })
    .refine((val) => val === undefined || (!Number.isNaN(val) && val > 0), {
      message: "Estimated minutes must be a positive whole number.",
    }),
});

export const taskStatusSchema = z.enum(TASK_STATUSES);
