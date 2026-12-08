import { ok, parseQuery, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { logsQuerySchema } from "@/lib/validation/admin";
import { listLogs } from "@/services/admin.service";

export const GET = route(async (req) => {
  await requireAdmin();
  return ok(await listLogs(parseQuery(req, logsQuerySchema)));
});
