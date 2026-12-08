import { ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { getOverview } from "@/services/dashboard.service";

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await getOverview(user.id));
});
