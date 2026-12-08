# TESTING

## Update 26 November 2026

| Pengujian | Hasil |
|---|---|
| `tsc --noEmit` seluruh project, termasuk pemeriksaan tipe route/page tiruan seperti `next build` | tanpa error |
| `next lint` | tanpa peringatan |
| Unit test (`tests/*.test.ts`) | 51 lulus, 0 gagal |
| Komponen Scam Scanner di Chrome (bundle uji, CSP produksi): PDF, Word, file rusak/terkunci/program | sesuai harapan |
| Alur gambar dan PDF pindaian di Chrome dengan **mesin OCR pengganti** (Tesseract native) | sesuai harapan |
| Latihan acak di Chrome (sesi 5/10/5 soal) | sesuai harapan |
| API: lihat `api-tests/HASIL-TES.md` (database tiruan) | 53 pemeriksaan lulus |

**Belum diuji:** `npm install` dengan dependensi baru, pustaka `tesseract.js` asli, `next build`/`next start`,
MySQL, `db:seed`, skor Lighthouse, dan aplikasi Apidog.

---

## Catatan lama (sebelum update)

Dokumen ini hanya melaporkan apa yang **benar-benar dijalankan**. Lingkungan pembangunan tidak punya akses jaringan dan tidak ada MySQL, sehingga `npm install`, Prisma, dan build Next.js **tidak dapat dijalankan**.

## Yang sudah dijalankan

| Pengujian | Cara | Hasil |
|---|---|---|
| Unit test logika inti (`tests/*.test.ts`): scoring, analisis URL, gamifikasi, redaksi privasi, konsistensi badge/guide | `tsc` (strict) mengompilasi modul murni ke CommonJS, lalu `node --test` | **27 tes, 27 lulus, 0 gagal** |
| Type-check strict modul murni (`src/lib/{constants,scoring,privacy,gamification,safety-guides,url-analysis}.ts` + tes) | `tsc --strict` | Tanpa error tipe |
| Pemeriksaan sintaks seluruh 150 file `.ts/.tsx` (termasuk JSX) | Parser TypeScript (`createSourceFile`) | 0 error sintaks |
| Resolusi impor internal (`@/…` dan relatif) | Skrip pemeriksa | 0 impor hilang |

Dua bug ditemukan dan diperbaiki lewat tes ini: redaksi OTP yang salah menangkap kata "OTP" sebagai nilai, dan deteksi subdomain `klikbca` yang terlewat.

## Yang BELUM dijalankan

`npm install`, `prisma generate`, `prisma migrate`, `db:seed`, `npm run lint`, `npm run typecheck` (seluruh project, karena dependensi tidak terpasang), `npm run build`, serta seluruh pengujian yang butuh server/DB: register/login/logout, proteksi halaman & API, role USER/ADMIN, ownership, endpoint REST, upload bukti, dashboard, CRUD admin, dan UI di browser (responsif, drawer, modal). **Belum ada bukti bahwa semuanya berjalan**; error tipe atau runtime mungkin masih ada (mis. ketidakcocokan tipe Prisma/Auth.js, atau typing route handler Next 15).

## Skenario yang perlu dijalankan setelah instalasi (checklist, belum dieksekusi)

1. `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` — semuanya harus bersih.
2. Register (validasi, email duplikat → 409) → login → logout; login salah 9× → dibatasi.
3. Tanpa login: `/dashboard`, `/admin`, `/api/scan/history` → redirect/401. USER membuka `/admin` → redirect; USER memanggil `/api/admin/users` → 403.
4. Blokir user dari admin → request berikutnya user tersebut 401 dan layout mengarah ke login (tanpa loop).
5. Scanner: tidak ada request berisi teks pesan di tab Network saat Analisis; Simpan metadata → `ScanHistory.originalText` NULL; centang persetujuan → teks tersimpan dengan OTP/password tersamarkan.
6. Skor dari klien tidak dipercaya: kirim `ruleIds` palsu/tidak aktif → server menghitung ulang/mengabaikan.
7. History: pencarian, filter tanggal/risiko, sorting, pagination, hapus; user B tidak bisa membaca/menghapus `scan/history/:id` milik user A (404).
8. URL Checker: URL valid/tidak valid, `javascript:`, IP privat; pastikan server tidak melakukan request ke host pengguna.
9. Challenge: opsi tidak membawa `isCorrect` di respons list; jawaban benar pertama memberi XP, ulangan tidak; badge terbuka.
10. XP: simpan 6 scan di hari yang sama → hanya 5 pertama ber-XP; 4 laporan/hari → 3 ber-XP.
11. Laporan: upload PNG/JPG/PDF ≤ 3 MB OK; `.exe` yang diganti ekstensi ditolak; > 3 MB ditolak; hanya pemilik/admin dapat mengunduh bukti.
12. Admin: ubah status laporan + catatan, CRUD rule (regex `(a+)+$` ditolak), CRUD challenge, toggle aktif, kategori yang dipakai tidak bisa dihapus, semua aksi muncul di Activity Logs; admin tidak bisa mengubah role/status dirinya sendiri.
13. Tampilan di lebar 360 px, 768 px, 1280 px; drawer mobile; state loading/empty/error.
