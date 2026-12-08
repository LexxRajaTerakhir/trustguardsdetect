import { created, ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { scenarioInputSchema } from "@/lib/validation/challenge";
import { createScenario, listScenarios } from "@/services/admin-content.service";

export const GET = route(async () => {
  await requireAdmin();
  return ok(await listScenarios());
});

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  return created(await createScenario(admin, req, await parseJson(req, scenarioInputSchema)));
});
