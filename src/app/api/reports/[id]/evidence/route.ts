import { notFound, route } from "@/server/http";
import { requireUser } from "@/server/guards";
import { readEvidence } from "@/server/files";
import { reportRepo } from "@/server/repositories/report.repo";

/** Unduh bukti: hanya pemilik laporan atau admin. File disajikan sebagai attachment + nosniff. */
export const GET = route(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const report = await reportRepo.findById(id);
  if (!report || !report.evidencePath || (report.userId !== user.id && user.role !== "ADMIN")) notFound("Bukti");
  const buf = await readEvidence(report.evidencePath!);
  const name = encodeURIComponent(report.evidenceName ?? "bukti");
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": report.evidenceMime ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
});
