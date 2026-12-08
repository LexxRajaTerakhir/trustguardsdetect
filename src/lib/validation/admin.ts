import { z } from "zod";
import { ACCOUNT_STATUSES, INDICATOR_CATEGORIES, REPORT_STATUSES, ROLES, RISK_LEVELS, RULE_TYPES } from "../constants";
import { validatePattern } from "../scoring";
import { idSchema, paginationSchema, searchSchema } from "./common";

export const adminUserQuerySchema = paginationSchema.extend({
  q: searchSchema,
  role: z.enum(ROLES).optional(),
  status: z.enum(ACCOUNT_STATUSES).optional(),
});

export const adminUserUpdateSchema = z
  .object({ role: z.enum(ROLES).optional(), status: z.enum(ACCOUNT_STATUSES).optional() })
  .refine((d) => d.role !== undefined || d.status !== undefined, { message: "Tidak ada perubahan yang dikirim" });

export const adminReportUpdateSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  adminNote: z.string().trim().max(2000).optional(),
});

export const ruleInputSchema = z
  .object({
    name: z.string().trim().min(3, "Nama minimal 3 karakter").max(120),
    category: z.enum(INDICATOR_CATEGORIES),
    type: z.enum(RULE_TYPES),
    pattern: z.string().max(4000, "Pola terlalu panjang"),
    severity: z.enum(RISK_LEVELS),
    weight: z.coerce.number().int().min(1, "Bobot minimal 1").max(40, "Bobot maksimal 40"),
    explanation: z.string().trim().min(5, "Penjelasan minimal 5 karakter").max(500),
    isActive: z.boolean().default(true),
  })
  .superRefine((d, ctx) => {
    const r = validatePattern(d.type, d.pattern);
    if (!r.ok) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["pattern"], message: r.reason ?? "Pola tidak valid" });
  });

export const ruleUpdateSchema = z.object({ isActive: z.boolean() }).strict().or(ruleInputSchema);

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().default(true),
});

export const categoryUpdateSchema = z.object({ isActive: z.boolean() }).strict().or(categoryInputSchema);

export const adminReportQuerySchema = paginationSchema.extend({
  q: searchSchema,
  status: z.enum(REPORT_STATUSES).optional(),
  category: idSchema.optional(),
});

export const logsQuerySchema = paginationSchema.extend({
  action: z.string().trim().max(60).optional(),
  q: searchSchema,
});
