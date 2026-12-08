import { ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { categoryRepo } from "@/server/repositories/report.repo";

export const GET = route(async () => {
  await requireUser();
  return ok(await categoryRepo.listActive());
});
