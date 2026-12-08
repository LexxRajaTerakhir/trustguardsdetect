import { created, ok, parseJson, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { answerSchema, attemptsQuerySchema } from "@/lib/validation/challenge";
import { answer, listAttempts } from "@/services/challenge.service";

export const GET = route(async (req) => {
  const user = await requireUser();
  const q = parseQuery(req, attemptsQuerySchema);
  return ok(await listAttempts(user.id, q.page, q.pageSize));
});

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`attempt:${user.id}`, 60, 60_000);
  const { scenarioId, optionId } = await parseJson(req, answerSchema);
  return created(await answer(user.id, scenarioId, optionId));
});
