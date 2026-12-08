import { prisma } from "@/lib/prisma";

export const progressRepo = {
  getOrCreate: (userId: string) => prisma.userProgress.upsert({ where: { userId }, create: { userId }, update: {} }),

  incrementXp: (userId: string, amount: number) =>
    prisma.userProgress.update({ where: { userId }, data: { xp: { increment: amount } } }),

  setLevel: (userId: string, level: number) => prisma.userProgress.update({ where: { userId }, data: { level } }),

  saveGuide: (userId: string, guideProgress: Record<string, string[]>, guideXpClaimed?: string[]) =>
    prisma.userProgress.update({
      where: { userId },
      data: { guideProgress, ...(guideXpClaimed ? { guideXpClaimed } : {}) },
    }),

  listAchievements: (userId: string) =>
    prisma.userAchievement.findMany({ where: { userId }, select: { key: true, unlockedAt: true }, orderBy: { unlockedAt: "desc" } }),

  unlockMany: (userId: string, keys: string[]) =>
    prisma.userAchievement.createMany({ data: keys.map((key) => ({ userId, key })), skipDuplicates: true }),

  async learningCounts(userId: string) {
    const [scans, solved, reports, attempts, correct] = await Promise.all([
      prisma.scanHistory.count({ where: { userId } }),
      prisma.challengeAttempt.findMany({ where: { userId, isCorrect: true }, distinct: ["scenarioId"], select: { scenarioId: true } }),
      prisma.scamReport.count({ where: { userId } }),
      prisma.challengeAttempt.count({ where: { userId } }),
      prisma.challengeAttempt.count({ where: { userId, isCorrect: true } }),
    ]);
    return { scans, challengesSolved: solved.length, reports, attempts, correct };
  },
};
