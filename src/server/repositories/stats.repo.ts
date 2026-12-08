import { prisma } from "@/lib/prisma";

export const statsRepo = {
  riskDistribution: async (userId: string) => {
    const rows = await prisma.scanHistory.groupBy({ by: ["riskLevel"], where: { userId }, _count: { _all: true } });
    const map = { LOW: 0, MEDIUM: 0, HIGH: 0 } as Record<"LOW" | "MEDIUM" | "HIGH", number>;
    for (const r of rows) map[r.riskLevel] = r._count._all;
    return map;
  },

  recentScans: (userId: string, take: number) =>
    prisma.scanHistory.findMany({ where: { userId }, select: { id: true, title: true, riskLevel: true, riskScore: true, createdAt: true }, orderBy: { createdAt: "desc" }, take }),

  recentAttempts: (userId: string, take: number) =>
    prisma.challengeAttempt.findMany({
      where: { userId },
      select: { id: true, isCorrect: true, createdAt: true, scenario: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take,
    }),

  scansSince: (userId: string, since: Date) =>
    prisma.scanHistory.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } }),

  attemptsSince: (userId: string, since: Date) =>
    prisma.challengeAttempt.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } }),

  // ── Admin ──
  async adminTotals() {
    const [users, active, suspended, admins, scans, attempts, reports, rules, scenarios] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { status: "SUSPENDED" } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.scanHistory.count(),
      prisma.challengeAttempt.count(),
      prisma.scamReport.count(),
      prisma.detectionRule.count({ where: { isActive: true } }),
      prisma.challengeScenario.count({ where: { isActive: true } }),
    ]);
    return { users, active, suspended, admins, scans, attempts, reports, rules, scenarios };
  },

  adminRisk: async () => {
    const rows = await prisma.scanHistory.groupBy({ by: ["riskLevel"], _count: { _all: true } });
    const map = { LOW: 0, MEDIUM: 0, HIGH: 0 } as Record<"LOW" | "MEDIUM" | "HIGH", number>;
    for (const r of rows) map[r.riskLevel] = r._count._all;
    return map;
  },

  adminReportStatus: async () => {
    const rows = await prisma.scamReport.groupBy({ by: ["status"], _count: { _all: true } });
    return rows.map((r) => ({ status: r.status, count: r._count._all }));
  },

  adminScansSince: (since: Date) => prisma.scanHistory.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  adminUsersSince: (since: Date) => prisma.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  adminReportsSince: (since: Date) => prisma.scamReport.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
};
