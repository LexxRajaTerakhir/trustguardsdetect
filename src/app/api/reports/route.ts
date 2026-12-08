import { ApiError, created, ok, parseQuery, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { enforceRateLimit } from "@/server/rate-limit";
import { MAX_EVIDENCE_BYTES } from "@/lib/constants";
import { createReportSchema, reportListQuerySchema } from "@/lib/validation/report";
import { createReport, listReports } from "@/services/report.service";

export const GET = route(async (req) => {
  const user = await requireUser();
  return ok(await listReports(user.id, parseQuery(req, reportListQuerySchema)));
});

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`report:${user.id}`, 5, 10 * 60_000);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_EVIDENCE_BYTES + 300_000) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", `Ukuran total permintaan terlalu besar (bukti maksimal ${MAX_EVIDENCE_BYTES / 1024 / 1024} MB).`);
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "INVALID_FORM", "Form tidak valid.");
  }
  const str = (k: string) => String(form.get(k) ?? "");
  const input = createReportSchema.parse({ categoryId: str("categoryId"), title: str("title"), description: str("description"), incidentDate: str("incidentDate") });
  const entry = form.get("evidence");
  const file = entry instanceof File && entry.size > 0 ? entry : null;
  return created(await createReport(user.id, input, file));
});
