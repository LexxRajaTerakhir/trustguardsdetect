# Dokumentasi Database

MySQL + Prisma. Sumber kebenaran: `prisma/schema.prisma`. Semua ID memakai `cuid()` (VARCHAR 191).

## Model dan relasi

| Model | Fungsi | Relasi / aturan hapus |
|---|---|---|
| `User` | Akun; `role` (USER/ADMIN), `status` (ACTIVE/SUSPENDED), `autoSaveScans` | `email` unik. Hapus user → cascade ke scan, attempt, laporan, progres, achievement, akun/sesi Auth.js |
| `Account`, `Session`, `VerificationToken` | Tabel standar Auth.js | Disiapkan untuk OAuth/email; belum dipakai (login Credentials + JWT) |
| `DetectionRule` | Aturan heuristik (kategori, tipe KEYWORD/REGEX, severity, bobot, penjelasan, aktif) | `name` unik. Hapus aturan → `ScanIndicator.ruleId` jadi NULL (riwayat tetap utuh) |
| `ScanHistory` | Metadata analisis: skor, level, panjang teks, jumlah indikator, teks asli (opsional + `rawTextConsent`), `xpAwarded` | Milik `User` (cascade). Index `(userId, createdAt)`, `(userId, riskLevel)` |
| `ScanIndicator` | Salinan indikator saat scan (nama, kategori, severity, bobot, penjelasan) | Cascade dari `ScanHistory`; SetNull dari `DetectionRule` |
| `ScamCategory` | Kategori penipuan | `slug` unik. Restrict bila masih dipakai laporan/skenario |
| `ChallengeScenario` | Skenario, kesulitan, penjelasan, aktif | Milik `ScamCategory` (Restrict) |
| `ChallengeOption` | Pilihan jawaban, `isCorrect`, `feedback`, `position` | Cascade dari skenario |
| `ChallengeAttempt` | Jawaban pengguna, `isCorrect`, `xpAwarded` | Cascade dari user & skenario; SetNull dari opsi |
| `ScamReport` | Laporan: kategori, judul, deskripsi, tanggal kejadian, status, catatan admin, metadata bukti | Milik `User` (cascade), `ScamCategory` (Restrict), reviewer `User` (SetNull) |
| `UserProgress` | XP, level, progres checklist guide (`guideProgress`), klaim XP guide | 1:1 dengan `User` |
| `UserAchievement` | Badge terbuka | Unik `(userId, key)` |
| `AdminActivityLog` | Tindakan admin: pelaku, aksi, objek, detail JSON, IP | Admin: Restrict (log tidak hilang bila akun dihapus) |

## Enum

`Role`, `AccountStatus`, `RiskLevel`, `Severity`, `IndicatorCategory` (URGENCY, FINANCIAL_REQUEST, CREDENTIAL_THEFT, OTP_REQUEST, SUSPICIOUS_LINK, IMPERSONATION, PRIZE_GIVEAWAY, SUSPICIOUS_EMPLOYMENT), `RuleType`, `Difficulty`, `ReportStatus` (PENDING, UNDER_REVIEW, VERIFIED, REJECTED, CLOSED).

## Seed (`npm run db:seed`, idempoten)

- 8 kategori, 30 aturan deteksi, 13 skenario challenge fiktif (4 pilihan, tepat satu benar, penjelasan + umpan balik).
- Memakai `upsert … update: {}` / cek judul: **tidak menimpa** perubahan admin.
- Admin dibuat hanya bila `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` diisi.
- Konten edukasi Safety Guide berada di `src/lib/safety-guides.ts`.

## Catatan

- Pencarian `contains` mengikuti collation MySQL (utf8mb4_unicode_ci → tidak peka huruf besar/kecil).
- Agregasi harian memakai `APP_TIMEZONE_OFFSET_MINUTES` (default WIB).
- Migrasi dihasilkan dengan `npx prisma migrate dev --name init` terhadap MySQL nyata.
