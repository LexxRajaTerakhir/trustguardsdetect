import { analyzeUrl, isPrivateOrLocalHost, levelFromUrlScore, type UrlAnalysis } from "@/lib/url-analysis";

export interface Reputation {
  status: "not_configured" | "skipped" | "clean" | "flagged" | "error";
  provider?: string;
  threats?: string[];
  message: string;
}

/**
 * Cek reputasi lewat Google Safe Browsing (opsional). Server TIDAK pernah mengakses URL pengguna;
 * URL hanya dikirim sebagai data ke endpoint tetap milik Google, sehingga tidak ada risiko SSRF.
 */
async function checkReputation(analysis: UrlAnalysis): Promise<Reputation> {
  const key = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!key) return { status: "not_configured", message: "Layanan reputasi eksternal belum dikonfigurasi. Hasil hanya berdasarkan analisis heuristik." };
  if (!analysis.valid || !analysis.normalizedUrl || !analysis.hostname) return { status: "skipped", message: "URL tidak valid." };
  if (isPrivateOrLocalHost(analysis.hostname)) {
    return { status: "skipped", message: "Alamat lokal/privat tidak dikirim ke layanan pihak ketiga." };
  }
  try {
    const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        client: { clientId: "trustguard", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url: analysis.normalizedUrl }],
        },
      }),
    });
    if (!res.ok) return { status: "error", provider: "Google Safe Browsing", message: "Layanan reputasi sedang tidak dapat dihubungi. Hasil heuristik tetap berlaku." };
    const body = (await res.json()) as { matches?: { threatType: string }[] };
    const threats = Array.from(new Set((body.matches ?? []).map((m) => m.threatType)));
    if (threats.length) return { status: "flagged", provider: "Google Safe Browsing", threats, message: "URL tercatat pada daftar ancaman layanan reputasi. Jangan buka tautan ini." };
    return { status: "clean", provider: "Google Safe Browsing", message: "Tidak ditemukan pada daftar ancaman layanan ini. Ini bukan jaminan bahwa tautan aman." };
  } catch {
    return { status: "error", provider: "Google Safe Browsing", message: "Layanan reputasi tidak merespons. Hasil heuristik tetap berlaku." };
  }
}

export async function checkUrl(url: string) {
  const analysis = analyzeUrl(url);
  const reputation = await checkReputation(analysis);
  // Bila reputasi eksternal menandai URL, naikkan level minimal ke HIGH.
  if (analysis.valid && reputation.status === "flagged") {
    analysis.riskScore = Math.max(analysis.riskScore, 80);
    analysis.riskLevel = levelFromUrlScore(analysis.riskScore);
  }
  return { analysis, reputation };
}
