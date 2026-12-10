import { z } from "zod";

export const aiStructuredResponseSchema = z.object({
  summary: z.string().min(10),
  conditions: z.array(
    z.object({
      metric: z.string(),
      reading: z.string(),
      interpretation: z.string(),
      timestamp: z.string(),
    })
  ),
  impact_assessments: z.array(
    z.object({
      domain: z.string(),
      level: z.string(),
      explanation: z.string(),
      uncertainty: z.string(),
    })
  ),
  official_alerts: z.array(
    z.object({
      code: z.string(),
      summary: z.string(),
      issued_at: z.string(),
    })
  ),
  evidence: z.array(
    z.object({
      source: z.string(),
      url: z.string(),
      timestamp: z.string(),
      observation: z.string(),
    })
  ),
  confidence: z.string(),
  limitations: z.string(),
  recommended_monitoring: z.array(z.string()),
});

export const analyzeRequestSchema = z.object({
  focus: z.enum(["overview", "event", "comparison", "impact"]).default("overview"),
  eventId: z.string().optional(),
  eventType: z.enum(["flare", "cme", "alert"]).optional(),
  customPromptContext: z.string().max(1500).optional(),
});

export const chatRequestSchema = z.object({
  question: z.string().min(2).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(12)
    .optional(),
});

export const briefingRequestSchema = z.object({
  horizon: z.enum(["morning", "evening", "shift-handover"]).default("morning"),
});

export const reportGenerateSchema = z.object({
  title: z.string().min(3).max(140).optional(),
  eventRefId: z.string().optional(),
  includeAi: z.boolean().default(true),
});
