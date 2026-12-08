import bcrypt from "bcryptjs";

const COST = 12;
// Hash tiruan agar waktu respons login tidak membocorkan apakah email terdaftar.
const DUMMY_HASH = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8e0o8Q6bV5Zl1l0yQ5sXn0Z2cYQz3a";

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(plain, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(plain, hash);
}
