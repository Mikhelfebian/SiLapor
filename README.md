# SiLapor — Sistem Pelaporan Fasilitas Kampus

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

**SiLapor** adalah aplikasi web pelaporan kerusakan dan pemantauan inventaris fasilitas kampus berbasis React, Vite, Tailwind CSS, dan Supabase. Aplikasi ini dirancang untuk mempercepat alur pelaporan sarana dan prasarana kampus melalui pemisahan dua portal terproteksi: **Portal Mahasiswa** untuk pelaporan & pelacakan status, serta **Panel Admin Sarpras** untuk verifikasi, penugasan teknisi, manajemen aset, dan analitik.

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
3. [Struktur Direktori](#struktur-direktori)
4. [Instalasi & Menjalankan Lokal](#instalasi--menjalankan-lokal)
5. [Skrip NPM](#skrip-npm)
6. [Integrasi Supabase](#integrasi-supabase)
7. [Keamanan & Optimasi](#keamanan--optimasi)
8. [Deployment (Vercel)](#deployment-vercel)
9. [Kontribusi & Lisensi](#kontribusi--lisensi)

---

## Fitur Utama

### 1. Halaman Publik
* **Landing Page (`/`):** Halaman informasi utama aplikasi dengan animasi interaktif (*GSAP ScrollTrigger*, *Motion*, dan *Lenis Smooth Scroll*).
* **Login (`/login`):** Halaman autentikasi terpadu untuk mahasiswa dan admin sarpras, dilengkapi fitur permintaan reset kata sandi.

### 2. Portal Mahasiswa (`/mahasiswa`)
* **Buat Laporan (`/mahasiswa/lapor`):** Formulir pelaporan kerusakan fasilitas lengkap dengan pilihan kategori fasilitas, lokasi ruangan, tingkat urgensi, deskripsi masalah, serta unggah foto bukti ke Supabase Storage.
* **Riwayat Laporan (`/mahasiswa/riwayat`):** Pelacakan status laporan secara *real-time* (*Menunggu*, dalam proses perbaikan, selesai, atau ditolak beserta alasannya), fitur pencarian & filter, pratinjau foto (*Photo Lightbox*), serta pembatalan laporan selama status masih `Menunggu`.
* **Profil & Keamanan (`/mahasiswa/profil`):** Pengelolaan informasi profil mahasiswa dan pembaruan kata sandi akun.

### 3. Panel Admin Sarpras (`/admin`)
* **Manajemen Laporan (`/admin/laporan`):** Verifikasi laporan masuk, pembaruan status penanganan, penugasan teknisi, pencatatan alasan penolakan, pencarian & filter lanjutan, serta ekspor data laporan ke format Excel (`.xlsx`).
* **Inventaris Aset (`/admin/inventaris`):** Pendataan aset fasilitas kampus berdasarkan kode prefiks (`AC`, `PRJ`, `SWT`, `ELK`, `KRS`, `WBD`, `FSL`), lokasi ruangan, kondisi aset, riwayat inspeksi, serta ekspor inventaris ke Excel.
* **Analitik (`/admin/analitik`):** Ringkasan metrik pelaporan, pemantauan performa penanganan kerusakan, dan ekspor laporan analitik ke Excel.
* **Pengaturan Sistem (`/admin/pengaturan`):**
  * Konfigurasi SLA (batas waktu verifikasi, perbaikan minor/mayor, eskalasi otomatis, notifikasi email, wajib alasan penolakan, dan mode hari libur).
  * Manajemen data master (daftar ruangan dan kategori fasilitas).
  * Manajemen akun pengguna dan penanganan permintaan reset kata sandi.
* **Profil Admin (`/admin/profil`):** Pengelolaan profil dan kata sandi akun administrator.

---

## Teknologi yang Digunakan

| Kategori | Teknologi |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router DOM v7 |
| **Styling & Ikon** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **Animasi & UX** | Motion (`motion/react`), GSAP + ScrollTrigger, Lenis Smooth Scroll |
| **Backend & Storage** | Supabase (`@supabase/supabase-js` — PostgreSQL, RPC, Storage) |
| **Ekspor Data** | SheetJS (`xlsx`) |
| **Linting** | ESLint |
| **Deployment** | Vercel |

---

## Struktur Direktori

```text
silapor/
├── public/                     # Aset statis (logo.svg, hero-gelora.jpg)
├── src/
│   ├── components/             # Komponen reusable (AdminLayout, MahasiswaLayout, ProtectedRoute, PhotoLightboxModal, ErrorBoundary, dll.)
│   ├── config/                 # Konfigurasi situs (siteConfig.js) & kategori/ruangan (categories.js)
│   ├── context/                # State global aplikasi (AppContext.jsx, useApp.js)
│   ├── hooks/                  # Custom React hooks (useClickOutside.js)
│   ├── lib/                    # Inisialisasi Supabase client, GSAP, dan Lenis smooth scroll
│   ├── pages/                  # Halaman publik & Portal Mahasiswa (Landing, Login, Lapor, Riwayat, Profil)
│   │   └── admin/              # Halaman Panel Admin (Laporan, Inventaris, Analitik, Pengaturan, Profil)
│   ├── services/               # Layer komunikasi database & Storage Supabase (silaporDb.js)
│   ├── utils/                  # Utilitas ekspor Excel dengan sanitasi formula (excelExport.js)
│   ├── App.jsx                 # Konfigurasi routing & layout utama
│   ├── index.css               # Entry point Tailwind CSS
│   └── main.jsx                # Root render React
├── .env.example                # Template variabel lingkungan Supabase
├── eslint.config.js            # Konfigurasi ESLint
├── vercel.json                 # Konfigurasi SPA rewrite & HTTP security headers
├── vite.config.js              # Konfigurasi Vite & code splitting
└── package.json
```

---

## Instalasi & Menjalankan Lokal

### Prasyarat
* **Node.js** (disarankan v20 atau lebih baru)
* **npm**
* Proyek **Supabase** aktif (Database PostgreSQL + Storage Bucket)

### Langkah-langkah

1. **Clone repositori**
   ```bash
   git clone https://github.com/mikhelfebian/silapor.git
   cd silapor
   ```

2. **Instal dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Salin file `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Buka file `.env` dan isi kredensial dari **Supabase Dashboard → Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_SUPABASE_BUCKET=report-evidence
   ```

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka browser dan akses `http://localhost:5173`.

---

## Skrip NPM

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite dengan Hot Module Replacement (HMR) |
| `npm run build` | Membangun aplikasi untuk produksi ke dalam direktori `dist/` |
| `npm run preview` | Menjalankan pratinjau lokal dari hasil `build` produksi |
| `npm run lint` | Menjalankan pemeriksaan kualitas kode menggunakan ESLint |

---

## Integrasi Supabase

Layer layanan `src/services/silaporDb.js` berkomunikasi dengan skema Supabase berikut:

### Tabel Database
* `reports` — Data laporan kerusakan fasilitas.
* `assets` — Data inventaris aset kampus.
* `profiles` — Informasi profil pengguna (mahasiswa & admin).
* `reset_requests` — Daftar permintaan reset kata sandi.
* `system_settings` & `site_settings` — Konfigurasi SLA dan pengaturan situs.
* `facility_categories` & `rooms` — Data master kategori fasilitas dan daftar ruangan.

### Storage Bucket
* `report-evidence` — Penyimpanan foto bukti kerusakan yang diunggah mahasiswa.

### PostgreSQL RPC Functions
* `silapor_authenticate` & `silapor_logout` — Autentikasi pengguna dan pencabutan sesi.
* `silapor_get_me` — Validasi token sesi aktif.
* `silapor_change_password` & `silapor_request_reset` — Pembaruan dan permintaan reset kata sandi.
* `silapor_list_accounts`, `silapor_admin_update_account`, `silapor_reset_demo_accounts` — Manajemen akun oleh admin.

---

## Keamanan & Optimasi

* **Kontrol Akses Berbasis Peran:** Proteksi rute (`ProtectedRoute`) membatasi akses antara peran `mahasiswa` dan `admin`, dilengkapi `ErrorBoundary` untuk menangani galat antarmuka secara aman.
* **Autentikasi Sesi Kustom:** Token sesi dikirim melalui *header* `x-silapor-session` menggunakan *custom fetch* Supabase dan divalidasi di sisi *database* via RPC.
* **Proteksi Ekspor Excel:** Sanitasi sel otomatis pada `src/utils/excelExport.js` untuk mencegah celah *Excel Formula Injection*.
* **HTTP Security Headers:** Konfigurasi `vercel.json` menerapkan *Content-Security-Policy (CSP)*, *Strict-Transport-Security (HSTS)*, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, dan `Permissions-Policy`.
* **Optimasi Build:** Penerapan *lazy loading* pada tingkat halaman serta pemisahan *chunk vendor* (`react`, `motion`, `gsap/lenis`, `lucide-react`, `supabase`) di `vite.config.js`.

---

## Deployment (Vercel)

Repositori ini sudah dilengkapi `vercel.json` untuk menangani *client-side routing* (SPA rewrites) dan *HTTP security headers*.

1. Impor repositori `mikhelfebian/silapor` ke dashboard **Vercel**.
2. Masuk ke **Settings → Environment Variables**, lalu tambahkan:
   * `VITE_SUPABASE_URL`
   * `VITE_SUPABASE_ANON_KEY`
   * `VITE_SUPABASE_BUCKET`
3. Klik **Deploy**. Vercel akan otomatis menjalankan `npm run build` dan menyajikan direktori `dist/`.

---

## Kontribusi & Lisensi

Proyek ini dikembangkan oleh **[mikhelfebian](https://github.com/mikhelfebian)** sebagai proyek pertama dalam pengembangan aplikasi web pelaporan fasilitas kampus.

Jika Anda menemukan *bug* atau memiliki saran pengembangan, silakan buat *Issue* atau ajukan *Pull Request*.
