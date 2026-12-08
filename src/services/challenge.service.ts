import { XP } from "@/lib/gamification";
import { buildSession } from "@/lib/practice";
import { ApiError } from "@/server/http";
import { challengeRepo } from "@/server/repositories/challenge.repo";
import { categoryRepo } from "@/server/repositories/report.repo";
import { toPage } from "@/lib/validation/common";
import { awardXp } from "./gamification.service";

export async function listForUser(userId: string, query: { category?: string; difficulty?: "EASY" | "MEDIUM" | "HARD"; random?: number }) {
  const { random, ...filters } = query;
  const [scenarios, solved, categories] = await Promise.all([
    challengeRepo.listActive(filters),
    challengeRepo.solvedScenarioIds(userId),
    categoryRepo.listActive(),
  ]);
  const solvedSet = new Set(solved);
  const picked = random ? buildSession(scenarios, random) : scenarios;
  return { scenarios: picked.map((s) => ({ ...s, solved: solvedSet.has(s.id) })), categories };
}

export async function answer(userId: string, scenarioId: string, optionId: string) {
  const scenario = await challengeRepo.findWithOptions(scenarioId);
  if (!scenario) throw new ApiError(404, "NOT_FOUND", "Skenario tidak ditemukan atau sudah tidak aktif.");
  const chosen = scenario.options.find((o) => o.id === optionId);
  if (!chosen) throw new ApiError(422, "INVALID_OPTION", "Pilihan jawaban bukan bagian dari skenario ini.");
  const correct = scenario.options.find((o) => o.isCorrect);

  // XP hanya untuk jawaban benar PERTAMA pada skenario tersebut; mengulang tidak menambah XP.
  const alreadyRewarded = await challengeRepo.hasRewardedAttempt(userId, scenarioId);
  const xp = chosen.isCorrect && !alreadyRewarded ? XP.CHALLENGE[scenario.difficulty] : 0;

  await challengeRepo.createAttempt({ userId, scenarioId, optionId, isCorrect: chosen.isCorrect, xpAwarded: xp });
  const reward = await awardXp(userId, xp);

  return {
    isCorrect: chosen.isCorrect,
    correctOptionId: correct?.id ?? null,
    explanation: scenario.explanation,
    chosenFeedback: chosen.feedback ?? null,
    xpAwarded: xp,
    repeatNoXp: chosen.isCorrect && alreadyRewarded,
    reward,
  };
}

export async function listAttempts(userId: string, page: number, pageSize: number) {
  const { items, total } = await challengeRepo.listAttempts(userId, page, pageSize);
  return toPage(items, total, page, pageSize);
}
