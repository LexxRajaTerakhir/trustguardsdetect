import { cache } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/types";
import { ApiError } from "./http";

/**
 * Mengambil pengguna dari sesi lalu memverifikasi ulang ke database, sehingga perubahan
 * role / status akun (mis. diblokir admin) berlaku segera, bukan menunggu JWT kedaluwarsa.
 * `cache` hanya menghindari query ganda dalam satu render server; tidak menyimpan antar request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, status: true, autoSaveScans: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return user;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sesi berakhir. Silakan login kembali.");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "FORBIDDEN", "Anda tidak memiliki akses ke fitur ini.");
  return user;
}
