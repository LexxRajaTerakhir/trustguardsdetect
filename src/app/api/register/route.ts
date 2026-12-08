import { created, parseJson, route } from "@/server/http";
import { clientIp, enforceRateLimit } from "@/server/rate-limit";
import { registerSchema } from "@/lib/validation/auth";
import { registerUser } from "@/services/user.service";

export const POST = route(async (req) => {
  enforceRateLimit(`register:${clientIp(req)}`, 5, 60 * 60_000);
  const input = await parseJson(req, registerSchema);
  const user = await registerUser(input);
  return created({ id: user.id, name: user.name, email: user.email });
});
