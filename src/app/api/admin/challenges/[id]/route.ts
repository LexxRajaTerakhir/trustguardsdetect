import { ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { scenarioInputSchema } from "@/lib/validation/challenge";
import { deleteScenario, updateScenario } from "@/services/admin-content.service";

export const PUT = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  return ok(await updateScenario(admin, req, id, await parseJson(req, scenarioInputSchema)));
});

export const DELETE = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await deleteScenario(admin, req, id);
  return ok({ deleted: true });
});
