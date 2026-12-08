import { ApiError } from "@/server/http";
import { hashPassword, verifyPassword } from "@/server/password";
import { userRepo } from "@/server/repositories/user.repo";
import type { RegisterInput } from "@/lib/validation/auth";

export async function registerUser(input: RegisterInput) {
  if (await userRepo.findByEmail(input.email)) {
    throw new ApiError(409, "EMAIL_TAKEN", "Email sudah terdaftar. Silakan login atau gunakan email lain.", { fieldErrors: { email: ["Email sudah terdaftar"] } });
  }
  // Role selalu USER: tidak ada input role dari klien.
  return userRepo.createWithProgress({ name: input.name, email: input.email, passwordHash: await hashPassword(input.password) });
}

export async function updateProfile(userId: string, data: { name?: string; autoSaveScans?: boolean }) {
  return userRepo.update(userId, data);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const row = await userRepo.getPasswordHash(userId);
  if (!(await verifyPassword(currentPassword, row?.passwordHash))) {
    throw new ApiError(422, "WRONG_PASSWORD", "Password saat ini salah.", { fieldErrors: { currentPassword: ["Password saat ini salah"] } });
  }
  await userRepo.update(userId, { passwordHash: await hashPassword(newPassword) });
}
