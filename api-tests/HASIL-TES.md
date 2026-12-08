# Hasil tes API

Tanggal: 26 November 2026. **Tes ini TIDAK dijalankan di aplikasi Apidog** (tidak tersedia di lingkungan pengerjaan).

Cara dijalankan:
- Koleksi `trustguard.postman_collection.json` dieksekusi dengan penjalan Node sederhana buatan sendiri.
- Asli: route handler, service, repository, validasi Zod, guard, rate limit, dan Auth.js (login/sesi/logout).
- Tiruan: database (di memori, bukan MySQL) dan server HTTP Next.js.
- Waktu respons dari lingkungan tiruan ini tidak mewakili performa aplikasi, jadi tidak dicantumkan.
- Endpoint profil, laporan, achievements, dashboard, safety guide, dan CRUD admin **tidak diuji**.

**Ringkasan: 29 request, 53 pemeriksaan lulus, 0 gagal.**

| # | Kelompok | Request | Endpoint | Status | Pemeriksaan |
|---|---|---|---|---|---|
| 1 | Tanpa login | Aturan scan ditolak | `GET /api/scan/rules` | 401 | 2/2 lulus |
| 2 | Tanpa login | Daftar challenge ditolak | `GET /api/challenges` | 401 | 2/2 lulus |
| 3 | Registrasi dan login | Register akun uji | `POST /api/register` | 201 | 2/2 lulus |
| 4 | Registrasi dan login | Register email duplikat | `POST /api/register` | 409 | 1/1 lulus |
| 5 | Registrasi dan login | Register data tidak valid | `POST /api/register` | 422 | 2/2 lulus |
| 6 | Registrasi dan login | Ambil CSRF token | `GET /api/auth/csrf` | 200 | 1/1 lulus |
| 7 | Registrasi dan login | Login | `POST /api/auth/callback/credentials` | 200 | 1/1 lulus |
| 8 | Registrasi dan login | Cek sesi | `GET /api/auth/session` | 200 | 2/2 lulus |
| 9 | Scam scanner | Ambil aturan deteksi | `GET /api/scan/rules` | 200 | 2/2 lulus |
| 10 | Scam scanner | Simpan hasil scan file | `POST /api/scan` | 201 | 2/2 lulus |
| 11 | Scam scanner | Teks tanpa persetujuan ditolak | `POST /api/scan` | 422 | 2/2 lulus |
| 12 | Scam scanner | Body bukan JSON | `POST /api/scan` | 400 | 2/2 lulus |
| 13 | Scam scanner | Origin asing ditolak | `POST /api/scan` | 403 | 2/2 lulus |
| 14 | Scam scanner | Riwayat scan | `GET /api/scan/history?page=1&pageSize=5` | 200 | 2/2 lulus |
| 15 | Scam scanner | Detail riwayat | `GET /api/scan/history/{{scanId}}` | 200 | 2/2 lulus |
| 16 | Scam scanner | Hapus riwayat | `DELETE /api/scan/history/{{scanId}}` | 200 | 1/1 lulus |
| 17 | Scam scanner | Riwayat sudah terhapus | `GET /api/scan/history/{{scanId}}` | 404 | 2/2 lulus |
| 18 | URL checker | URL mencurigakan | `POST /api/url-check` | 200 | 2/2 lulus |
| 19 | URL checker | URL kosong | `POST /api/url-check` | 422 | 2/2 lulus |
| 20 | Latihan | Latihan acak 5 soal | `GET /api/challenges?random=5` | 200 | 3/3 lulus |
| 21 | Latihan | Parameter random tidak valid | `GET /api/challenges?random=0` | 422 | 2/2 lulus |
| 22 | Latihan | Jawab soal | `POST /api/challenges/attempts` | 201 | 2/2 lulus |
| 23 | Latihan | Jawab dengan pilihan benar | `POST /api/challenges/attempts` | 201 | 2/2 lulus |
| 24 | Latihan | Ulang jawaban benar tanpa XP | `POST /api/challenges/attempts` | 201 | 2/2 lulus |
| 25 | Latihan | Pilihan bukan milik soal | `POST /api/challenges/attempts` | 422 | 2/2 lulus |
| 26 | Hak akses dan logout | User biasa ditolak di admin | `GET /api/admin/users` | 403 | 2/2 lulus |
| 27 | Hak akses dan logout | CSRF untuk logout | `GET /api/auth/csrf` | 200 | 1/1 lulus |
| 28 | Hak akses dan logout | Logout | `POST /api/auth/signout` | 200 | 1/1 lulus |
| 29 | Hak akses dan logout | Setelah logout ditolak | `GET /api/scan/rules` | 401 | 2/2 lulus |
