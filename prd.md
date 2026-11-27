# PRD — Portal Mading Digital Gelar Karya Siswa & SPMB

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)
================================================================================

## 1. Nama Projek & Problem Statement
- **Nama Projek (Sementara / Dapat Disesuaikan):** **Portal Mading Karya & SPMB**
- **Problem Statement:**
  Sekolah membutuhkan satu wadah digital modern yang mudah diakses dari HP maupun Laptop untuk dua kebutuhan utama sekaligus:
  1. **Mading Digital Gelar Karya Siswa:** Menampilkan hasil karya terbaik siswa (proyek P5, seni, teknologi, literasi, dll.) secara visual, interaktif, dan dapat diapresiasi oleh orang tua maupun masyarakat umum.
  2. **Portal SPMB (Sistem Penerimaan Murid Baru):** Menyediakan informasi lengkap (jadwal gelombang, syarat berkas, kuota, FAQ) sekaligus formulir pendaftaran online yang langsung tersimpan rapi ke database dan mudah diekspor panitia ke Excel/CSV.

---

## 2. Peran Pengguna (User Roles)
1. **Pengunjung Publik (Orang Tua, Calon Siswa, Masyarakat, Siswa):**
   - Menjelajahi Mading Digital Gelar Karya Siswa (filter kategori, pencarian, lihat detail karya).
   - Memberikan **Apresiasi (Like)** dan **Komentar** pada karya siswa.
   - Membaca informasi SPMB (alur, jadwal, syarat, pengumuman).
   - Mengisi **Form Pendaftaran SPMB Online** dan mendapatkan **Nomor Pendaftaran Unik** (`SPMB-YYYYMM-XXX`).
   - Menghubungi panitia secara instan melalui tombol **Chat WhatsApp Panitia**.
2. **Admin / Guru / Panitia Sekolah (Login Terproteksi via Supabase Auth):**
   - Mengunggah, mengedit, dan menghapus data **Gelar Karya Siswa** (beserta upload foto karya ke Supabase Storage).
   - Mengelola & memoderasi **Komentar Pengunjung** (tampilkan/sembunyikan/hapus komentar tidak pantas).
   - Mengelola **Papan Pengumuman Mading** (banner sorotan agenda & info penting).
   - Melihat, mencari, memfilter, memperbarui status verifikasi pendaftar **SPMB**, serta **Export Data Pendaftar ke CSV/Excel**.
   - Mengatur informasi dasar portal (nama sekolah, nomor WhatsApp panitia, status buka/tutup SPMB).

---

## 3. Arsitektur & Lingkungan Kerja
- **Frontend:** React + Vite + Tailwind CSS (SPA responsif *Mobile-First* untuk HP & *Grid Multi-Kolom* untuk Laptop).
- **Backend & Database:** **Supabase** (PostgreSQL Database, Supabase Auth untuk Admin, Supabase Storage untuk foto karya & berkas, serta PostgreSQL RPC/Function untuk penomoran kode unik sekuensial anti-tabrakan).
- **Source Control & Hosting:** **GitHub** + **Vercel** (Auto-deploy setiap ada pembaruan kode, gratis, cepat, dan HTTPS otomatis).
- **Saran Arsitektur (Modular Terstruktur):**
  Menggunakan struktur **Modular** (`src/components/`, `src/pages/`, `src/lib/supabase.js`, `src/utils/`) agar fitur Mading Karya, SPMB, dan Panel Admin terpisah rapi, mudah dirawat, dan scalable.
- **Standar Performa & Data:**
  - **Search, Filter & Pagination Murni di Backend:** Query ke Supabase menggunakan `.ilike()`, `.eq()`, dan `.range(offset, offset + limit - 1)` (*On-Demand / Lazy Loading*).
  - **Client-Side In-Memory Caching:** Data halaman yang sudah dibuka disimpan di memori state/cache klien agar perpindahan tab/menu instan (0 detik) tanpa loading berulang, dilengkapi tombol **"Refresh Data"**.

---

## 4. Alur Kerja Aplikasi (User Flow)
### A. Alur Pengunjung Publik
1. Buka Portal Web dari HP atau Laptop -> langsung disambut **Beranda Mading Digital** (Banner Pengumuman Utama + Ringkasan Statistik Karya & Kuota SPMB + Etalase Karya Terbaru).
2. **Eksplorasi Gelar Karya:** Klik menu **Mading Karya** -> pilih kategori (misal: *Teknologi, Seni Rupa, Proyek P5, Literasi*) atau ketik kata kunci -> klik kartu karya untuk melihat foto besar, deskripsi, nama pembuat & kelas -> klik tombol **Apresiasi (Like)** atau tulis **Komentar**.
3. **Informasi & Daftar SPMB:** Klik menu **Info & Daftar SPMB** -> baca jadwal gelombang, syarat berkas, dan kuota -> isi **Form Pendaftaran SPMB** -> klik **Kirim Pendaftaran** -> muncul kartu bukti pendaftaran berisi **Nomor Pendaftaran (`SPMB-YYYYMM-XXX`)** + tombol **Konfirmasi via WhatsApp Panitia**.

### B. Alur Admin / Panitia
1. Klik menu **Panel Admin** (di menu overflow kanan atau footer) -> login menggunakan Email & Password panitia (Supabase Auth).
2. Masuk ke **Dashboard Admin**:
   - **Tab Kelola Karya:** Tambah karya baru (kode otomatis `KRY-YYYYMM-XXX`, upload foto ke Supabase Storage), edit, atau hapus karya.
   - **Tab Data Pendaftar SPMB:** Lihat daftar pendaftar dalam tabel responsif, ubah status (`Menunggu Verifikasi`, `Terverifikasi`, `Diterima`, `Cadangan`), cari/filter, atau klik **Export CSV/Excel**.
   - **Tab Pengumuman & Moderasi:** Tambah/edit pengumuman mading dan hapus komentar yang tidak sesuai.
   - **Tab Pengaturan Portal:** Ubah nomor WA panitia, jadwal SPMB, dan status pendaftaran.

---

## 5. Desain Basis Data (Supabase PostgreSQL)
*Catatan Standar ZettBOT: Nama tabel tidak menggunakan karakter underscore (`_`).*

### 1. Tabel `karyasiswa`
| Nama Kolom | Tipe Data | Keterangan | Contoh Isi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik sistem | `a1b2c3d4-...` |
| `kodekarya` | `text` (Unique) | Kode sekuensial otomatis | `KRY-202611-001` |
| `judul` | `text` | Judul karya siswa | `Robot Penyiram Tanaman Otomatis` |
| `kategori` | `text` | Kategori karya | `Teknologi` |
| `namasiswa` | `text` | Nama pembuat / kelompok | `Budi Santoso & Tim` |
| `kelas` | `text` | Kelas / Jurusan | `VIII-A` |
| `deskripsi` | `text` | Penjelasan karya | `Menggunakan sensor kelembaban tanah...` |
| `fotourl` | `text` | URL foto di Supabase Storage | `https://.../karya-001.jpg` |
| `videourl` | `text` | Opsional link YouTube/Drive | `https://youtube.com/...` |
| `jumlahlike` | `integer` | Total apresiasi | `42` |
| `dibuatpada` | `timestamptz` | Waktu publikasi | `2026-11-27T10:00:00Z` |

### 2. Tabel `komentarkarya`
| Nama Kolom | Tipe Data | Keterangan | Contoh Isi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik komentar | `e5f6g7h8-...` |
| `karyaid` | `uuid` (FK) | Relasi ke `karyasiswa.id` | `a1b2c3d4-...` |
| `namapengunjung` | `text` | Nama pengirim komentar | `Ibu Sari (Wali Murid)` |
| `isikomentar` | `text` | Isi pesan apresiasi | `Keren sekali idenya, sangat bermanfaat!` |
| `tampil` | `boolean` | Status moderasi (default `true`) | `true` |
| `dibuatpada` | `timestamptz` | Waktu kirim | `2026-11-27T11:30:00Z` |

### 3. Tabel `pendaftarspmb`
| Nama Kolom | Tipe Data | Keterangan | Contoh Isi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik sistem | `i9j0k1l2-...` |
| `nopendaftaran` | `text` (Unique) | Kode sekuensial otomatis | `SPMB-202611-001` |
| `namalengkap` | `text` | Nama calon murid baru | `Andi Pratama` |
| `asalsekolah` | `text` | Sekolah asal | `SDN 01 Harapan` |
| `tempatlahir` | `text` | Kota lahir | `Bandung` |
| `tanggallahir` | `date` | Tanggal lahir | `2014-05-12` |
| `jeniskelamin` | `text` | Laki-laki / Perempuan | `Laki-laki` |
| `namaortu` | `text` | Nama Orang Tua / Wali | `Bapak Hendra` |
| `nowhatsapp` | `text` | Nomor WA aktif | `081234567890` |
| `alamat` | `text` | Alamat domisili | `Jl. Merdeka No. 10` |
| `jalurpendaftaran` | `text` | Zonasi / Prestasi / Afirmasi / Reguler | `Prestasi` |
| `statusverifikasi` | `text` | Status oleh panitia | `Menunggu Verifikasi` |
| `dibuatpada` | `timestamptz` | Waktu mendaftar | `2026-11-27T12:00:00Z` |

### 4. Tabel `pengumuman`
| Nama Kolom | Tipe Data | Keterangan | Contoh Isi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik | `m3n4o5p6-...` |
| `judul` | `text` | Judul pengumuman | `Gelar Karya P5 & Pendaftaran Gelombang 1` |
| `isi` | `text` | Ringkasan info | `Pendaftaran SPMB dibuka s.d. 30 Juni...` |
| `label` | `text` | Tag kategori info | `SPMB` / `Gelar Karya` / `Agenda` |
| `aktif` | `boolean` | Status tampil di mading | `true` |
| `dibuatpada` | `timestamptz` | Waktu dibuat | `2026-11-27T08:00:00Z` |

### 5. Tabel `pengaturanportal`
| Nama Kolom | Tipe Data | Keterangan | Contoh Isi |
| :--- | :--- | :--- | :--- |
| `id` | `integer` (PK) | Selalu `1` (Single row config) | `1` |
| `namasekolah` | `text` | Nama sekolah | `SMP Nusantara Berkarya` |
| `wapanitia` | `text` | Nomor WA resmi panitia (format 628...) | `6281234567890` |
| `statusspmb` | `text` | `Buka` / `Tutup` | `Buka` |
| `infogelombang` | `text` | Ringkasan jadwal SPMB | `Gelombang 1: 1 Mei - 30 Juni 2027` |
| `syaratberkas` | `text` | Daftar syarat berkas (dipisah baris baru) | `Fotokopi KK\nAkta Kelahiran\nPas Foto 3x4` |

---

## 6. Aturan Validasi & Logika Khusus
1. **Penomoran Kode Unik Sekuensial Anti-Tabrakan (`MAX + 1`):**
   - Dibuat melalui **PostgreSQL Function (`generate_kode_berikutnya`)** dengan *advisory lock* / transaksi atomik di Supabase:
     - Karya Siswa: `KRY-YYYYMM-XXX` (contoh: `KRY-202611-001`)
     - Pendaftar SPMB: `SPMB-YYYYMM-XXX` (contoh: `SPMB-202611-001`)
   - Memindai nomor urut tertinggi pada bulan berjalan (`YYYYMM`), bukan menghitung jumlah baris, sehingga aman jika ada data yang dihapus.
2. **Keamanan & Sanitasi Input:**
   - Kredensial Supabase (`VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`) disimpan di `.env` / Environment Variables Vercel, tidak pernah di-hardcode.
   - **Row Level Security (RLS)** aktif di semua tabel:
     - Publik boleh `SELECT` karya, komentar (`tampil = true`), pengumuman (`aktif = true`), pengaturan; boleh `INSERT` komentar & pendaftar SPMB; boleh memanggil RPC `increment_like`.
     - Publik **dilarang** membaca data pribadi pendaftar SPMB (`pendaftarspmb` hanya bisa `SELECT`/`UPDATE`/`DELETE` oleh Admin yang login, kecuali cek status berdasarkan kombinasi Nomor Pendaftaran + Tanggal Lahir jika diaktifkan).
     - Hanya Admin terautentikasi yang bisa `INSERT`/`UPDATE`/`DELETE` karya, pengumuman, dan pengaturan.
   - Validasi nomor WhatsApp, panjang karakter, dan tipe file gambar (JPG/PNG/WebP maks 2MB) sebelum upload.

---

## 7. Rencana Antarmuka (Warm & Creative Showcase — Anti-AI Aesthetic)
- **Identitas Visual:**
  - Palet hangat ala papan mading kreatif modern: Latar *Warm Cream/Sand* (`#FAF8F5`), kartu putih bersih (`#FFFFFF`) dengan border halus, teks utama *Deep Slate* (`#1E293B`), serta aksen warna cerah yang harmonis per kategori karya (Teal/Emerald untuk Teknologi, Amber/Terracotta untuk Seni, Indigo untuk Literasi, Rose untuk P5/Sosial).
  - **Ikon SVG Vektor Tajam** di seluruh tombol & navigasi (tanpa emoji norak bertebaran).
  - **Micro-Interactions:** Efek hover elevasi halus, ring fokus aksesibel, transisi mulus.
- **Navigasi Pintar (Mobile-Friendly First):**
  - Navbar responsif dengan menu esensial: **Beranda Mading**, **Gelar Karya**, **Info & Daftar SPMB**, plus **1 tombol menu kanan ("Lainnya" / ikon menu)** untuk akses cepat ke **Kontak Panitia** & **Panel Admin**.
- **Tata Letak Dashboard & Tabel:**
  - Kartu ringkasan statistik menggunakan **Grid 2–3 kolom** (anti-tumpuk vertikal).
  - Tabel data pendaftar SPMB di Panel Admin menggunakan **Baris Gendut Rapi** (anti-terpotong ellipsis pada nama/nomor pendaftaran) & skala font responsif di layar HP.

---

## 8. Kriteria Pengujian
- [ ] Tampilan responsif rapi di layar HP (360px–430px) maupun Laptop (1280px+).
- [ ] Pengunjung dapat melihat, mencari, dan memfilter karya siswa berdasarkan kategori dengan pagination backend.
- [ ] Pengunjung dapat memberikan Like dan Komentar pada karya siswa, dan data tersimpan permanen di Supabase.
- [ ] Calon siswa dapat mengisi Form SPMB, mendapatkan nomor unik `SPMB-YYYYMM-XXX`, dan langsung bisa konfirmasi ke WhatsApp Panitia.
- [ ] Admin dapat login, menambah karya beserta upload foto, mengubah status pendaftar SPMB, dan mengunduh data pendaftar ke format CSV/Excel.
- [ ] Build produksi (`npm run build`) berjalan sukses tanpa error untuk siap di-push ke GitHub & Vercel.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================

- **Status Arsitektur & Lingkungan Aktif:** Terimplementasi dengan arsitektur dua tema: **Tampilan Publik** bergaya *Mading Kreatif Hangat* (`#FAF8F5`, `Navbar.jsx`, aksen Teal & Amber) dan **Panel Admin** bergaya *Dashboard EdTech Biru* (`SidebarLayout.jsx` + `AdminPage.jsx`: Sidebar Kiri, Header Search, Hero Banner Biru, 4 Kartu Aksi Cepat, Donut Chart Real-Time, & Panel Samping Kanan).
- **Skema Kolom Database Terkini:** Mengacu pada Bagian 5 Zona Atas (`karyasiswa`, `komentarkarya`, `pendaftarspmb`, `pengumuman`, `pengaturanportal`), didefinisikan pada `supabase/schema.sql`.
- **Logika Bisnis & Formula Hitung Berlaku:**
  - Penomoran kode unik sekuensial atomik via PostgreSQL Trigger (`KRY-YYYYMM-XXX` & `SPMB-YYYYMM-XXX`).
  - Search, filter, dan pagination dieksekusi di backend Supabase.
  - Visualisasi Donut Chart sebaran kategori karya di Overview Dashboard Admin dihitung real-time dari Supabase.
  - Client-side in-memory caching aktif untuk perpindahan menu instan.
- **Log Pembaruan Resmi:**
  - `2026-11-27`: Penyusunan PRD awal & implementasi penuh Portal Mading Digital Gelar Karya Siswa & SPMB.
  - `2026-11-27`: Pemisahan tema UI: Publik tetap bergaya **Mading Kreatif Hangat**, sedangkan khusus **Panel Admin** menggunakan desain **Dashboard EdTech Biru**.
