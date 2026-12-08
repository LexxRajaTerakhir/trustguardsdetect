import { RISK_RANGES, type RiskLevel, type Severity } from "./constants";

export interface UrlIndicator {
  id: string;
  name: string;
  severity: Severity;
  weight: number;
  explanation: string;
}

export interface UrlAnalysis {
  valid: boolean;
  error?: string;
  input: string;
  normalizedUrl?: string;
  protocol?: string;
  isHttps?: boolean;
  hostname?: string;
  registrableDomain?: string;
  subdomainCount?: number;
  riskScore: number;
  riskLevel: RiskLevel;
  indicators: UrlIndicator[];
  limitations: string[];
}

export const URL_LIMITATIONS = [
  "Analisis ini bersifat heuristik dan hanya membaca teks URL; tautan tidak dibuka dan isi halaman tidak diperiksa.",
  "HTTPS hanya berarti koneksi terenkripsi, bukan jaminan situs aman. Situs penipuan pun bisa memakai HTTPS.",
  "Skor bukan probabilitas penipuan dan bukan bukti pasti. Tidak adanya indikator tidak berarti tautan aman.",
];

/** Domain resmi untuk deteksi peniruan brand. Domain di luar daftar ini yang memuat nama brand dianggap mencurigakan. */
export const BRAND_DOMAINS: Record<string, string[]> = {
  bca: ["bca.co.id", "klikbca.com"],
  klikbca: ["bca.co.id", "klikbca.com"],
  bri: ["bri.co.id"],
  bni: ["bni.co.id"],
  mandiri: ["bankmandiri.co.id"],
  dana: ["dana.id"],
  ovo: ["ovo.id"],
  gopay: ["gopay.co.id", "gojek.com"],
  gojek: ["gojek.com"],
  shopee: ["shopee.co.id", "shopee.com"],
  tokopedia: ["tokopedia.com"],
  lazada: ["lazada.co.id", "lazada.com"],
  traveloka: ["traveloka.com"],
  whatsapp: ["whatsapp.com", "whatsapp.net", "wa.me"],
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  tiktok: ["tiktok.com"],
  linkedin: ["linkedin.com"],
  google: ["google.com", "google.co.id"],
  microsoft: ["microsoft.com", "live.com"],
  apple: ["apple.com", "icloud.com"],
  netflix: ["netflix.com"],
  paypal: ["paypal.com"],
  telkomsel: ["telkomsel.com"],
  pegadaian: ["pegadaian.co.id"],
};

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
  "rebrand.ly", "s.id", "shorturl.at", "rb.gy", "tiny.cc", "bit.do", "t.ly",
]);

const SUSPICIOUS_TLDS = new Set([
  "zip", "mov", "top", "xyz", "click", "tk", "gq", "cf", "ml", "ga", "icu", "work", "support", "cam", "rest", "monster", "country", "loan", "men",
]);

const RISKY_WORDS = [
  "login", "signin", "verify", "verifikasi", "secure", "update", "akun", "account", "bantuan", "support",
  "hadiah", "claim", "klaim", "otp", "password", "banking", "wallet", "refund", "promo", "gratis", "undian",
];

const DANGEROUS_EXTENSIONS = [".apk", ".exe", ".scr", ".msi", ".bat", ".cmd", ".jar", ".vbs", ".ps1"];

const SECOND_LEVEL = new Set(["co", "com", "net", "org", "or", "go", "ac", "web", "my", "sch", "mil", "biz"]);

export function levelFromUrlScore(score: number): RiskLevel {
  if (score >= RISK_RANGES.HIGH[0]) return "HIGH";
  if (score >= RISK_RANGES.MEDIUM[0]) return "MEDIUM";
  return "LOW";
}

export function getRegistrableDomain(host: string): string {
  const labels = host.split(".");
  if (labels.length <= 2) return host;
  const tld = labels[labels.length - 1];
  const sld = labels[labels.length - 2];
  if (tld.length === 2 && SECOND_LEVEL.has(sld)) return labels.slice(-3).join(".");
  return labels.slice(-2).join(".");
}

export function isIpHost(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[");
}

/** Host lokal/privat: tidak boleh dikirim ke layanan pihak ketiga dan tidak pernah diakses server. */
export function isPrivateOrLocalHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".lan")) return true;
  if (h.startsWith("[")) return true; // IPv6 literal: diperlakukan sebagai non-publik
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return !h.includes(".");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

function deLeet(s: string): string[] {
  const base = s.replace(/0/g, "o").replace(/3/g, "e").replace(/5/g, "s").replace(/4/g, "a").replace(/\$/g, "s");
  return [base.replace(/1/g, "l"), base.replace(/1/g, "i")];
}

function isOfficial(registrable: string, brand: string): boolean {
  return (BRAND_DOMAINS[brand] ?? []).some((d) => registrable === d || registrable.endsWith(`.${d}`));
}

function detectBrandImpersonation(
  host: string,
  registrable: string,
  path: string,
): UrlIndicator | null {
  // Jika domain terdaftar milik brand resmi mana pun, tidak ada peniruan.
  for (const brand of Object.keys(BRAND_DOMAINS)) {
    if (isOfficial(registrable, brand)) return null;
  }
  const sld = registrable.split(".")[0];
  const subdomainPart = host.slice(0, Math.max(0, host.length - registrable.length));

  for (const brand of Object.keys(BRAND_DOMAINS)) {
    const variants = deLeet(sld).map((v) => v.replace(/-/g, ""));
    if (variants.includes(brand)) {
      return {
        id: "brand-lookalike",
        name: "Domain meniru brand",
        severity: "HIGH",
        weight: 30,
        explanation: `Nama domain "${sld}" menyerupai brand ${brand} tetapi bukan domain resminya.`,
      };
    }
    if (brand.length >= 6) {
      const near = variants.some((v) => levenshtein(v, brand) <= (brand.length >= 8 ? 2 : 1));
      if (near) {
        return {
          id: "brand-typosquat",
          name: "Domain mirip brand (typosquatting)",
          severity: "HIGH",
          weight: 30,
          explanation: `Nama domain "${sld}" hanya berbeda sedikit dari brand ${brand}. Penipu sering memakai salah ketik yang sengaja dibuat.`,
        };
      }
    }
    const tokens = sld.split("-");
    if (tokens.some((t) => t === brand || (brand.length >= 4 && t.includes(brand)))) {
      return {
        id: "brand-in-domain",
        name: "Nama brand dicampur kata lain",
        severity: "HIGH",
        weight: 25,
        explanation: `Domain memuat nama brand ${brand} bersama kata lain, tetapi bukan domain resmi ${brand}.`,
      };
    }
    if (subdomainPart.split(".").some((l) => l === brand || (brand.length >= 4 && l.includes(brand)))) {
      return {
        id: "brand-in-subdomain",
        name: "Nama brand di subdomain",
        severity: "HIGH",
        weight: 30,
        explanation: `Nama brand ${brand} muncul di subdomain, padahal domain utamanya (${registrable}) bukan milik ${brand}.`,
      };
    }
  }
  for (const brand of Object.keys(BRAND_DOMAINS)) {
    if (brand.length >= 4 && path.includes(brand)) {
      return {
        id: "brand-in-path",
        name: "Nama brand pada path URL",
        severity: "MEDIUM",
        weight: 12,
        explanation: `Nama brand ${brand} ada di path URL, tetapi domain utamanya bukan milik ${brand}.`,
      };
    }
  }
  return null;
}

function invalid(input: string, error: string): UrlAnalysis {
  return { valid: false, error, input, riskScore: 0, riskLevel: "LOW", indicators: [], limitations: URL_LIMITATIONS };
}

export function analyzeUrl(raw: string): UrlAnalysis {
  const input = raw.trim();
  if (!input) return invalid(input, "URL tidak boleh kosong.");
  if (input.length > 2048) return invalid(input, "URL terlalu panjang (maksimal 2048 karakter).");
  if (/\s/.test(input)) return invalid(input, "URL tidak boleh mengandung spasi.");
  if (/^(javascript|data|vbscript|file|blob):/i.test(input)) {
    return invalid(input, "Skema URL berbahaya atau tidak didukung. Hanya http dan https yang dianalisis.");
  }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input);
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !hasScheme && !/^[^/?#]+:\d+/.test(input)) {
    return invalid(input, "Format URL tidak valid. Gunakan bentuk seperti https://contoh.com/halaman.");
  }

  let url: URL;
  try {
    url = new URL(hasScheme ? input : `http://${input}`);
  } catch {
    return invalid(input, "Format URL tidak valid. Gunakan bentuk seperti https://contoh.com/halaman.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return invalid(input, "Hanya URL http dan https yang dapat dianalisis.");
  }

  const host = url.hostname.toLowerCase();
  const ip = isIpHost(host);
  if (!ip && !host.includes(".")) return invalid(input, "Domain tidak valid: tidak ada akhiran domain (misal .com).");

  const registrable = ip ? host : getRegistrableDomain(host);
  const labels = host.split(".");
  const subdomainCount = ip ? 0 : Math.max(0, labels.length - registrable.split(".").length);
  const tld = labels[labels.length - 1];
  const path = `${url.pathname}${url.search}`.toLowerCase();
  const indicators: UrlIndicator[] = [];
  const add = (i: UrlIndicator) => indicators.push(i);

  if (!hasScheme) {
    add({ id: "no-scheme", name: "Skema tidak disebutkan", severity: "LOW", weight: 3, explanation: "URL tidak menyebut http/https; skema diasumsikan saat analisis." });
  } else if (url.protocol === "http:") {
    add({ id: "no-https", name: "Tidak memakai HTTPS", severity: "MEDIUM", weight: 15, explanation: "Koneksi tidak terenkripsi. Data yang diketik di situs ini bisa disadap." });
  }
  if (url.username || url.password) {
    add({ id: "userinfo", name: "Ada kredensial/“@” di URL", severity: "HIGH", weight: 25, explanation: "Bagian sebelum tanda @ sering dipakai untuk menyamarkan tujuan sebenarnya sebuah tautan." });
  }
  if (ip) {
    add({ id: "ip-host", name: "Alamat IP sebagai domain", severity: "HIGH", weight: 25, explanation: "Layanan resmi hampir selalu memakai nama domain, bukan alamat IP mentah." });
  }
  if (host.includes("xn--")) {
    add({ id: "punycode", name: "Domain memakai punycode (xn--)", severity: "HIGH", weight: 20, explanation: "Punycode dapat dipakai untuk menampilkan karakter yang tampak mirip huruf biasa (serangan homograf)." });
  } else if (/[^\x00-\x7F]/.test(input.split(/[/?#]/)[hasScheme ? 2 : 0] ?? "")) {
    add({ id: "non-ascii", name: "Karakter non-ASCII pada domain", severity: "HIGH", weight: 20, explanation: "Karakter yang tampak seperti huruf Latin tetapi berbeda bisa menyamarkan domain palsu." });
  }
  if (!ip && SUSPICIOUS_TLDS.has(tld)) {
    add({ id: "suspicious-tld", name: `Akhiran domain .${tld} sering disalahgunakan`, severity: "MEDIUM", weight: 12, explanation: "Akhiran domain ini kerap dipakai untuk situs sekali pakai. Bukan bukti, hanya sinyal tambahan." });
  }
  if (SHORTENERS.has(registrable)) {
    add({ id: "shortener", name: "Layanan pemendek URL", severity: "MEDIUM", weight: 15, explanation: "Tujuan sebenarnya disembunyikan. Gunakan fitur pratinjau pemendek URL atau tanyakan tautan aslinya." });
  }
  if (subdomainCount >= 3) {
    add({ id: "many-subdomains", name: "Terlalu banyak subdomain", severity: "MEDIUM", weight: 10, explanation: "Banyak lapisan subdomain dipakai untuk membuat nama brand terlihat di awal alamat." });
  }
  const hyphens = (host.match(/-/g) ?? []).length;
  if (hyphens >= 3) {
    add({ id: "many-hyphens", name: "Banyak tanda hubung pada domain", severity: "LOW", weight: 8, explanation: "Domain panjang bertanda hubung sering dipakai untuk meniru nama layanan resmi." });
  }
  if (host.length > 40) {
    add({ id: "long-host", name: "Nama domain sangat panjang", severity: "LOW", weight: 6, explanation: "Nama domain yang panjang dapat menyembunyikan bagian pentingnya." });
  }
  if (url.port && !((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80"))) {
    add({ id: "odd-port", name: "Port tidak standar", severity: "MEDIUM", weight: 8, explanation: "Situs umum jarang memakai port khusus pada tautan yang dikirim ke pengguna." });
  }
  if (DANGEROUS_EXTENSIONS.some((ext) => url.pathname.toLowerCase().endsWith(ext))) {
    add({ id: "download", name: "Tautan mengarah ke file yang dapat dieksekusi", severity: "HIGH", weight: 25, explanation: "File seperti .apk atau .exe dari sumber tak dikenal berisiko memasang malware. Pasang aplikasi hanya dari toko resmi." });
  }
  const hostWords = RISKY_WORDS.filter((w) => host.includes(w));
  const pathWords = RISKY_WORDS.filter((w) => !host.includes(w) && path.includes(w));
  if (hostWords.length) {
    add({ id: "risky-host-words", name: "Kata pemancing pada domain", severity: "MEDIUM", weight: Math.min(16, hostWords.length * 8), explanation: `Domain memuat kata seperti ${hostWords.slice(0, 3).join(", ")} yang lazim dipakai untuk memancing pengguna.` });
  }
  if (pathWords.length) {
    add({ id: "risky-path-words", name: "Kata pemancing pada path", severity: "LOW", weight: Math.min(10, pathWords.length * 5), explanation: `Path memuat kata seperti ${pathWords.slice(0, 3).join(", ")}.` });
  }
  if ((input.match(/%[0-9a-f]{2}/gi) ?? []).length >= 5) {
    add({ id: "encoded", name: "Banyak karakter ter-encode", severity: "LOW", weight: 6, explanation: "Encoding berlebihan kadang dipakai untuk menyembunyikan isi tautan." });
  }
  if (input.length > 150) {
    add({ id: "long-url", name: "URL sangat panjang", severity: "LOW", weight: 5, explanation: "URL yang sangat panjang dapat menyembunyikan bagian penting atau parameter pelacakan." });
  }
  if (!ip) {
    const brand = detectBrandImpersonation(host, registrable, path);
    if (brand) add(brand);
  }

  const riskScore = Math.min(100, indicators.reduce((s, i) => s + i.weight, 0));
  return {
    valid: true,
    input,
    normalizedUrl: url.href,
    protocol: url.protocol.replace(":", ""),
    isHttps: url.protocol === "https:",
    hostname: host,
    registrableDomain: registrable,
    subdomainCount,
    riskScore,
    riskLevel: levelFromUrlScore(riskScore),
    indicators: indicators.sort((a, b) => b.weight - a.weight),
    limitations: URL_LIMITATIONS,
  };
}
