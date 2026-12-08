import { XP } from "@/lib/gamification";
import { ApiError } from "@/server/http";
import { removeEvidence, saveEvidence } from "@/server/files";
import { startOfToday } from "@/server/dates";
import { categoryRepo, reportRepo } from "@/server/repositories/report.repo";
import { toPage } from "@/lib/validation/common";
import { awardXp } from "./gamification.service";

export async function createReport(userId: string, input: { categoryId: string; title: string; description: string; incidentDate: string }, file: File | null) {
  const category = await categoryRepo.findById(input.categoryId);
  if (!category || !category.isActive) throw new ApiError(422, "INVALID_CATEGORY", "Kategori tidak valid.", { fieldErrors: { categoryId: ["Kategori tidak valid"] } });

  const evidence = file && file.size > 0 ? await saveEvidence(file) : null;
  const eligible = (await reportRepo.countXpSince(userId, startOfToday())) < XP.REPORT_DAILY_LIMIT;
  const xpAwarded = eligible ? XP.REPORT : 0;

  try {
    const report = await reportRepo.create({
      userId,
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      incidentDate: new Date(`${input.incidentDate}T00:00:00.000Z`),
      status: "PENDING",
      xpAwarded,
      evidencePath: evidence?.path,
      evidenceName: evidence?.name,
      evidenceMime: evidence?.mime,
      evidenceSize: evidence?.size,
    });
    const reward = await awardXp(userId, xpAwarded);
    return { report, reward };
  } catch (e) {
    await removeEvidence(evidence?.path);
    throw e;
  }
}

export async function listReports(userId: string, q: { status?: string; q?: string; category?: string; page: number; pageSize: number }) {
  const { items, total } = await reportRepo.listForUser({ userId, ...q });
  return toPage(items, total, q.page, q.pageSize);
}

/** Pengguna hanya bisa membaca laporannya sendiri; kepemilikan diperiksa di query. */
export async function getOwnedReport(userId: string, id: string) {
  const r = await reportRepo.findOwned(id, userId);
  if (!r) throw new ApiError(404, "NOT_FOUND", "Laporan tidak ditemukan.");
  const { evidencePath, ...rest } = r;
  return { ...rest, hasEvidence: !!evidencePath };
}
