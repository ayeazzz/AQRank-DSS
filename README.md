# AQ-Rank — Air Quality Ranking (Decision Support System)

**AQ-Rank** adalah aplikasi web berbasis **Decision Support System (DSS)** untuk membantu menganalisis kualitas udara dan menentukan urutan prioritas wilayah penanganan pencemaran udara secara objektif berbasis data.

Aplikasi ini menggabungkan dua metode utama:
- **Rank Sum (RS)** — menghitung bobot prioritas kriteria secara otomatis berdasarkan urutan tingkat kepentingan kriteria:
  $$W_j = \frac{2(n + 1 - r_j)}{n(n + 1)}$$
- **TOPSIS** *(Technique for Order of Preference by Similarity to Ideal Solution)* — menormalisasi matriks keputusan, melakukan pembobotan, menghitung solusi ideal positif ($A^+$) & negatif ($A^-$), jarak ($D^+, D^-$), serta nilai kedekatan relatif ($C_i = \frac{D^-}{D^+ + D^-}$). Wilayah dengan nilai $C_i$ terendah menjadi **Prioritas Utama** mitigasi.

---

## Fitur Utama

- **Autentikasi & Akun Pengguna:** Daftar (`/signup`), Masuk (`/login`), proteksi halaman, kelola profil, serta ubah kata sandi dengan validasi real-time.
- **Input Data Terstruktur (`/input-data`):** Judul analisis anti-duplikat per user, CRUD kriteria & alternatif, drag-and-drop urutan prioritas kriteria (otomatis memperbarui `C1, C2, ...` dan bobot), simpan sebagai **Arsip**, serta matriks penilaian alternatif.
- **Bobot Rank Sum (`/bobot`):** Rumus, penjelasan 3 langkah, tabel perhitungan langkah demi langkah, dan visualisasi Donut Chart proporsi bobot.
- **Hasil Ranking & Detail Perhitungan (`/hasil`):** Rekomendasi prioritas utama, tabel peringkat berwarna per tingkat prioritas, stepper detail 4 langkah TOPSIS, dan **Unduh Laporan CSV** yang langsung rapi saat dibuka di Microsoft Excel.
- **Riwayat Analisis (`/riwayat`):** Arsip dan hasil analisis yang tersimpan di **Supabase PostgreSQL**, dapat dibuka kembali, dilanjutkan dari arsip, atau dihapus secara *cascade*.

---

## Tech Stack

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js`, `@supabase/ssr`)
- **Algoritma DSS:** Pure TypeScript (`src/lib/dss/rankSum.ts`, `src/lib/dss/topsis.ts`)

---

## Panduan Instalasi & Menjalankan Aplikasi

### Prasyarat
- **Node.js** versi `20+` (disarankan `v20` / `v22` / `v24`)
- **npm** (sudah sepaket dengan Node.js)

### 1. Clone atau Pull Repository
```bash
git clone https://github.com/ayeazzz/AQRank-DSS.git
cd AQRank-DSS
```

Jika sudah pernah clone sebelumnya dan baru saja menarik pembaruan terbaru:
```bash
git pull origin main
```

### 2. Install Dependensi
Jalankan perintah berikut di root folder project:
```bash
npm install
```

> **Catatan Troubleshooting:** Jika setelah `git pull` muncul error seperti `Module not found: Can't resolve '@supabase/ssr'` atau `@supabase/supabase-js`, pastikan Anda menjalankan ulang `npm install` (atau pasang manual):
> ```bash
> npm install @supabase/ssr @supabase/supabase-js
> ```

### 3. Konfigurasi Environment Variables (`.env.local`)
Buat file `.env.local` di root folder project (file ini diabaikan oleh Git agar kredensial tetap aman), lalu isi dengan kredensial Supabase milik tim Anda:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:6543/postgres"
NEXT_PUBLIC_SUPABASE_URL="https://PROJECT_ID.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
AUTH_SECRET="ganti-dengan-secret-acak-yang-aman"
```

### 4. Setup Skema Database (Cukup Sekali untuk Satu Tim)
Jika database Supabase masih kosong, buka **Supabase Dashboard → SQL Editor**, lalu jalankan isi file `supabase-schema.sql` untuk membuat 6 tabel (`users`, `calculations`, `criteria`, `alternatives`, `alternative_values`, `calculation_results`) beserta fungsi transaksi `save_calculation_tx`.

*(Jika satu anggota tim sudah menjalankannya di database Supabase bersama, anggota tim lain tidak perlu menjalankannya lagi — cukup pasang `.env.local` yang sama.)*

### 5. Jalankan Aplikasi
```bash
npm run dev
```

Buka browser dan akses:
```text
http://localhost:3000
```

> **Tips untuk pengguna macOS:** Hindari menaruh folder project di dalam `~/Documents` yang tersinkronisasi **iCloud Drive** karena ribuan file di `node_modules/` dapat menyebabkan `next dev` / `next build` lambat atau mengalami `ETIMEDOUT`. Simpan project di folder lokal seperti `~/Projects/AQRank-DSS`.

### Perintah Lainnya
```bash
npm run build   # Build production & cek error TypeScript
npm run start   # Jalankan hasil build production
npm run lint    # Cek kualitas kode dengan ESLint
```

---

## Cara Menggunakan Aplikasi

1. **Buka Landing Page (`/`)** lalu klik **Mulai Analisis** untuk menuju halaman Masuk (`/login`) atau buat akun baru di Daftar (`/signup`).
2. **Masuk ke Dashboard (`/dashboard`)** untuk melihat ringkasan analisis terbaru dan status koneksi database.
3. **Buka Input Data (`/input-data`):**
   - Isi **Judul Analisis** lalu klik **Simpan Judul**.
   - Tambahkan **Kriteria** (beserta atribut `Benefit` / `Cost`), lalu seret kotak kriteria untuk mengatur urutan prioritas (`Rank 1` memiliki bobot terbesar).
   - Tambahkan minimal 2 **Alternatif** (wilayah/kandidat).
   - Anda bisa klik **Simpan sebagai Arsip** jika ingin melanjutkan nanti, atau klik **Simpan Kriteria & Alternatif** untuk membuka tabel **Input Penilaian**.
   - Lengkapi seluruh nilai penilaian (maks. `99.999.999`), lalu klik **Hitung Ranking & Simpan**.
4. **Cek Bobot Rank Sum (`/bobot`)** untuk melihat rincian perhitungan bobot dan Donut Chart proporsi kriteria.
5. **Lihat Hasil Ranking (`/hasil`)** untuk melihat rekomendasi prioritas utama, rincian 4 langkah TOPSIS (`Matriks Keputusan`, `Normalisasi`, `Terbobot & Solusi Ideal`, `Jarak Ideal & Ci`), dan klik **Unduh Laporan** untuk mengunduh file `.csv` yang langsung rapi dibuka di Microsoft Excel.
6. **Kelola Riwayat (`/riwayat`)** untuk mencari, membuka hasil lama, melanjutkan analisis berstatus **Arsip**, atau menghapus riwayat.

---

## Struktur Folder Singkat

```text
src/
├── app/
│   ├── page.tsx                  # Landing Page (/)
│   ├── login/ & signup/          # Autentikasi pengguna
│   ├── dashboard/                # Dashboard ringkasan
│   ├── input-data/               # Input judul, kriteria, alternatif, & matriks nilai
│   ├── bobot/                    # Perhitungan & visualisasi Bobot Rank Sum
│   ├── hasil/                    # Hasil Ranking TOPSIS, Detail 4 Langkah, & Export CSV
│   ├── riwayat/                  # Daftar riwayat (Selesai & Arsip)
│   ├── akun/                     # Kelola profil & ubah kata sandi
│   └── api/                      # Backend Route Handlers (auth, user, calculations, dss, health)
├── components/                   # AppShell (sidebar & header), modal, konfirmasi hapus, ikon
├── context/DssContext.tsx        # State global frontend
├── lib/
│   ├── dss/                      # Algoritma inti: rankSum.ts, topsis.ts, index.ts
│   ├── supabase/                 # Koneksi Supabase (server & client)
│   └── auth.ts                   # Hashing password (scrypt) & session cookie HMAC
└── middleware.ts                 # Proteksi rute berbasis sesi login
```
