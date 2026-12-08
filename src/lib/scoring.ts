import {
  MAX_SCAN_TEXT_LENGTH,
  RISK_RANGES,
  type IndicatorCategory,
  type RiskLevel,
  type RuleType,
  type Severity,
} from "./constants";

export interface RuleLike {
  id: string;
  name: string;
  category: IndicatorCategory;
  type: RuleType;
  pattern: string;
  severity: Severity;
  weight: number;
  explanation: string;
}

export interface Indicator {
  ruleId: string;
  name: string;
  category: IndicatorCategory;
  severity: Severity;
  weight: number;
  explanation: string;
}

export interface AnalysisResult {
  score: number;
  level: RiskLevel;
  indicators: Indicator[];
  categories: IndicatorCategory[];
  recommendations: string[];
}

/** Bonus bila indikator berasal dari beberapa kategori berbeda (pola penipuan biasanya berlapis). */
export const CATEGORY_DIVERSITY_BONUS = 5;
export const CATEGORY_DIVERSITY_BONUS_MAX = 20;

export function normalizeText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u200b-\u200d\ufeff]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function parseKeywords(pattern: string): string[] {
  return pattern
    .split(/\r?\n/)
    .map((s) => normalizeText(s))
    .filter(Boolean);
}

export function matchRule(rule: RuleLike, original: string, normalized: string): boolean {
  if (rule.type === "KEYWORD") {
    return parseKeywords(rule.pattern).some((k) => normalized.includes(k));
  }
  try {
    return new RegExp(rule.pattern, "i").test(original);
  } catch {
    return false;
  }
}

/** Skor = jumlah bobot indikator unik + bonus keragaman kategori, dibatasi 0..100. */
export function computeScore(items: { category: IndicatorCategory; weight: number }[]): number {
  if (items.length === 0) return 0;
  const sum = items.reduce((acc, i) => acc + Math.max(0, i.weight), 0);
  const categories = new Set(items.map((i) => i.category)).size;
  const bonus = categories > 1 ? Math.min(CATEGORY_DIVERSITY_BONUS_MAX, (categories - 1) * CATEGORY_DIVERSITY_BONUS) : 0;
  return Math.max(0, Math.min(100, Math.round(sum + bonus)));
}

export function levelFromScore(score: number): RiskLevel {
  if (score >= RISK_RANGES.HIGH[0]) return "HIGH";
  if (score >= RISK_RANGES.MEDIUM[0]) return "MEDIUM";
  return "LOW";
}

export function toIndicator(rule: RuleLike): Indicator {
  return {
    ruleId: rule.id,
    name: rule.name,
    category: rule.category,
    severity: rule.severity,
    weight: rule.weight,
    explanation: rule.explanation,
  };
}

export function analyzeText(text: string, rules: RuleLike[], maxLength: number = MAX_SCAN_TEXT_LENGTH): AnalysisResult {
  const input = text.slice(0, maxLength);
  const normalized = normalizeText(input);
  const indicators = rules
    .filter((r) => matchRule(r, input, normalized))
    .map(toIndicator)
    .sort((a, b) => b.weight - a.weight);
  const score = computeScore(indicators);
  const level = levelFromScore(score);
  const categories = Array.from(new Set(indicators.map((i) => i.category)));
  return { score, level, indicators, categories, recommendations: recommendationsFor(level, categories) };
}

const BASE_RECOMMENDATIONS: Record<RiskLevel, string[]> = {
  HIGH: [
    "Jangan klik tautan, buka lampiran, atau membalas pesan ini.",
    "Jangan bagikan OTP, PIN, password, atau data pribadi kepada siapa pun.",
    "Verifikasi lewat kanal resmi yang kamu cari sendiri (aplikasi atau situs resmi), bukan dari kontak di dalam pesan.",
    "Blokir pengirim, lalu laporkan lewat fitur Report Scam atau fitur laporan di platform terkait.",
  ],
  MEDIUM: [
    "Tahan dulu balasan dan verifikasi pengirim lewat kanal resmi.",
    "Periksa setiap tautan dengan URL Checker sebelum membukanya.",
    "Jangan kirim uang atau data sensitif sebelum identitas pengirim terbukti.",
  ],
  LOW: [
    "Tidak ada indikator kuat yang cocok, tetapi hasil ini bukan jaminan pesan aman.",
    "Tetap waspada bila pesan mulai meminta uang, kode verifikasi, atau data pribadi.",
    "Ragu? Verifikasi langsung lewat kanal resmi.",
  ],
};

const CATEGORY_RECOMMENDATIONS: Partial<Record<IndicatorCategory, string>> = {
  OTP_REQUEST: "Kode OTP tidak pernah diminta oleh pihak resmi lewat chat atau telepon. Jangan berikan kepada siapa pun.",
  CREDENTIAL_THEFT: "Jangan masukkan password di halaman yang dibuka dari pesan. Buka aplikasi atau situs resmi secara manual.",
  FINANCIAL_REQUEST: "Jangan transfer uang atas permintaan pesan. Hubungi orang atau lembaga terkait lewat nomor yang sudah kamu kenal.",
  SUSPICIOUS_LINK: "Jangan buka tautan di pesan ini. Salin tautan ke URL Checker untuk analisis tanpa membukanya.",
  IMPERSONATION: "Konfirmasi identitas pengirim lewat panggilan atau kanal lain yang sudah kamu kenal.",
  PRIZE_GIVEAWAY: "Undian resmi tidak meminta biaya atau data pribadi untuk mencairkan hadiah.",
  SUSPICIOUS_EMPLOYMENT: "Perusahaan resmi tidak memungut biaya pendaftaran atau meminta setoran dari pelamar.",
  URGENCY: "Tekanan waktu adalah taktik umum penipuan. Beri dirimu waktu untuk memeriksa.",
};

export function recommendationsFor(level: RiskLevel, categories: IndicatorCategory[]): string[] {
  const extra = categories.map((c) => CATEGORY_RECOMMENDATIONS[c]).filter((s): s is string => Boolean(s));
  return [...BASE_RECOMMENDATIONS[level], ...extra.slice(0, 4)];
}

/** Pemeriksaan sederhana untuk mencegah pola regex yang rawan ReDoS (backtracking berlebihan). */
export function isSafeRegex(pattern: string): { ok: boolean; reason?: string } {
  if (pattern.length === 0) return { ok: false, reason: "Pola tidak boleh kosong." };
  if (pattern.length > 300) return { ok: false, reason: "Pola regex maksimal 300 karakter." };
  try {
    new RegExp(pattern, "i");
  } catch {
    return { ok: false, reason: "Ekspresi reguler tidak valid." };
  }
  if (/\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*[+*{]/.test(pattern)) {
    return { ok: false, reason: "Pola mengandung kuantifier bersarang yang berisiko memperlambat analisis." };
  }
  if (/(\.\*|\.\+)(?:[^|]*)(\.\*|\.\+)(?:[^|]*)(\.\*|\.\+)/.test(pattern)) {
    return { ok: false, reason: "Terlalu banyak wildcard berulang (.* atau .+)." };
  }
  return { ok: true };
}

export function validatePattern(type: RuleType, pattern: string): { ok: boolean; reason?: string } {
  if (type === "REGEX") return isSafeRegex(pattern);
  const keywords = parseKeywords(pattern);
  if (keywords.length === 0) return { ok: false, reason: "Isi minimal satu kata kunci (satu per baris)." };
  if (keywords.length > 100) return { ok: false, reason: "Maksimal 100 kata kunci per aturan." };
  if (keywords.some((k) => k.length < 3)) return { ok: false, reason: "Setiap kata kunci minimal 3 karakter." };
  return { ok: true };
}
