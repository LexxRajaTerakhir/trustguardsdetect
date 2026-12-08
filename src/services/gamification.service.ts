import { BADGES, levelFromXp, levelProgress, unlockedBadgeKeys, type LearningStats } from "@/lib/gamification";
import { SAFETY_GUIDES } from "@/lib/safety-guides";
import { progressRepo } from "@/server/repositories/progress.repo";
import { challengeRepo } from "@/server/repositories/challenge.repo";

export function completedGuideCount(guideProgress: unknown): number {
  const gp = (guideProgress ?? {}) as Record<string, string[]>;
  return SAFETY_GUIDES.filter((g) => g.items.every((i) => gp[g.id]?.includes(i.id))).length;
}

export async function getLearningStats(userId: string): Promise<LearningStats & { attempts: number; correct: number }> {
  const [progress, counts] = await Promise.all([progressRepo.getOrCreate(userId), progressRepo.learningCounts(userId)]);
  return {
    scans: counts.scans,
    challengesSolved: counts.challengesSolved,
    reports: counts.reports,
    guidesCompleted: completedGuideCount(progress.guideProgress),
    level: progress.level,
    xp: progress.xp,
    attempts: counts.attempts,
    correct: counts.correct,
  };
}

/** Membuka badge baru yang sudah memenuhi syarat; mengembalikan badge yang baru terbuka. */
export async function evaluateBadges(userId: string) {
  const stats = await getLearningStats(userId);
  const eligible = unlockedBadgeKeys(stats);
  const existing = new Set((await progressRepo.listAchievements(userId)).map((a) => a.key));
  const fresh = eligible.filter((k) => !existing.has(k));
  if (fresh.length) await progressRepo.unlockMany(userId, fresh);
  return BADGES.filter((b) => fresh.includes(b.key)).map((b) => ({ key: b.key, name: b.name, description: b.description }));
}

export async function awardXp(userId: string, amount: number) {
  const before = await progressRepo.getOrCreate(userId);
  let xp = before.xp;
  let level = before.level;
  if (amount > 0) {
    const updated = await progressRepo.incrementXp(userId, amount);
    xp = updated.xp;
    level = levelFromXp(xp);
    if (level !== updated.level) await progressRepo.setLevel(userId, level);
  }
  const newBadges = await evaluateBadges(userId);
  return { xpAwarded: amount, totalXp: xp, level, leveledUp: level > before.level, newBadges };
}

export async function getAchievements(userId: string) {
  const [stats, unlocked, totalScenarios] = await Promise.all([getLearningStats(userId), progressRepo.listAchievements(userId), challengeRepo.countActive()]);
  const unlockedMap = new Map(unlocked.map((a) => [a.key, a.unlockedAt]));
  const badges = BADGES.map((b) => {
    const value = stats[b.metric];
    return {
      key: b.key,
      name: b.name,
      description: b.description,
      icon: b.icon,
      unlocked: unlockedMap.has(b.key),
      unlockedAt: unlockedMap.get(b.key) ?? null,
      value: Math.min(value, b.target),
      target: b.target,
    };
  });
  return {
    xp: stats.xp,
    ...levelProgress(stats.xp),
    stats: { scans: stats.scans, challengesSolved: stats.challengesSolved, totalScenarios, attempts: stats.attempts, correct: stats.correct, reports: stats.reports, guidesCompleted: stats.guidesCompleted, guidesTotal: SAFETY_GUIDES.length },
    badges,
    history: badges.filter((b) => b.unlocked).sort((a, b) => +new Date(b.unlockedAt!) - +new Date(a.unlockedAt!)),
  };
}
