import { ok, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { activityQuerySchema } from "@/lib/validation/scan";
import { getActivity } from "@/services/dashboard.service";

export const GET = route(async (req) => {
  const user = await requireUser();
  const { days } = parseQuery(req, activityQuerySchema);
  return ok(await getActivity(user.id, days));
});
