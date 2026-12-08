import { created, ok, parseJson, route } from "@/server/http";
import { requireAdmin } from "@/server/guards";
import { categoryInputSchema } from "@/lib/validation/admin";
import { createCategory, listCategories } from "@/services/admin-content.service";

export const GET = route(async () => {
  await requireAdmin();
  return ok(await listCategories());
});

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  return created(await createCategory(admin, req, await parseJson(req, categoryInputSchema)));
});
