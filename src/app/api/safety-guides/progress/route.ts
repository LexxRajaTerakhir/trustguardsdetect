import { z } from "zod";
import { ok, parseJson, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { getGuideProgress, setGuideItem } from "@/services/guide.service";

const schema = z.object({ guideId: z.string().min(1).max(60), itemId: z.string().min(1).max(60), checked: z.boolean() });

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await getGuideProgress(user.id));
});

export const PUT = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`guide:${user.id}`, 120, 60_000);
  const { guideId, itemId, checked } = await parseJson(req, schema);
  return ok(await setGuideItem(user.id, guideId, itemId, checked));
});
