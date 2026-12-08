import type { Difficulty } from "./constants";

/** Aturan XP. Setiap sumber punya batas supaya XP tidak bisa diperoleh tanpa akhir. */
export const XP = {
  /** Simpan hasil scan (min. panjang teks 20) — maksimal 5 scan ber-XP per hari. */
  SCAN_SAVED: 5,
  SCAN_DAILY_LIMIT: 5,
  SCAN_MIN_TEXT: 20,
  /** Jawaban benar pertama pada tiap skenario (sekali seumur hidup per skenario). */
  CHALLENGE: { EASY: 10, MEDIUM: 15, HARD: 20 } as Record<Difficulty, number>,
  /** Laporan terkirim — maksimal 3 laporan ber-XP per hari. */
  REPORT: 15,
  REPORT_DAILY_LIMIT: 3,
  /** Menyelesaikan seluruh checklist satu panduan — sekali per panduan. */
  GUIDE: 20,
} as const;

export function xpRequiredForLevel(level: number): number {
  return 50 * level * (level - 1); // L1=0, L2=100, L3=300, L4=600, L5=1000 …
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= xpRequiredForLevel(level + 1)) level++;
  return level;
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const base = xpRequiredForLevel(level);
  const next = xpRequiredForLevel(level + 1);
  return {
    level,
    xpIntoLevel: xp - base,
    xpForNext: next - base,
    percent: Math.min(100, Math.round(((xp - base) / (next - base)) * 100)),
  };
}

export interface LearningStats {
  scans: number;
  challengesSolved: number;
  reports: number;
  guidesCompleted: number;
  level: number;
  xp: number;
}

export interface BadgeDef {
  key: string;
  name: string;
  description: string;
  icon: "eye" | "scan" | "target" | "puzzle" | "search" | "flag" | "shield" | "award" | "trending" | "star";
  metric: keyof LearningStats;
  target: number;
}

export const BADGES: BadgeDef[] = [
  { key: "first_scan", name: "Pengamat pertama", description: "Simpan 1 hasil analisis pesan.", icon: "eye", metric: "scans", target: 1 },
  { key: "scanner_10", name: "Analis rutin", description: "Simpan 10 hasil analisis pesan.", icon: "scan", metric: "scans", target: 10 },
  { key: "first_solve", name: "Langkah pertama", description: "Jawab 1 skenario challenge dengan benar.", icon: "target", metric: "challengesSolved", target: 1 },
  { key: "solve_5", name: "Pemecah kasus", description: "Jawab 5 skenario berbeda dengan benar.", icon: "puzzle", metric: "challengesSolved", target: 5 },
  { key: "solve_10", name: "Detektif digital", description: "Jawab 10 skenario berbeda dengan benar.", icon: "search", metric: "challengesSolved", target: 10 },
  { key: "first_report", name: "Pelapor waspada", description: "Kirim 1 laporan penipuan.", icon: "flag", metric: "reports", target: 1 },
  { key: "guide_1", name: "Siap tanggap", description: "Selesaikan 1 checklist Safety Guide.", icon: "shield", metric: "guidesCompleted", target: 1 },
  { key: "guide_all", name: "Pakar respons insiden", description: "Selesaikan semua checklist Safety Guide.", icon: "award", metric: "guidesCompleted", target: 4 },
  { key: "level_3", name: "Naik kelas", description: "Capai level 3.", icon: "trending", metric: "level", target: 3 },
  { key: "level_5", name: "Penjaga tepercaya", description: "Capai level 5.", icon: "star", metric: "level", target: 5 },
];

export function unlockedBadgeKeys(stats: LearningStats): string[] {
  return BADGES.filter((b) => stats[b.metric] >= b.target).map((b) => b.key);
}
