import { notFound, ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { deleteHistory, getHistoryDetail } from "@/services/scan.service";

export const GET = route(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const scan = await getHistoryDetail(user.id, id);
  if (!scan) notFound("Riwayat analisis");
  return ok(scan);
});

export const DELETE = route(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  if (!(await deleteHistory(user.id, id))) notFound("Riwayat analisis");
  return ok({ deleted: true });
});
