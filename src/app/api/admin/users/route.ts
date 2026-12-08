import { ok, parseQuery, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { adminUserQuerySchema } from "@/lib/validation/admin";
import { listUsers } from "@/services/admin.service";

export const GET = route(async (req) => {
  await requireAdmin();
  return ok(await listUsers(parseQuery(req, adminUserQuerySchema)));
});
