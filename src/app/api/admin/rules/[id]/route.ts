import { ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { ruleUpdateSchema } from "@/lib/validation/admin";
import { deleteRule, updateRule } from "@/services/admin-content.service";

export const PATCH = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  return ok(await updateRule(admin, req, id, await parseJson(req, ruleUpdateSchema)));
});

export const DELETE = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await deleteRule(admin, req, id);
  return ok({ deleted: true });
});
