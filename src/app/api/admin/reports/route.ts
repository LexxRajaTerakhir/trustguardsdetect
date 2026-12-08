import { ok, parseQuery, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { adminReportQuerySchema } from "@/lib/validation/admin";
import { listReports } from "@/services/admin.service";

export const GET = route(async (req) => {
  await requireAdmin();
  return ok(await listReports(parseQuery(req, adminReportQuerySchema)));
});
