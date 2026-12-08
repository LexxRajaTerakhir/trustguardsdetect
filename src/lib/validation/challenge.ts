import { z } from "zod";
import { DIFFICULTIES } from "../constants";
import { idSchema, paginationSchema } from "./common";

export const answerSchema = z.object({ scenarioId: idSchema, optionId: idSchema });

export const challengeQuerySchema = z.object({
  category: idSchema.optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  /** Bila diisi: kembalikan sejumlah skenario acak dengan urutan jawaban teracak. */
  random: z.coerce.number().int().min(1).max(50).optional(),
});

export const attemptsQuerySchema = paginationSchema;

const optionInput = z.object({
  id: idSchema.optional(),
  text: z.string().trim().min(1, "Teks pilihan wajib diisi").max(500),
  isCorrect: z.boolean(),
  feedback: z.string().trim().max(500).nullish(),
});

export const scenarioInputSchema = z
  .object({
    title: z.string().trim().min(5, "Judul minimal 5 karakter").max(150),
    description: z.string().trim().min(20, "Deskripsi minimal 20 karakter").max(3000),
    categoryId: idSchema,
    difficulty: z.enum(DIFFICULTIES),
    explanation: z.string().trim().min(10, "Penjelasan minimal 10 karakter").max(2000),
    isActive: z.boolean().default(true),
    options: z.array(optionInput).min(2, "Minimal 2 pilihan jawaban").max(6, "Maksimal 6 pilihan jawaban"),
  })
  .refine((d) => d.options.filter((o) => o.isCorrect).length === 1, {
    path: ["options"],
    message: "Harus ada tepat satu jawaban benar",
  });

export type ScenarioInput = z.infer<typeof scenarioInputSchema>;
