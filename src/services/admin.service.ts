import { ApiError } from "@/server/http";
import { dayKey, lastDays, startOfDayFromKey } from "@/server/dates";
import { toPage } from "@/lib/validation/common";
import { activityRepo } from "@/server/repositories/activity.repo";
import { reportRepo } from "@/server/repositories/report.repo";
import { statsRepo } from "@/server/repositories/stats.repo";
import { userRepo } from "@/server/repositories/user.repo";
import { logAdminAction } from "./activity.service";

export async function getAdminOverview() {
  const keys = lastDays(14);
  const since = startOfDayFromKey(keys[0]);
  const [totals, risk, reportStatus, scans, users, reports, recentLogs] = await Promise.all([
    statsRepo.adminTotals(),
    statsRepo.adminRisk(),
    statsRepo.adminReportStatus(),
    statsRepo.adminScansSince(since),
    statsRepo.adminUsersSince(since),
    statsRepo.adminReportsSince(since),
    activityRepo.recent(8),
  ]);
  const map = new Map(keys.map((k) => [k, { date: k, scans: 0, users: 0, reports: 0 }]));
  for (const s of scans) { const e = map.get(dayKey(s.createdAt)); if (e) e.scans++; }
  for (const u of users) { const e = map.get(dayKey(u.createdAt)); if (e) e.users++; }
  for (const r of reports) { const e = map.get(dayKey(r.createdAt)); if (e) e.reports++; }
  return {
    totals,
    distribution: [
      { level: "HIGH", count: risk.HIGH },
      { level: "MEDIUM", count: risk.MEDIUM },
      { level: "LOW", count: risk.LOW },
    ],
    reportStatus,
    activity: Array.from(map.values()),
    recentLogs,
  };
}

export async function listUsers(q: { q?: string; role?: "USER" | "ADMIN"; status?: "ACTIVE" | "SUSPENDED"; page: number; pageSize: number }) {
  const { items, total } = await userRepo.listAdmin(q);
  return toPage(items, total, q.page, q.pageSize);
}

export async function getUser(id: string) {
  const user = await userRepo.detailAdmin(id);
  if (!user) throw new ApiError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
  return user;
}

export async function updateUser(admin: { id: string }, req: Request, id: string, data: { role?: "USER" | "ADMIN"; status?: "ACTIVE" | "SUSPENDED" }) {
  if (id === admin.id) throw new ApiError(400, "SELF_MODIFICATION", "Anda tidak dapat mengubah role atau status akun Anda sendiri.");
  const target = await userRepo.findPublic(id);
  if (!target) throw new ApiError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
  const updated = await userRepo.update(id, data);
  if (data.role && data.role !== target.role) await logAdminAction(admin.id, req, "USER_ROLE_CHANGED", "User", id, { email: target.email, from: target.role, to: data.role });
  if (data.status && data.status !== target.status) await logAdminAction(admin.id, req, "USER_STATUS_CHANGED", "User", id, { email: target.email, from: target.status, to: data.status });
  return updated;
}

export async function listReports(q: { status?: string; q?: string; category?: string; page: number; pageSize: number }) {
  const { items, total } = await reportRepo.listAdmin(q);
  return toPage(items, total, q.page, q.pageSize);
}

export async function getReport(id: string) {
  const r = await reportRepo.findById(id);
  if (!r) throw new ApiError(404, "NOT_FOUND", "Laporan tidak ditemukan.");
  const { evidencePath, ...rest } = r;
  return { ...rest, hasEvidence: !!evidencePath };
}

export async function reviewReport(admin: { id: string }, req: Request, id: string, data: { status: "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | "CLOSED"; adminNote?: string }) {
  const existing = await reportRepo.findById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Laporan tidak ditemukan.");
  await reportRepo.update(id, { status: data.status, adminNote: data.adminNote ?? existing.adminNote, reviewedById: admin.id, reviewedAt: new Date() });
  await logAdminAction(admin.id, req, "REPORT_STATUS_UPDATED", "ScamReport", id, { title: existing.title, from: existing.status, to: data.status, noteChanged: data.adminNote !== undefined && data.adminNote !== existing.adminNote });
  return getReport(id);
}

export async function listLogs(q: { action?: string; q?: string; page: number; pageSize: number }) {
  const [{ items, total }, actions] = await Promise.all([activityRepo.list(q), activityRepo.distinctActions()]);
  return { ...toPage(items, total, q.page, q.pageSize), actions };
}
