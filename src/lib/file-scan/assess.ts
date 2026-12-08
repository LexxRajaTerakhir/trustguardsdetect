import { analyzeText, computeScore, levelFromScore, recommendationsFor, type AnalysisResult, type RuleLike } from "../scoring";
import { analyzeUrl, getRegistrableDomain, type UrlAnalysis } from "../url-analysis";
import type { RiskLevel } from "../constants";
import { MAX_FILE_TEXT_LENGTH, type DocumentLink, type Extraction, type FileFinding } from "./types";

export type Verdict = "DANGEROUS" | "SUSPICIOUS" | "NO_INDICATOR" | "UNVERIFIABLE";

export const VERDICT_LABEL: Record<Verdict, string> = {
  DANGEROUS: "Tidak aman — kemungkinan besar penipuan atau berbahaya",
  SUSPICIOUS: "Mencurigakan — verifikasi dulu sebelum bertindak",
  NO_INDICATOR: "Tidak ditemukan tanda penipuan",
  UNVERIFIABLE: "Belum bisa dipastikan",
};

export interface CheckedLink {
  url: string;
  label?: string;
  analysis: UrlAnalysis;
}

export interface FileAssessment {
  verdict: Verdict;
  score: number;
  level: RiskLevel;
  textResult: AnalysisResult;
  findings: FileFinding[];
  links: CheckedLink[];
  recommendations: string[];
}

const MAX_LINKS = 50;
const MIN_READABLE_CHARS = 20;
/** Skor URL di bawah ini dianggap sinyal terlalu lemah untuk menaikkan skor file. */
const MIN_URL_SCORE = 15;

const URL_IN_TEXT =
  /(?<![@\w.-])(?:https?:\/\/|www\.)[^\s<>"'`{}|\\^]+|(?<![@\w.\/-])(?:[a-z0-9-]+\.)+(?:com|id|net|org|xyz|top|click|icu|tk|ly|gd|cc|me|info|online|site|shop|support|link|vip)\/[^\s<>"'`{}|\\^]*/gi;

export function extractUrls(text: string): string[] {
  const found = (text.match(URL_IN_TEXT) ?? []).map((u) => u.replace(/[.,;:!?)\]}>]+$/, ""));
  return Array.from(new Set(found));
}

function domainOf(value: string): string | null {
  const m = value.trim().match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?(?:[\/?#]\S*)?$/i);
  return m ? getRegistrableDomain(m[1].toLowerCase().replace(/^www\./, "")) : null;
}

/** Teks tautan menampilkan satu domain, tetapi sebenarnya menuju domain lain. */
export function findLinkMismatch(links: DocumentLink[]): DocumentLink | undefined {
  return links.find((l) => {
    if (!l.label) return false;
    const shown = domainOf(l.label);
    const real = domainOf(l.url);
    if (!shown) return false;
    return real ? shown !== real : /^https?:/i.test(l.url);
  });
}

/** Aturan deteksi ditulis untuk Bahasa Indonesia; teks beraksara lain tidak bisa dinilai. */
export function isMostlyNonLatin(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters > 0 && latin / letters < 0.5;
}

export function assessFile(extraction: Extraction, rules: RuleLike[]): FileAssessment {
  const linkTexts = extraction.links.map((l) => l.url);
  // Tautan tersembunyi ikut dicocokkan dengan aturan (pemendek URL, domain berisiko, dll).
  const combined = [extraction.text, ...linkTexts].join("\n");
  const textResult = analyzeText(combined, rules, MAX_FILE_TEXT_LENGTH);

  const labels = new Map<string, string | undefined>();
  for (const l of extraction.links) if (/^(https?:\/\/|www\.)/i.test(l.url)) labels.set(l.url, l.label);
  for (const u of extractUrls(extraction.text)) if (!labels.has(u)) labels.set(u, undefined);
  const links = Array.from(labels)
    .slice(0, 500)
    .map(([url, label]) => ({ url, label, analysis: analyzeUrl(url) }))
    .filter((l) => l.analysis.valid)
    .sort((a, b) => b.analysis.riskScore - a.analysis.riskScore)
    .slice(0, MAX_LINKS);

  const findings = [...extraction.findings];
  if (findLinkMismatch(extraction.links)) {
    findings.push({ id: "link-mismatch", name: "Tautan menyamar", severity: "HIGH", weight: 40, explanation: "Alamat yang tertulis di dokumen berbeda dengan alamat tujuan sebenarnya." });
  }

  const topUrl = links[0]?.analysis.riskScore ?? 0;
  const urlScore = topUrl >= MIN_URL_SCORE ? topUrl : 0;
  const fileScore = findings.reduce((s, f) => s + f.weight, 0);
  const score = Math.min(100, Math.max(urlScore, textResult.score + fileScore + Math.round(urlScore / 2)));
  const level = levelFromScore(score);

  const readable = extraction.text.replace(/\s+/g, "").length >= MIN_READABLE_CHARS;
  const verdict: Verdict =
    level === "HIGH" ? "DANGEROUS" : level === "MEDIUM" ? "SUSPICIOUS" : !readable || !extraction.complete || isMostlyNonLatin(extraction.text) ? "UNVERIFIABLE" : "NO_INDICATOR";

  const recommendations =
    verdict === "UNVERIFIABLE"
      ? ["Isi file tidak terbaca atau tidak bisa dinilai seluruhnya, jadi jangan anggap file ini aman.", "Pastikan pengirimnya dan tanyakan lewat kanal resmi sebelum mengikuti instruksi apa pun.", "Bila berupa gambar, coba unggah yang lebih jelas atau salin teksnya ke tab Teks."]
      : recommendationsFor(level, textResult.categories);

  return { verdict, score, level, textResult, findings, links, recommendations };
}

/** Skor indikator teks saja (yang bisa disimpan ke riwayat). */
export const textOnlyScore = (r: AnalysisResult) => computeScore(r.indicators);
