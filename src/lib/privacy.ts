const FILLER = String.raw`(?:\s+(?:saya|anda|kamu|ku|nya|adalah|is|yaitu|nomor|no\.?|baru|lama))*`;
const SEP = String.raw`\s*[:=\-]?\s*`;

/** Label kode (OTP/PIN/CVV/token) diikuti nilai yang memuat angka. */
const CODE_LABEL = new RegExp(
  String.raw`\b(kode\s+otp|kode\s+verifikasi|otp|kode|pin|cvv|cvc|token)\b${FILLER}${SEP}([A-Za-z0-9\-]*\d[A-Za-z0-9\-]*)`,
  "gi",
);

/** Label password/sandi diikuti nilai apa pun. */
const PASSWORD_LABEL = new RegExp(
  String.raw`\b(password|passwd|pass|kata\s*sandi|sandi)\b${FILLER}${SEP}([^\s,;]+)`,
  "gi",
);

const OTP_CONTEXT = /\b(otp|kode|pin|verifikasi|token)\b/i;

/**
 * Menyamarkan password, OTP, nomor kartu, dan kode angka sebelum teks (dengan persetujuan)
 * disimpan. Tidak sempurna — karena itu teks asli hanya disimpan bila pengguna setuju.
 */
export function redactSecrets(text: string): string {
  let out = text.replace(CODE_LABEL, (_m, label: string) => `${label}: [DISAMARKAN]`);
  out = out.replace(PASSWORD_LABEL, (_m, label: string) => `${label}: [DISAMARKAN]`);
  out = out.replace(/\b(?:\d[ -]?){13,19}\b/g, "[NOMOR-KARTU-DISAMARKAN]");
  if (OTP_CONTEXT.test(text)) {
    out = out.replace(/(?<![\d.,])\d{4,8}(?![\d.,])/g, "[KODE-DISAMARKAN]");
  }
  return out;
}
