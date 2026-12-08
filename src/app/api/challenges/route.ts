import { ok, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { challengeQuerySchema } from "@/lib/validation/challenge";
import { listForUser } from "@/services/challenge.service";

export const GET = route(async (req) => {
  const user = await requireUser();
  return ok(await listForUser(user.id, parseQuery(req, challengeQuerySchema)));
});
