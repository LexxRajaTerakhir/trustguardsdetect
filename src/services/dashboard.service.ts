import { levelProgress } from "@/lib/gamification";
import { SAFETY_GUIDES } from "@/lib/safety-guides";
import { dayKey, lastDays, startOfDayFromKey } from "@/server/dates";
import { challengeRepo } from "@/server/repositories/challenge.repo";
import { progressRepo } from "@/server/repositories/progress.repo";
import { statsRepo } from "@/server/repositories/stats.repo";
import { completedGuideCount } from "./gamification.service";

export async function getOverview(userId: string) {
  const [dist, recentScans, recentAttempts, counts, totalScenarios, progress, achievements] = await Promise.all([
    statsRepo.riskDistribution(userId),
    statsRepo.recentScans(userId, 6),
    statsRepo.recentAttempts(userId, 6),
    progressRepo.learningCounts(userId),
    challengeRepo.countActive(),
    progressRepo.getOrCreate(userId),
    progressRepo.listAchievements(userId),
  ]);

  const recent = [
    ...recentScans.map((s) => ({ type: "scan" as const, id: s.id, title: s.title || "Analisis pesan", level: s.riskLevel, score: s.riskScore, correct: null as boolean | null, createdAt: s.createdAt })),
    ...recentAttempts.map((a) => ({ type: "challenge" as const, id: a.id, title: a.scenario.title, level: null, score: null as number | null, correct: a.isCorrect as boolean | null, createdAt: a.createdAt })),
  ]
    .sort((a, b) => +b.createdAt - +a.createdAt)
    .slice(0, 8);

  return {
    totals: { scans: counts.scans, high: dist.HIGH, medium: dist.MEDIUM, low: dist.LOW },
    distribution: [
      { level: "HIGH", count: dist.HIGH },
      { level: "MEDIUM", count: dist.MEDIUM },
      { level: "LOW", count: dist.LOW },
    ],
    challenge: {
      attempts: counts.attempts,
      correct: counts.correct,
      solved: counts.challengesSolved,
      totalScenarios,
      accuracy: counts.attempts ? Math.round((counts.correct / counts.attempts) * 100) : 0,
    },
    progress: { ...levelProgress(progress.xp), xp: progress.xp, guidesCompleted: completedGuideCount(progress.guideProgress), guidesTotal: SAFETY_GUIDES.length, badges: achievements.length },
    recent,
  };
}

export async function getActivity(userId: string, days: number) {
  const keys = lastDays(days);
  const since = startOfDayFromKey(keys[0]);
  const [scans, attempts] = await Promise.all([statsRepo.scansSince(userId, since), statsRepo.attemptsSince(userId, since)]);
  const map = new Map(keys.map((k) => [k, { date: k, scans: 0, challenges: 0 }]));
  for (const s of scans) { const e = map.get(dayKey(s.createdAt)); if (e) e.scans++; }
  for (const a of attempts) { const e = map.get(dayKey(a.createdAt)); if (e) e.challenges++; }
  return Array.from(map.values());
}
