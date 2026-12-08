// Data awal (bukan data dummy produksi): kategori, aturan deteksi heuristik, dan skenario edukasi fiktif.

export const categories = [
  { slug: "pekerjaan-palsu", name: "Tawaran kerja palsu", description: "Lowongan atau tugas berbayar yang meminta biaya atau data pribadi." },
  { slug: "penyamaran", name: "Penyamaran kerabat atau atasan", description: "Pelaku mengaku sebagai keluarga, teman, atau atasan." },
  { slug: "hadiah-undian", name: "Hadiah dan undian", description: "Klaim hadiah, undian, atau bantuan yang tidak pernah kamu ikuti." },
  { slug: "phishing", name: "Phishing akun dan tautan", description: "Tautan atau halaman palsu untuk mencuri akun dan data." },
  { slug: "permintaan-otp", name: "Permintaan OTP", description: "Upaya memancing kode verifikasi atau PIN." },
  { slug: "investasi", name: "Investasi mencurigakan", description: "Janji untung pasti, robot trading, atau skema berjenjang." },
  { slug: "transaksi", name: "Penipuan transaksi", description: "Penipuan jual beli, bukti transfer palsu, dan pembayaran di luar platform." },
  { slug: "lainnya", name: "Lainnya", description: "Modus penipuan lain yang belum masuk kategori di atas." },
];

type Sev = "LOW" | "MEDIUM" | "HIGH";
type Cat = "URGENCY" | "FINANCIAL_REQUEST" | "CREDENTIAL_THEFT" | "OTP_REQUEST" | "SUSPICIOUS_LINK" | "IMPERSONATION" | "PRIZE_GIVEAWAY" | "SUSPICIOUS_EMPLOYMENT";

interface RuleSeed {
  name: string;
  category: Cat;
  type: "KEYWORD" | "REGEX";
  pattern: string;
  severity: Sev;
  weight: number;
  explanation: string;
}

const kw = (...words: string[]) => words.join("\n");

export const rules: RuleSeed[] = [
  // Urgency
  { name: "Tekanan waktu mendesak", category: "URGENCY", type: "KEYWORD", severity: "MEDIUM", weight: 10, pattern: kw("sekarang juga", "hari ini juga", "dalam 24 jam", "batas waktu", "kesempatan terakhir", "waktu terbatas", "jangan sampai terlambat", "buruan", "segera klaim", "segera konfirmasi"), explanation: "Pelaku memakai tekanan waktu agar korban bertindak sebelum sempat berpikir atau memeriksa." },
  { name: "Ancaman pemblokiran atau sanksi", category: "URGENCY", type: "KEYWORD", severity: "MEDIUM", weight: 16, pattern: kw("akan diblokir", "akan dibekukan", "ditutup permanen", "akan dinonaktifkan", "tindakan hukum", "dilaporkan ke polisi", "akan dikenakan denda", "akun anda bermasalah"), explanation: "Ancaman kehilangan akun atau sanksi hukum adalah cara umum membuat korban panik." },
  { name: "Permintaan merahasiakan", category: "URGENCY", type: "KEYWORD", severity: "HIGH", weight: 18, pattern: kw("jangan beri tahu siapa", "jangan bilang siapa", "rahasiakan ini", "jangan hubungi bank", "jangan bilang keluarga", "jangan diberitahukan"), explanation: "Meminta kamu merahasiakan sesuatu mencegah korban memeriksa ke orang lain yang bisa menyadarkan." },

  // Financial request
  { name: "Permintaan transfer dana", category: "FINANCIAL_REQUEST", type: "KEYWORD", severity: "HIGH", weight: 20, pattern: kw("transfer ke rekening", "tolong transfer", "kirim uang", "kirim dana", "transfer dulu", "top up dulu", "tolong isikan saldo", "kirimkan pulsa"), explanation: "Permintaan uang lewat pesan, terutama dari pihak yang belum terverifikasi, adalah inti banyak penipuan." },
  { name: "Biaya di muka", category: "FINANCIAL_REQUEST", type: "KEYWORD", severity: "HIGH", weight: 22, pattern: kw("biaya admin", "biaya administrasi", "biaya pencairan", "pajak hadiah", "biaya aktivasi", "uang jaminan", "deposit awal", "dana pembuka blokir", "biaya asuransi pengiriman"), explanation: "Pihak resmi hampir tidak pernah meminta biaya di muka untuk mencairkan hadiah, pinjaman, atau gaji." },
  { name: "Nomor rekening atau e-wallet disertakan", category: "FINANCIAL_REQUEST", type: "REGEX", severity: "MEDIUM", weight: 12, pattern: "\\b(?:rek(?:ening)?|no\\.?\\s*rek|dana|ovo|gopay|shopeepay)\\b[^\\n]{0,20}\\d{8,16}", explanation: "Pesan yang langsung memberi nomor rekening atau e-wallet tujuan perlu dicurigai." },
  { name: "Janji untung pasti", category: "FINANCIAL_REQUEST", type: "KEYWORD", severity: "HIGH", weight: 20, pattern: kw("profit pasti", "untung pasti", "keuntungan harian", "balik modal cepat", "tanpa risiko", "jaminan untung", "passive income instan", "return 100%"), explanation: "Keuntungan pasti dan bebas risiko tidak ada dalam investasi yang sah." },
  { name: "Skema trading atau robot profit", category: "FINANCIAL_REQUEST", type: "KEYWORD", severity: "HIGH", weight: 18, pattern: kw("robot trading", "auto profit", "signal trading", "bonus deposit", "member vip investasi", "ajak teman dapat bonus"), explanation: "Robot profit otomatis dan bonus rekrutmen sering menjadi ciri investasi bodong." },
  { name: "Ajakan bayar di luar platform", category: "FINANCIAL_REQUEST", type: "KEYWORD", severity: "MEDIUM", weight: 16, pattern: kw("bayar di luar aplikasi", "transaksi di luar", "pindah ke whatsapp", "tanpa rekber", "tidak pakai rekber", "transfer langsung saja"), explanation: "Memindahkan transaksi keluar dari platform menghilangkan perlindungan pembeli dan penjual." },

  // Credential theft
  { name: "Permintaan password atau PIN", category: "CREDENTIAL_THEFT", type: "KEYWORD", severity: "HIGH", weight: 24, pattern: kw("kirim password", "berikan password", "masukkan pin", "kata sandi anda", "pin atm", "pin anda", "kode cvv", "sebutkan password"), explanation: "Tidak ada pihak resmi yang meminta password atau PIN lewat pesan." },
  { name: "Permintaan verifikasi data pribadi", category: "CREDENTIAL_THEFT", type: "KEYWORD", severity: "MEDIUM", weight: 14, pattern: kw("verifikasi data", "perbarui data", "update data akun", "konfirmasi data diri", "foto ktp", "selfie dengan ktp", "nama ibu kandung"), explanation: "Data pribadi dan foto KTP dipakai untuk mengambil alih akun atau mengajukan pinjaman atas namamu." },
  { name: "Ajakan login lewat tautan", category: "CREDENTIAL_THEFT", type: "REGEX", severity: "MEDIUM", weight: 14, pattern: "(login|masuk|verifikasi|konfirmasi|update|perbarui)[^\\n]{0,40}https?://", explanation: "Halaman login yang dibuka dari tautan pesan bisa berupa halaman palsu pencuri akun." },

  // OTP
  { name: "Permintaan kode OTP", category: "OTP_REQUEST", type: "KEYWORD", severity: "HIGH", weight: 28, pattern: kw("kode otp", "minta otp", "kirim otp", "berikan otp", "sebutkan otp", "kode verifikasi anda", "kode 6 digit", "kode sms"), explanation: "OTP adalah kunci akunmu. Pihak resmi tidak pernah memintanya lewat chat atau telepon." },
  { name: "Ajakan membagikan kode", category: "OTP_REQUEST", type: "REGEX", severity: "HIGH", weight: 20, pattern: "(kirim|berikan|sebutkan|bagikan|forward)\\w*[^\\n]{0,25}\\b(otp|kode)\\b", explanation: "Kalimat yang menyuruh kamu mengirim atau menyebutkan kode adalah tanda bahaya." },

  // Suspicious link
  { name: "Tautan pemendek URL", category: "SUSPICIOUS_LINK", type: "REGEX", severity: "MEDIUM", weight: 14, pattern: "https?://(?:www\\.)?(?:bit\\.ly|tinyurl\\.com|t\\.co|goo\\.gl|ow\\.ly|is\\.gd|cutt\\.ly|rebrand\\.ly|s\\.id|shorturl\\.at|rb\\.gy|tiny\\.cc)/\\S+", explanation: "Pemendek URL menyembunyikan tujuan asli tautan." },
  { name: "File aplikasi APK", category: "SUSPICIOUS_LINK", type: "REGEX", severity: "HIGH", weight: 26, pattern: "(\\.apk\\b|\\b(?:file|aplikasi)\\s+apk\\b)", explanation: "APK dari luar toko resmi dapat memasang malware pencuri data atau pembobol rekening." },
  { name: "Alamat IP sebagai tautan", category: "SUSPICIOUS_LINK", type: "REGEX", severity: "HIGH", weight: 20, pattern: "https?://\\d{1,3}(?:\\.\\d{1,3}){3}", explanation: "Layanan resmi umumnya memakai nama domain, bukan alamat IP." },
  { name: "Domain berakhiran berisiko", category: "SUSPICIOUS_LINK", type: "REGEX", severity: "MEDIUM", weight: 12, pattern: "https?://[^\\s/]+\\.(?:xyz|top|click|icu|tk|gq|cf|ml|ga|work|support|cam|rest)\\b", explanation: "Akhiran domain ini sering dipakai situs sekali pakai untuk penipuan." },
  { name: "Ajakan klik tautan", category: "SUSPICIOUS_LINK", type: "KEYWORD", severity: "LOW", weight: 6, pattern: kw("klik tautan", "klik link", "klik di sini", "buka tautan berikut", "buka link berikut"), explanation: "Ajakan mengklik tautan perlu diperiksa dulu tujuannya sebelum dibuka." },

  // Impersonation
  { name: "Mengaku pihak resmi", category: "IMPERSONATION", type: "KEYWORD", severity: "MEDIUM", weight: 14, pattern: kw("kami dari bank", "petugas bank", "customer service", "call center", "tim keamanan", "pihak kepolisian", "petugas bea cukai", "admin resmi", "petugas ojk"), explanation: "Pelaku sering menyamar sebagai bank, aparat, atau layanan pelanggan agar dipercaya." },
  { name: "Penyamaran kerabat", category: "IMPERSONATION", type: "KEYWORD", severity: "HIGH", weight: 18, pattern: kw("nomor baru saya", "nomor lama saya", "ganti nomor", "hp saya hilang", "hp saya rusak", "simpan nomor baru", "ini nomor baru"), explanation: "Pola \"nomor baru\" lalu meminta bantuan uang adalah modus penyamaran keluarga atau teman." },
  { name: "Mengatasnamakan platform", category: "IMPERSONATION", type: "KEYWORD", severity: "MEDIUM", weight: 12, pattern: kw("akun anda dilaporkan", "pelanggaran kebijakan", "centang biru", "verifikasi akun bisnis", "hak cipta akun anda"), explanation: "Pesan yang mengaku dari media sosial atau marketplace biasanya datang lewat aplikasi, bukan chat pribadi." },
  { name: "Paket atau kurir palsu", category: "IMPERSONATION", type: "KEYWORD", severity: "MEDIUM", weight: 14, pattern: kw("paket anda tertahan", "alamat tidak lengkap", "cek status paket", "biaya pengiriman ulang", "paket anda gagal dikirim"), explanation: "Notifikasi paket palsu dipakai untuk mengarahkan ke halaman pembayaran atau pencurian data." },

  // Prize / giveaway
  { name: "Klaim hadiah atau undian", category: "PRIZE_GIVEAWAY", type: "KEYWORD", severity: "HIGH", weight: 22, pattern: kw("selamat anda menang", "anda terpilih", "pemenang undian", "hadiah utama", "klaim hadiah", "undian berhadiah", "anda mendapatkan hadiah"), explanation: "Kamu tidak mungkin menang undian yang tidak pernah kamu ikuti." },
  { name: "Bantuan atau saldo gratis", category: "PRIZE_GIVEAWAY", type: "KEYWORD", severity: "MEDIUM", weight: 16, pattern: kw("bansos", "bantuan pemerintah", "saldo gratis", "pulsa gratis", "kuota gratis", "voucher gratis", "cashback hingga"), explanation: "Penipu memakai iming-iming bantuan atau saldo gratis untuk mengumpulkan data dan uang." },
  { name: "Syarat sebar ke grup", category: "PRIZE_GIVEAWAY", type: "KEYWORD", severity: "LOW", weight: 8, pattern: kw("share ke grup", "sebarkan ke 10", "bagikan ke 5 grup", "forward ke teman"), explanation: "Syarat menyebarkan pesan ke banyak orang dipakai agar modus menyebar luas." },

  // Suspicious employment
  { name: "Tawaran kerja tidak wajar", category: "SUSPICIOUS_EMPLOYMENT", type: "KEYWORD", severity: "HIGH", weight: 20, pattern: kw("gaji harian", "tanpa pengalaman", "tanpa interview", "tanpa wawancara", "kerja santai", "gaji jutaan", "hanya modal hp", "lowongan tanpa syarat"), explanation: "Gaji besar tanpa kualifikasi dan tanpa seleksi tidak sejalan dengan rekrutmen yang sah." },
  { name: "Tugas berbayar like dan subscribe", category: "SUSPICIOUS_EMPLOYMENT", type: "KEYWORD", severity: "HIGH", weight: 22, pattern: kw("tugas like", "like dan subscribe", "komisi per tugas", "tugas review produk", "deposit tugas", "top up untuk tugas", "bonus tugas"), explanation: "Pola tugas mudah berkomisi lalu diminta deposit adalah modus kerja paruh waktu palsu." },
  { name: "Rekrutmen lewat chat pribadi", category: "SUSPICIOUS_EMPLOYMENT", type: "KEYWORD", severity: "MEDIUM", weight: 12, pattern: kw("hubungi hrd lewat whatsapp", "lamar via telegram", "rekrutmen via whatsapp", "gabung grup telegram", "gabung grup kerja"), explanation: "Perusahaan resmi umumnya merekrut lewat situs atau email resmi, bukan grup chat pribadi." },
  { name: "Biaya seragam atau pelatihan", category: "SUSPICIOUS_EMPLOYMENT", type: "KEYWORD", severity: "HIGH", weight: 22, pattern: kw("biaya seragam", "biaya pelatihan", "biaya medical check", "biaya pendaftaran kerja", "uang pelicin", "bayar untuk lolos"), explanation: "Pemberi kerja yang sah tidak memungut biaya dari pelamar." },
];

export interface OptionSeed { text: string; isCorrect: boolean; feedback?: string }
export interface ScenarioSeed {
  title: string;
  description: string;
  category: string; // slug
  difficulty: "EASY" | "MEDIUM" | "HARD";
  explanation: string;
  options: OptionSeed[];
}

const o = (text: string, isCorrect = false, feedback?: string): OptionSeed => ({ text, isCorrect, feedback });

// Seluruh skenario fiktif untuk edukasi; nama, nomor, dan tautan tidak merujuk pihak nyata.
export const scenarios: ScenarioSeed[] = [
  {
    title: "Tugas like dan subscribe berkomisi",
    description: "Nomor tak dikenal mengirim WhatsApp: \"Halo, kami butuh 20 orang untuk tugas like dan subscribe video. Komisi Rp50.000 per tugas, tanpa pengalaman. Balas YA untuk dapat link grup Telegram.\"",
    category: "pekerjaan-palsu", difficulty: "EASY",
    explanation: "Tugas mudah berkomisi besar tanpa seleksi adalah modus kerja paruh waktu palsu. Biasanya korban diberi komisi kecil di awal, lalu diminta deposit yang lebih besar dan tidak bisa ditarik. Cara aman: abaikan, blokir, dan laporkan.",
    options: [
      o("Balas YA dan masuk grup untuk melihat dulu seperti apa tugasnya", false, "Masuk grup membuka pintu bagi pelaku untuk membujuk dan menekan kamu lebih lanjut."),
      o("Abaikan pesan, blokir nomor, lalu laporkan", true),
      o("Minta mereka mengirim kontrak kerja dulu baru ikut", false, "Dokumen kontrak mudah dipalsukan. Masalah utamanya adalah penawaran yang tidak wajar sejak awal."),
      o("Teruskan ke teman supaya mereka juga dapat penghasilan", false, "Meneruskan pesan justru menyebarkan modus penipuan ke orang lain."),
    ],
  },
  {
    title: "Ini nomor baru Mama",
    description: "Pesan dari nomor baru: \"Nak, ini Mama pakai nomor baru, HP lama rusak. Tolong transfer Rp2.000.000 dulu ke rekening ini ya, nanti Mama ganti. Jangan bilang Papa dulu.\"",
    category: "penyamaran", difficulty: "EASY",
    explanation: "Kombinasi nomor baru, permintaan uang mendesak, dan permintaan merahasiakan adalah ciri khas penyamaran kerabat. Verifikasi lewat nomor lama atau anggota keluarga lain sebelum mengirim apa pun.",
    options: [
      o("Langsung transfer karena itu ibu sendiri dan sepertinya mendesak", false, "Tidak ada bukti bahwa pengirim benar ibumu. Ini justru yang diincar pelaku."),
      o("Hubungi nomor lama Mama atau tanya Papa/saudara sebelum melakukan apa pun", true),
      o("Balas dan minta Mama mengirim foto selfie sebagai bukti", false, "Foto bisa diambil dari media sosial. Verifikasi harus lewat kanal yang sudah kamu kenal."),
      o("Transfer separuh dulu, sisanya setelah Mama menelepon", false, "Mengirim sebagian tetap berarti kehilangan uang kepada penipu."),
    ],
  },
  {
    title: "Menang undian Rp100 juta",
    description: "SMS masuk: \"Selamat! Nomor Anda terpilih memenangkan Rp100 juta dari undian Bank Nusantara. Klaim di http://hadiah-nusantara-promo.xyz sebelum 24 jam.\" Kamu tidak pernah ikut undian apa pun.",
    category: "hadiah-undian", difficulty: "EASY",
    explanation: "Undian yang tidak pernah kamu ikuti tidak mungkin kamu menangkan. Domain berakhiran .xyz dan batas waktu 24 jam adalah tanda tambahan. Jangan buka tautan; hapus dan laporkan pesan.",
    options: [
      o("Buka tautan, tidak ada ruginya melihat", false, "Membuka tautan bisa mengarah ke halaman pencuri data atau pemasangan malware."),
      o("Hapus pesan dan laporkan sebagai spam atau penipuan", true),
      o("Balas SMS dan tanyakan cara pengambilan hadiah", false, "Membalas menandakan nomormu aktif dan mudah dibujuk."),
      o("Isi data diri di tautan, tapi jangan masukkan PIN", false, "Data pribadi saja sudah cukup dipakai untuk penyalahgunaan identitas."),
    ],
  },
  {
    title: "Akun e-wallet akan dibekukan",
    description: "Email berjudul \"Tindakan segera: akun Anda akan dibekukan\" berisi tombol \"Verifikasi sekarang\" yang mengarah ke dompetku-verifikasi.support. Kamu memang punya akun e-wallet tersebut.",
    category: "phishing", difficulty: "MEDIUM",
    explanation: "Pesan resmi tidak mengancam pembekuan lewat tautan sembarang. Cara aman: buka aplikasi atau situs resmi secara manual dan periksa notifikasi di dalamnya. Domain .support yang tidak sama dengan domain resmi adalah tanda phishing.",
    options: [
      o("Klik tombol verifikasi agar akun tidak dibekukan", false, "Tombol tersebut mengarah ke halaman palsu yang dirancang mencuri login dan OTP."),
      o("Buka aplikasi resmi sendiri dan cek notifikasi akun di sana", true),
      o("Balas email dan minta penjelasan", false, "Alamat balasan dikendalikan pelaku. Jangan berinteraksi lewat pesan tersebut."),
      o("Klik tautan tetapi jangan isi apa pun", false, "Sekadar membuka tautan tetap berisiko, dan sebagian halaman memicu unduhan otomatis."),
    ],
  },
  {
    title: "Petugas bank minta kode OTP",
    description: "Seseorang menelepon mengaku petugas bank: \"Ada transaksi mencurigakan di rekening Anda. Untuk membatalkannya, sebutkan kode OTP yang baru kami kirim ke SMS Anda.\"",
    category: "permintaan-otp", difficulty: "EASY",
    explanation: "OTP bersifat rahasia dan tidak pernah diminta oleh bank. OTP yang masuk sebenarnya adalah kode untuk menyetujui transaksi atau login yang sedang dilakukan pelaku. Tutup telepon dan hubungi bank lewat nomor resmi.",
    options: [
      o("Sebutkan OTP agar transaksi mencurigakan segera dibatalkan", false, "Dengan OTP itu pelaku justru menyelesaikan transaksi atau mengambil alih akunmu."),
      o("Tutup telepon, jangan beri OTP, lalu hubungi bank lewat nomor resmi", true),
      o("Minta nama dan ID petugas, lalu sebutkan OTP jika terdengar meyakinkan", false, "Nama dan ID bisa dikarang. Prinsipnya OTP tidak boleh dibagikan siapa pun."),
      o("Sebutkan hanya tiga digit pertama OTP", false, "Potongan kode tetap membantu pelaku, terutama bila dikombinasikan dengan data lain."),
    ],
  },
  {
    title: "Robot trading untung 5% per hari",
    description: "Teman lama mengirim chat: \"Aku dapat profit 5% per hari dari robot trading. Deposit mulai Rp500 ribu, bisa ditarik kapan saja. Ini bukti saldo aku.\" Ia mengajak kamu bergabung dan mendapat bonus jika mengajak teman.",
    category: "investasi", difficulty: "MEDIUM",
    explanation: "Untung pasti harian dan bonus rekrutmen adalah ciri investasi bodong. Akun teman bisa saja diretas atau temanmu sendiri sudah menjadi korban. Cek legalitas penawaran di OJK dan Bappebti sebelum menaruh uang.",
    options: [
      o("Ikut dengan deposit kecil sebagai percobaan", false, "Skema ini biasanya memberi untung kecil di awal agar korban menaruh dana lebih besar."),
      o("Tidak ikut, tanyakan ke temanmu soal legalitasnya, dan cek ke OJK/Bappebti", true),
      o("Ikut karena yang mengajak teman dekat, jadi aman", false, "Kedekatan bukan bukti keamanan; teman pun bisa menjadi korban atau diretas."),
      o("Minta bukti tangkapan layar saldo lain sebelum ikut", false, "Tangkapan layar mudah dipalsukan dan bukan bukti legalitas."),
    ],
  },
  {
    title: "Bukti transfer pembeli",
    description: "Kamu menjual laptop bekas. Pembeli mengirim tangkapan layar bukti transfer Rp3.500.000 dan mendesak barang dikirim hari ini, tetapi saldo di aplikasi bankmu belum bertambah.",
    category: "transaksi", difficulty: "MEDIUM",
    explanation: "Bukti transfer berupa gambar mudah dipalsukan. Satu-satunya bukti adalah dana yang benar-benar masuk pada mutasi rekening resmi. Jangan mengirim barang sebelum itu.",
    options: [
      o("Kirim barang sekarang karena buktinya terlihat asli", false, "Gambar bukti transfer bisa dibuat dalam hitungan menit."),
      o("Tunggu sampai dana terlihat masuk di mutasi rekening resmi baru kirim barang", true),
      o("Minta pembeli mengirim ulang bukti dengan resolusi lebih tinggi", false, "Kualitas gambar tidak menjamin dana masuk."),
      o("Kirim barang, lalu cek saldo besok", false, "Barang yang sudah dikirim sulit ditarik kembali."),
    ],
  },
  {
    title: "Pindah ke WhatsApp tanpa rekber",
    description: "Di marketplace, seorang penjual menawarkan ponsel dengan harga jauh di bawah pasar. Ia berkata, \"Kita lanjut di WhatsApp aja ya, transfer langsung tanpa rekber biar lebih murah dan cepat.\"",
    category: "transaksi", difficulty: "MEDIUM",
    explanation: "Memindahkan transaksi keluar platform menghilangkan perlindungan pembeli. Harga yang jauh di bawah pasar dan ajakan tanpa rekber adalah kombinasi tanda bahaya.",
    options: [
      o("Setuju agar dapat harga murah", false, "Setelah transfer, penjual bisa menghilang dan platform tidak dapat membantu."),
      o("Tetap bertransaksi lewat fitur pembayaran resmi platform atau batalkan", true),
      o("Transfer separuh dulu sebagai tanda jadi", false, "Separuh uangmu tetap akan hilang bila ini penipuan."),
      o("Minta foto KTP penjual sebagai jaminan", false, "KTP bisa palsu atau curian dan bukan perlindungan transaksi."),
    ],
  },
  {
    title: "Paket tertahan, bayar biaya",
    description: "Kamu memang sedang menunggu paket. SMS masuk: \"Paket Anda tertahan di bea cukai. Bayar biaya Rp25.000 di https://cek-paket-bea.top untuk melepaskan.\" Nama ekspedisi tidak disebutkan.",
    category: "phishing", difficulty: "HARD",
    explanation: "Penipu memanfaatkan momen saat korban benar-benar menunggu paket. Ekspedisi tidak meminta pembayaran lewat tautan SMS acak, dan nama ekspedisi tidak disebut. Periksa status lewat aplikasi atau situs ekspedisi yang kamu buka sendiri.",
    options: [
      o("Bayar saja karena nominalnya kecil dan kamu memang menunggu paket", false, "Nominal kecil membuat orang lengah; data kartu atau e-wallet yang dimasukkan bisa disalahgunakan."),
      o("Cek nomor resi lewat aplikasi atau situs resmi ekspedisi yang kamu buka sendiri", true),
      o("Balas SMS dan tanyakan paket yang mana", false, "Membalas mengonfirmasi bahwa nomormu aktif."),
      o("Klik tautan untuk melihat rincian, tanpa membayar", false, "Halaman tersebut bisa mencuri data atau memicu unduhan berbahaya."),
    ],
  },
  {
    title: "Rekrutmen via Telegram dengan biaya seragam",
    description: "Setelah melamar di situs lowongan, seorang \"HRD\" menghubungimu lewat Telegram. Wawancara dilakukan lewat chat, kamu langsung diterima, lalu diminta transfer Rp350.000 untuk seragam dan medical check yang \"dikembalikan saat gajian\".",
    category: "pekerjaan-palsu", difficulty: "HARD",
    explanation: "Meski kamu yang melamar, biaya di muka dan seleksi lewat chat pribadi adalah tanda penipuan. Perusahaan resmi tidak memungut biaya pelamar. Verifikasi lewat situs atau kontak resmi perusahaan yang kamu cari sendiri.",
    options: [
      o("Transfer karena nominalnya kecil dan dijanjikan kembali", false, "Janji pengembalian hampir selalu tidak ditepati."),
      o("Verifikasi ke kontak atau situs resmi perusahaan, dan menolak membayar biaya apa pun", true),
      o("Minta mereka mengirim foto kartu identitas karyawan", false, "Dokumen seperti itu mudah dipalsukan."),
      o("Bayar hanya setengahnya sebagai bukti keseriusan", false, "Tetap kehilangan uang tanpa jaminan apa pun."),
    ],
  },
  {
    title: "Atasan minta beli voucher",
    description: "WhatsApp dari nomor baru dengan foto profil atasanmu: \"Saya sedang rapat, tidak bisa telepon. Tolong beli 5 voucher game Rp500.000 dan kirim kodenya ke saya sekarang, nanti saya ganti. Urgent.\"",
    category: "penyamaran", difficulty: "HARD",
    explanation: "Foto profil mudah disalin. Alasan tidak bisa menelepon, nomor baru, dan permintaan mendesak adalah pola penyamaran atasan. Konfirmasi lewat kanal yang sudah kamu kenal, misalnya menelepon nomor lama atau bertanya ke rekan kerja.",
    options: [
      o("Beli voucher agar atasan tidak kecewa", false, "Kode voucher yang sudah dikirim tidak bisa ditarik kembali."),
      o("Konfirmasi lewat nomor lama atau rekan kerja sebelum melakukan apa pun", true),
      o("Balas dan minta atasan mengirim foto selfie", false, "Foto bisa dicuri atau dibuat ulang; verifikasi harus lewat kanal terpisah."),
      o("Beli satu voucher dulu sebagai tes", false, "Tetap merugikan dan menandakan kamu mudah ditekan."),
    ],
  },
  {
    title: "Maaf, salah kirim OTP",
    description: "Kamu menerima SMS berisi kode OTP yang tidak pernah kamu minta. Beberapa menit kemudian orang tak dikenal mengirim chat: \"Maaf kak, salah kirim OTP ke nomor kakak. Boleh tolong kirim ulang kodenya?\"",
    category: "permintaan-otp", difficulty: "MEDIUM",
    explanation: "OTP yang tidak kamu minta berarti ada pihak yang mencoba masuk ke salah satu akunmu atau mendaftarkan nomormu. Jangan kirim kodenya. Ganti password akun penting dan aktifkan verifikasi dua langkah.",
    options: [
      o("Kirim ulang kodenya karena kasihan dan ia sepertinya salah kirim", false, "Dengan kode itu pelaku menyelesaikan pengambilalihan akunmu."),
      o("Jangan kirim kodenya, ganti password akun penting, dan aktifkan verifikasi dua langkah", true),
      o("Kirim kode tapi hapus 2 digit terakhir", false, "Kode yang tidak lengkap tidak berguna bagi korban, tetapi pelaku akan terus mendesak dan kamu tetap terpapar."),
      o("Abaikan saja tanpa mengecek akunmu", false, "OTP tak diminta adalah peringatan; periksa dan amankan akun."),
    ],
  },
  {
    title: "QR code untuk menerima refund",
    description: "Kamu menjual barang di marketplace. Pembeli berkata transaksinya gagal dan mengirim QR code: \"Scan QR ini di aplikasi e-wallet untuk menerima refund dari kami.\"",
    category: "transaksi", difficulty: "HARD",
    explanation: "Memindai QR pembayaran berarti kamu yang membayar, bukan menerima uang. Untuk menerima dana tidak diperlukan memindai kode dari pihak lain. Gunakan fitur resmi platform untuk refund dan periksa detail sebelum menyetujui apa pun.",
    options: [
      o("Scan QR code karena pembeli bilang itu untuk refund", false, "QR tersebut kemungkinan adalah kode pembayaran sehingga saldomu akan berkurang."),
      o("Tolak, minta refund diproses lewat fitur resmi platform, dan periksa kembali sebelum menyetujui apa pun", true),
      o("Scan QR tetapi batalkan di langkah terakhir", false, "Tidak ada alasan memindai QR dari pihak yang tidak terverifikasi."),
      o("Kirim tangkapan layar saldo e-wallet agar pembeli bisa memastikan", false, "Informasi saldo bisa membantu pelaku menyesuaikan jumlah penipuan."),
    ],
  },
];
