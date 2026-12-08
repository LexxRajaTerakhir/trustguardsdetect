import { ok, parseJson, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { changePasswordSchema } from "@/lib/validation/auth";
import { changePassword } from "@/services/user.service";

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`pwd:${user.id}`, 5, 15 * 60_000);
  const { currentPassword, newPassword } = await parseJson(req, changePasswordSchema);
  await changePassword(user.id, currentPassword, newPassword);
  return ok({ changed: true });
});
