import { z } from "zod";
import { created, ok, parseJson, parseQuery, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { INDICATOR_CATEGORIES } from "@/lib/constants";
import { ruleInputSchema } from "@/lib/validation/admin";
import { searchSchema } from "@/lib/validation/common";
import { createRule, listRules } from "@/services/admin-content.service";

const query = z.object({ q: searchSchema, category: z.enum(INDICATOR_CATEGORIES).optional(), active: z.enum(["true", "false"]).optional() });

export const GET = route(async (req) => {
  await requireAdmin();
  const q = parseQuery(req, query);
  return ok(await listRules({ q: q.q, category: q.category, active: q.active === undefined ? undefined : q.active === "true" }));
});

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  return created(await createRule(admin, req, await parseJson(req, ruleInputSchema)));
});
