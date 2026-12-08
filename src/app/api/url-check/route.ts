import { ok, parseJson, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { urlCheckSchema } from "@/lib/validation/scan";
import { checkUrl } from "@/services/url-check.service";

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`url:${user.id}`, 30, 60_000);
  const { url } = await parseJson(req, urlCheckSchema);
  return ok(await checkUrl(url));
});
