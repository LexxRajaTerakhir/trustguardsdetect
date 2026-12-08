import { ok, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { getActiveRules } from "@/services/scan.service";

/** Aturan deteksi aktif untuk analisis lokal di browser. Tidak menerima teks pengguna. */
export const GET = route(async () => {
  await requireUser();
  return ok(await getActiveRules());
});
