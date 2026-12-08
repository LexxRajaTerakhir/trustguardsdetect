import { ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { getOwnedReport } from "@/services/report.service";

export const GET = route(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  return ok(await getOwnedReport(user.id, id));
});
