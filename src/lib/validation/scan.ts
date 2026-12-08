import { z } from "zod";
import { MAX_SCAN_TEXT_LENGTH, RISK_LEVELS } from "../constants";
import { dateOnlySchema, idSchema, paginationSchema, searchSchema } from "./common";

export const saveScanSchema = z
  .object({
    title: z.string().trim().max(120).optional(),
    ruleIds: z.array(idSchema).max(100),
    textLength: z.number().int().min(0).max(MAX_SCAN_TEXT_LENGTH),
    saveRawText: z.boolean().default(false),
    originalText: z.string().max(MAX_SCAN_TEXT_LENGTH).optional(),
  })
  .refine((d) => !d.originalText || d.saveRawText, {
    path: ["saveRawText"],
    message: "Persetujuan eksplisit diperlukan untuk menyimpan teks asli",
  });

export const scanHistoryQuerySchema = paginationSchema.extend({
  q: searchSchema,
  risk: z.enum(RISK_LEVELS).optional(),
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
  sort: z.enum(["newest", "oldest", "score_desc", "score_asc"]).default("newest"),
});

export const urlCheckSchema = z.object({ url: z.string().trim().min(1, "URL wajib diisi").max(2048, "URL terlalu panjang") });

export const activityQuerySchema = z.object({ days: z.coerce.number().int().refine((n) => [7, 14, 30].includes(n), "days harus 7, 14, atau 30").default(14) });
