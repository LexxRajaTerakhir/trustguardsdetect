import type { Prisma } from "@prisma/client";
import { activityRepo } from "@/server/repositories/activity.repo";
import { clientIp } from "@/server/rate-limit";

/** Mencatat tindakan administratif penting. Kegagalan pencatatan tidak boleh menggagalkan aksi utama. */
export async function logAdminAction(
  adminId: string,
  req: Request,
  action: string,
  targetType: string,
  targetId?: string | null,
  details?: Prisma.InputJsonValue,
) {
  try {
    await activityRepo.create({ adminId, action, targetType, targetId: targetId ?? null, details: details ?? undefined, ipAddress: clientIp(req).slice(0, 64) });
  } catch (e) {
    console.error("[activity-log] gagal mencatat:", e);
  }
}
