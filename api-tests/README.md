# Tes API dengan Apidog

1. Jalankan aplikasi: `npm run db:seed` lalu `npm run prod`.
2. Di Apidog: **Import Data → Postman**, pilih `trustguard.postman_collection.json`.
   Aktifkan opsi impor skrip bila ditanyakan.
3. Pada environment yang aktif, buat variabel `baseUrl` = `http://localhost:3000`
   (bila URL request menjadi ganda, kosongkan Base URL bawaan environment).
4. Buat **Test Scenario**, tambahkan semua request **sesuai urutan folder 1–6**, aktifkan penyimpanan cookie
   antar-langkah, hapus cookie lama untuk localhost, lalu **Run**.
5. Ekspor laporan hasil dari Apidog bila perlu dikirim.

Catatan:
- Register dibatasi 5 kali per jam per IP. Setiap run memakai 3; restart server sebelum run berikutnya.
- Setiap run membuat satu akun uji `uji<angka>@example.com` di database.
- Hasil yang sudah dijalankan di luar Apidog ada di `HASIL-TES.md`.
