import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { getAdminOverview } from "@/services/admin.service";

export const GET = route(async () => {
  await requireAdmin();
  return ok(await getAdminOverview());
});
