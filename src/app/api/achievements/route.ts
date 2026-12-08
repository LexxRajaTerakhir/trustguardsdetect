import { ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { getAchievements } from "@/services/gamification.service";

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await getAchievements(user.id));
});
