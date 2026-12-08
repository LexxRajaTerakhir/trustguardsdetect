import { ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { categoryUpdateSchema } from "@/lib/validation/admin";
import { deleteCategory, updateCategory } from "@/services/admin-content.service";

export const PATCH = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  return ok(await updateCategory(admin, req, id, await parseJson(req, categoryUpdateSchema)));
});

export const DELETE = route(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await deleteCategory(admin, req, id);
  return ok({ deleted: true });
});
