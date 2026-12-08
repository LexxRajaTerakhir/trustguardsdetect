# Panduan update TrustGuard

## 1. Cara menjalankan (wajib dilakukan sekali)

Hentikan dulu server yang sedang berjalan. Ekstrak zip ini ke **folder baru** (atau cadangkan folder lama lalu timpa),
pastikan MySQL/XAMPP aktif, kemudian di folder project:

```bash
npm install        # memasang pustaka OCR baru dan menyalin asetnya ke public/ocr
npm run db:seed    # menambahkan 30 soal latihan baru (soal lama tidak berubah)
npm run prod       # build + jalankan mode produksi di http://localhost:3000
```

Untuk mengembangkan kode tetap pakai `npm run dev` (memang jauh lebih lambat daripada mode produksi).

`npm install` harus melaporkan `✓ aset OCR disalin ke public/ocr`. Bila muncul `! OCR belum siap`,
jalankan `npm run setup:ocr` dan baca pesannya.

## 2. Yang berubah

**Scan file (Scam Scanner → tab "File")**
- PDF (teks, tautan, skrip, lampiran; halaman hasil scan dibaca dengan OCR, maksimal 5 halaman)
- Word `.docx`/`.docm` (teks, tautan tersembunyi, macro, template eksternal, objek tersisip)
- Gambar PNG, JPG, WEBP, BMP, GIF (OCR Bahasa Indonesia + Inggris)
- Hasil: Tidak aman / Mencurigakan / Tidak ditemukan tanda penipuan / Belum bisa dipastikan
- File diproses di browser dan tidak diunggah. Maksimal 10 MB.

Batasan: deteksi memakai aturan kata kunci (terutama Bahasa Indonesia), **bukan AI dan bukan antivirus**.
Kalimat penipuan yang tidak cocok dengan aturan bisa lolos, dan pesan wajar yang memuat kata tertentu bisa tertandai.
Kode QR, logo, dan keaslian foto tidak diperiksa. Format `.doc` lama dan file berpassword tidak didukung.
Aturan bisa ditambah di Admin → Detection Rules.

**Latihan (Scam Challenge)**
- 30 soal baru (total 43 dengan soal bawaan)
- Latihan acak 5/10/20/semua soal; urutan soal dan jawaban diacak setiap sesi
- API baru: `GET /api/challenges?random=5`

**Performa dan perbaikan**
- Memperbaiki 2 error TypeScript di `src/lib/auth.config.ts` yang akan menggagalkan `npm run build`
- Grafik dashboard dan pemindai file dimuat terpisah (hanya saat dibutuhkan)
- Query pengguna ganda dalam satu render dihilangkan; aset PDF/OCR di-cache browser
- Peringatan lint dibereskan

**Lain-lain:** CSP di `next.config.mjs` ditambah `wasm-unsafe-eval` dan `worker-src` untuk pembaca PDF/OCR.
pdf.js (Apache-2.0) disertakan di `public/vendor/pdfjs`.

## 3. Mengukur performa (target skor 90)

Skor performa **belum diukur**. Cara mengukurnya:
1. `npm run prod` (jangan `npm run dev`).
2. Buka halaman di Chrome jendela Incognito → DevTools (F12) → tab Lighthouse → Performance → Analyze.
3. Ukur `/`, `/login`, `/scanner`, `/dashboard`. Bila ada yang di bawah 90, simpan laporannya untuk ditindaklanjuti.

## 4. Tes API di Apidog

Lihat `api-tests/README.md`.
