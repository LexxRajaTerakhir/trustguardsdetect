# TRUSTGUARD — Think Before You Trust

Aplikasi web untuk mengenali pesan mencurigakan, memeriksa URL, belajar keamanan digital, melaporkan dugaan penipuan, dan memilih tindakan yang tepat saat menghadapi ancaman digital.

> **Status:** lihat [PANDUAN-UPDATE.md](./PANDUAN-UPDATE.md) untuk fitur terbaru dan [TESTING.md](./TESTING.md) untuk apa yang benar-benar diuji.

## Fitur

**Pengguna:** Overview (agregasi database), Scam Scanner (teks, PDF, Word, gambar), Scan History, URL Checker, Scam Challenge (43 skenario seed, latihan acak), Safety Guide (4 checklist interaktif), Report Scam (bukti opsional), Achievements (XP, level, badge), Profile, Settings.
**Admin:** Overview global, User Management, Report Management (+ kategori), Detection Rules, Challenge Management, Activity Logs.

## Teknologi

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 3 · MySQL · Prisma 6 · Auth.js v5 (next-auth beta, Credentials + JWT) · bcryptjs · Zod · Recharts · Lucide React.

## Persyaratan

- Node.js ≥ 20.9 dan npm
- MySQL 8 (atau MariaDB 10.6+), akun dengan hak CREATE/ALTER pada database target

## Instalasi

```bash
npm install                      # juga menjalankan `prisma generate`
cp .env.example .env             # lalu isi nilainya (lihat di bawah)
```

### Konfigurasi MySQL

```sql
CREATE DATABASE trustguard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'trustguard'@'localhost' IDENTIFIED BY 'GANTI_PASSWORD_KUAT';
GRANT ALL PRIVILEGES ON trustguard.* TO 'trustguard'@'localhost';
```

Isi `DATABASE_URL="mysql://trustguard:GANTI_PASSWORD_KUAT@localhost:3306/trustguard"` di `.env`.

### Environment variable

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Koneksi MySQL |
| `AUTH_SECRET` | ya | Hasilkan dengan `npx auth secret` atau `openssl rand -base64 32` |
| `AUTH_URL`, `AUTH_TRUST_HOST` | produksi | URL publik; `AUTH_TRUST_HOST=true` di belakang proxy |
| `SEED_ADMIN_EMAIL/NAME/PASSWORD` | opsional | Membuat admin pertama saat seed (password 10–72 karakter, huruf + angka) |
| `UPLOAD_DIR` | opsional | Folder bukti laporan (default `./uploads`, di luar `/public`) |
| `GOOGLE_SAFE_BROWSING_API_KEY` | opsional | Reputasi URL eksternal; kosong = heuristik saja |
| `APP_TIMEZONE_OFFSET_MINUTES` | opsional | Zona waktu agregasi harian (default 420 = WIB) |
| `SMTP_*` | opsional | Disiapkan untuk verifikasi email / lupa password; **belum dipakai** oleh kode |

Tidak ada credential di source code.

### Migrasi dan seed

```bash
npx prisma migrate dev --name init   # membuat folder prisma/migrations dari schema.prisma dan menerapkannya
npm run db:seed                      # kategori, aturan deteksi, skenario challenge (+ admin bila env diisi)
```

Folder `prisma/migrations` **belum disertakan** karena migrasi harus dihasilkan terhadap database MySQL nyata. Untuk produksi: commit hasil `migrate dev`, lalu jalankan `npm run db:deploy`.

### Admin pertama

Pilih salah satu:

1. Isi `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` lalu `npm run db:seed`.
2. `npm run admin:create -- --email admin@contoh.com --name "Nama Admin"` (password diminta lewat prompt tersembunyi atau env `ADMIN_PASSWORD`). Tambahkan `--promote` untuk menjadikan pengguna yang sudah ada sebagai admin.

Pendaftaran publik selalu membuat role `USER`; role tidak bisa diubah lewat request browser.

### Menjalankan

```bash
npm run dev                          # http://localhost:3000
npm run typecheck && npm run lint && npm test
npm run build && npm start           # produksi
```

## Aturan skor Scam Scanner

Skor = jumlah bobot indikator unik yang cocok + bonus keragaman kategori (+5 per kategori tambahan, maks. +20), dibatasi 0–100.

| Level | Rentang |
|---|---|
| Rendah | 0–29 |
| Sedang | 30–59 |
| Tinggi | 60–100 |

Skor adalah **indikator heuristik, bukan probabilitas penipuan dan bukan bukti pasti**. Aturan dikelola admin dari database; regex yang berisiko ReDoS ditolak saat disimpan.

## Privasi

- Analisis teks berjalan di browser. Browser hanya mengunduh aturan deteksi (`GET /api/scan/rules`); isi pesan tidak dikirim.
- Menyimpan hasil hanya mengirim ID aturan yang cocok. Server **menghitung ulang** skor dari ID tersebut.
- Teks asli hanya disimpan bila pengguna mencentang persetujuan eksplisit; password, OTP, dan nomor kartu disamarkan (`src/lib/privacy.ts`, pendekatan best-effort).

## URL Checker dan SSRF

Server tidak pernah mengakses URL dari pengguna. Analisis murni string (`src/lib/url-analysis.ts`). Bila `GOOGLE_SAFE_BROWSING_API_KEY` diisi, URL dikirim sebagai data JSON ke endpoint tetap Google (bukan di-fetch); host lokal/privat tidak dikirim. API key hanya ada di server.

## Gamifikasi (batas XP)

| Sumber | XP | Batas |
|---|---|---|
| Simpan hasil scan (teks ≥ 20 karakter) | 5 | 5 scan ber-XP/hari |
| Jawaban benar pertama per skenario | 10/15/20 | sekali per skenario |
| Laporan terkirim | 15 | 3 laporan ber-XP/hari |
| Checklist Safety Guide tuntas | 20 | sekali per panduan |

Level n membutuhkan 50·n·(n−1) XP total.

## Keamanan

Hash bcrypt (cost 12) · JWT session 8 jam dengan verifikasi ulang role/status ke database di setiap request · middleware + guard server untuk setiap endpoint admin · Zod di semua endpoint · Prisma (parameterized) · pemeriksaan Origin pada request mutasi + cookie SameSite · rate limiting in-memory (login, register, scan, URL, attempt, laporan, ganti password) · upload divalidasi magic bytes + ukuran, disimpan di luar `/public` dengan nama acak dan disajikan sebagai attachment · security header (CSP, X-Frame-Options, HSTS, dll.) di `next.config.mjs` · tanpa `dangerouslySetInnerHTML` · tanpa penyimpanan password/OTP di localStorage.

**Batasan yang perlu diketahui:** rate limiter bersifat in-memory (satu instance; gunakan Redis untuk multi-instance). CSP memakai `'unsafe-inline'` untuk skrip karena kebutuhan Next.js tanpa nonce. Tabel `Account`/`Session`/`VerificationToken` sudah ada di schema, tetapi adapter Auth.js belum dipasang karena login memakai Credentials + JWT; verifikasi email dan lupa password **belum diimplementasikan**.

## Struktur folder

```
prisma/            schema.prisma, seed.ts, seed-data.ts
scripts/           create-admin.ts
src/app/(public)   landing
src/app/(auth)     login, register
src/app/(dashboard) halaman pengguna
src/app/(admin)    halaman admin
src/app/api        REST route handlers (tipis; memanggil services)
src/components     ui/, layout/, charts/, features/
src/lib            konstanta, scoring, url-analysis, gamification, privacy, validation/ (Zod), auth
src/server         http helper, guards (authz), rate-limit, files, repositories/ (akses DB)
src/services       business logic
src/hooks, src/types
tests/             unit test (node:test)
docs/DATABASE.md   dokumentasi database
```

## REST API (ringkas)

Semua response: `{ success, data }` atau `{ success:false, error:{ code, message, details } }`.

`POST /api/register` · `/api/auth/*` (Auth.js) · `GET /api/dashboard/overview|activity` · `GET /api/scan/rules` · `POST /api/scan` · `GET /api/scan/history`, `GET|DELETE /api/scan/history/:id` · `POST /api/url-check` · `GET /api/challenges`, `GET|POST /api/challenges/attempts` · `GET /api/categories` · `GET|POST /api/reports`, `GET /api/reports/:id`, `GET /api/reports/:id/evidence` · `GET|PATCH /api/profile`, `POST /api/profile/password` · `GET /api/achievements` · `GET|PUT /api/safety-guides/progress` · `/api/admin/{overview,users,reports,rules,categories,challenges,logs}` (+ `/:id`).

## Troubleshooting

- **`prisma generate` / client tidak ditemukan:** jalankan `npx prisma generate`.
- **`P1001 Can't reach database`:** periksa `DATABASE_URL`, MySQL berjalan, dan hak akses user.
- **`MissingSecret` dari Auth.js:** isi `AUTH_SECRET`.
- **Login berulang kali gagal:** dibatasi 8 percobaan/15 menit per email+IP (restart server mereset penghitung).
- **Upload bukti ditolak:** hanya PNG/JPG/PDF ≤ 3 MB; tipe dicek dari isi file, bukan ekstensi.
- **Error tipe saat `npm run typecheck`:** kode belum pernah dikompilasi penuh; laporkan pesan error agar diperbaiki.
