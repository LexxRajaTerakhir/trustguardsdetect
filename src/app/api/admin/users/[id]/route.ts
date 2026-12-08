import { ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { adminUserUpdateSchema } from "@/lib/validation/admin";
import { getUser, updateUser } from "@/services/admin.service";

export const GET = route(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return ok(await getUser(id));
});

export const PATCH = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const data = await parseJson(req, adminUserUpdateSchema);
  return ok(await updateUser(admin, req, id, data));
});
