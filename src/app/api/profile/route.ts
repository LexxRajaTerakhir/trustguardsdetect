import { notFound, ok, parseJson, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { levelProgress } from "@/lib/gamification";
import { profileUpdateSchema } from "@/lib/validation/auth";
import { userRepo } from "@/server/repositories/user.repo";
import { progressRepo } from "@/server/repositories/progress.repo";
import { updateProfile } from "@/services/user.service";

export const GET = route(async () => {
  const user = await requireUser();
  const [profile, progress] = await Promise.all([userRepo.findPublic(user.id), progressRepo.getOrCreate(user.id)]);
  if (!profile) notFound("Pengguna");
  return ok({ ...profile, progress: levelProgress(progress.xp), xp: progress.xp });
});

/** Hanya name & autoSaveScans yang bisa diubah; role/status/email tidak diterima dari klien. */
export const PATCH = route(async (req) => {
  const user = await requireUser();
  const data = await parseJson(req, profileUpdateSchema);
  return ok(await updateProfile(user.id, data));
});
