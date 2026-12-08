import { computeScore, levelFromScore, toIndicator, recommendationsFor, type RuleLike } from "@/lib/scoring";
import { XP } from "@/lib/gamification";
import { redactSecrets } from "@/lib/privacy";
import { ruleRepo } from "@/server/repositories/rule.repo";
import { scanRepo } from "@/server/repositories/scan.repo";
import { startOfToday, startOfDayFromKey, endOfDayFromKey } from "@/server/dates";
import { awardXp } from "./gamification.service";
import { toPage } from "@/lib/validation/common";
import type { z } from "zod";
import type { saveScanSchema, scanHistoryQuerySchema } from "@/lib/validation/scan";

type RuleRow = Awaited<ReturnType<typeof ruleRepo.listActive>>[number];
const toRuleLike = (r: RuleRow): RuleLike => ({ id: r.id, name: r.name, category: r.category, type: r.type, pattern: r.pattern, severity: r.severity, weight: r.weight, explanation: r.explanation });

/** Aturan aktif dikirim ke browser agar analisis berjalan lokal. Teks pengguna tidak dikirim ke server. */
export async function getActiveRules(): Promise<RuleLike[]> {
  return (await ruleRepo.listActive()).map(toRuleLike);
}

/**
 * Menyimpan METADATA hasil analisis. Server menghitung ulang skor dari ID aturan (bukan memercayai
 * skor dari klien). Teks asli hanya disimpan bila ada persetujuan eksplisit, dan sudah disamarkan.
 */
export async function saveScan(userId: string, input: z.output<typeof saveScanSchema>) {
  const rules = (await ruleRepo.findActiveByIds(Array.from(new Set(input.ruleIds)))).map(toRuleLike);
  const indicators = rules.map(toIndicator);
  const riskScore = computeScore(indicators);
  const riskLevel = levelFromScore(riskScore);

  const storeRaw = input.saveRawText && !!input.originalText;
  const eligibleForXp =
    input.textLength >= XP.SCAN_MIN_TEXT && (await scanRepo.countXpSince(userId, startOfToday())) < XP.SCAN_DAILY_LIMIT;
  const xpAwarded = eligibleForXp ? XP.SCAN_SAVED : 0;

  const scan = await scanRepo.create({
    userId,
    title: input.title || null,
    riskScore,
    riskLevel,
    textLength: input.textLength,
    indicatorCount: indicators.length,
    originalText: storeRaw ? redactSecrets(input.originalText!) : null,
    rawTextConsent: storeRaw,
    xpAwarded,
    indicators: {
      create: indicators.map((i) => ({ ruleId: i.ruleId, name: i.name, category: i.category, severity: i.severity, weight: i.weight, explanation: i.explanation })),
    },
  });
  const reward = await awardXp(userId, xpAwarded);
  return { id: scan.id, riskScore, riskLevel, indicatorCount: indicators.length, rawTextStored: storeRaw, reward };
}

export async function listHistory(userId: string, q: z.output<typeof scanHistoryQuerySchema>) {
  const { items, total } = await scanRepo.list({
    userId,
    q: q.q,
    risk: q.risk,
    from: q.from ? startOfDayFromKey(q.from) : undefined,
    to: q.to ? endOfDayFromKey(q.to) : undefined,
    sort: q.sort,
    page: q.page,
    pageSize: q.pageSize,
  });
  return toPage(items, total, q.page, q.pageSize);
}

export async function getHistoryDetail(userId: string, id: string) {
  const scan = await scanRepo.findOwned(id, userId);
  if (!scan) return null;
  const categories = Array.from(new Set(scan.indicators.map((i) => i.category)));
  return { ...scan, recommendations: recommendationsFor(scan.riskLevel, categories) };
}

export const deleteHistory = (userId: string, id: string) => scanRepo.deleteOwned(id, userId);
