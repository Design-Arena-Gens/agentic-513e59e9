import { z } from "zod";

export const QuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  options: z.array(z.string()).min(4).max(6),
  answerIndex: z.number().int().min(0),
  explanation: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  reference: z.string().optional(),
});

export type Question = z.infer<typeof QuestionSchema>;

export const ContentSetSchema = z.object({
  topic: z.string(),
  title: z.string(),
  passage: z.string(),
  questions: z.array(QuestionSchema).min(3),
  createdAt: z.string(),
  generator: z.object({ engine: z.string(), model: z.string().optional(), mode: z.string() }),
});

export type ContentSet = z.infer<typeof ContentSetSchema>;
