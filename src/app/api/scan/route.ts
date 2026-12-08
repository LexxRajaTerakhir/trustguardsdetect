import { created, parseJson, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { saveScanSchema } from "@/lib/validation/scan";
import { saveScan } from "@/services/scan.service";

/** Menyimpan metadata hasil analisis (ID aturan yang cocok). Teks asli hanya diterima dengan persetujuan eksplisit. */
export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`scan:${user.id}`, 30, 60_000);
  const input = await parseJson(req, saveScanSchema);
  return created(await saveScan(user.id, input));
});
