import { ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { adminReportUpdateSchema } from "@/lib/validation/admin";
import { getReport, reviewReport } from "@/services/admin.service";

export const GET = route(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return ok(await getReport(id));
});

export const PATCH = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const data = await parseJson(req, adminReportUpdateSchema);
  return ok(await reviewReport(admin, req, id, data));
});
