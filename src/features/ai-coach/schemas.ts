import { z } from "zod";
import { pgUuid } from "@/lib/validation/uuid";

export const evidenceItemSchema = z.object({
  metric: z.string().min(1),
  period: z.string().min(1),
  value: z.string().min(1),
});

export const proposedActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_and_schedule_task"),
    title: z.string().trim().min(1).max(160),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/),
    goalId: pgUuid().optional(),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
  }),
  z.object({
    type: z.literal("create_reminder"),
    title: z.string().trim().min(1).max(160),
    body: z.string().trim().max(400).default(""),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^\d{2}:\d{2}$/),
  }),
  z.object({
    type: z.literal("create_task"),
    title: z.string().trim().min(1).max(160),
    goalId: pgUuid().optional(),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    estimatedMinutes: z.number().int().min(5).max(480).optional(),
  }),
  z.object({
    type: z.literal("none"),
  }),
]);

export const coachRecommendationSchema = z.object({
  category: z
    .enum(["planning", "habit", "goal", "review", "general"])
    .default("planning"),
  title: z.string().trim().min(1).max(160),
  rationale: z.string().trim().min(1).max(800),
  suggestedChange: z.string().trim().min(1).max(500),
  expectedBenefit: z.string().trim().min(1).max(400),
  effort: z.enum(["low", "medium", "high"]),
  confidenceLabel: z.enum(["low", "medium", "high"]).default("medium"),
  assumptions: z.array(z.string().min(1)).default([]),
  evidence: z.array(evidenceItemSchema).min(1),
  proposedAction: proposedActionSchema,
  requiresApproval: z.literal(true),
});

export const coachInsightSchema = z.object({
  summary: z.string().trim().min(1).max(1200),
  observations: z
    .array(
      z.object({
        statement: z.string().trim().min(1),
        evidence: z.array(evidenceItemSchema).min(1),
        limitation: z.string().trim().optional(),
      }),
    )
    .max(5),
  recommendations: z.array(coachRecommendationSchema).max(3),
  questionsForUser: z.array(z.string().trim().min(1)).max(4),
});

export type ProposedAction = z.infer<typeof proposedActionSchema>;
export type CoachRecommendation = z.infer<typeof coachRecommendationSchema>;
export type CoachInsight = z.infer<typeof coachInsightSchema>;

export const coachRequestSchema = z.object({
  mode: z.enum(["on_demand", "weekly"]).default("on_demand"),
  question: z.string().trim().max(1000).optional().default(""),
});
