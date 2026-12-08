import { ok, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { scanHistoryQuerySchema } from "@/lib/validation/scan";
import { listHistory } from "@/services/scan.service";

export const GET = route(async (req) => {
  const user = await requireUser();
  return ok(await listHistory(user.id, parseQuery(req, scanHistoryQuerySchema)));
});
