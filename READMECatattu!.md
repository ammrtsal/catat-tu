# 💸 Catat tu! — Aplikasi Web Mobile Pencatatan Keuangan (PWA)

**Catat tu!** adalah aplikasi web *mobile-first* (PWA) untuk mencatat pemasukan, pengeluaran, serta perpindahan dana antara **Uang Saku (Tunai)** dan **Uang Mobile (Digital/Rekening)** secara terpisah namun tetap terintegrasi dalam satu total saldo gabungan.

Dokumen ini dirancang sebagai panduan arsitektur dan spesifikasi teknis (*Single Source of Truth*) agar dapat langsung dibaca dan dieksekusi oleh AI coding agent (**Antigravity**) maupun developer.

---

## 🎨 1. Konsep Visual & Design System ("Retro Forest OS")

Aplikasi menggabungkan estetika antarmuka **jendela komputer klasik (Retro OS)** dengan palet warna **hijau hutan gelap dan krem keemasan** yang elegan.

### Palet Warna Utama

| Peran | Kode Hex | Penggunaan |
| :--- | :--- | :--- |
| **Latar Belakang (Background)** | `#0F2A24` | Dasar layar utama aplikasi |
| **Permukaan (Surface)** | `#173B32` | Isi jendela, kartu saldo, daftar riwayat, modal popup |
| **Teks Utama (Text)** | `#F2EEE3` | Nominal saldo, judul transaksi, teks konten |
| **Aksen (Accent)** | `#D8C28A` | *Title bar* jendela, tombol utama (`Simpan`), tab aktif, *progress bar* (teks di atasnya `#0F2A24`) |
| **Redup / Garis Tepi (Border/Muted)** | `#8FA39B` | Garis bingkai kotak (`1.5px solid`), teks tanggal/jam, label sekunder |
| **Bayangan Keras (Hard Shadow)** | `#081814` | Efek bayangan tegas tanpa blur (`box-shadow: 4px 4px 0px #081814`) |

### Warna Status Transaksi

* **Pemasukan (`income`):** `#6EE7B7` (Hijau cerah lembut)
* **Pengeluaran (`expense`):** `#F28B82` (Merah koral lembut)
* **Pindah Saldo (`transfer`):** `#D8C28A` (Krem keemasan)

### Ciri Khas UI

* **Jendela Retro:** Setiap kartu/modal memiliki *title bar* berwarna `#D8C28A` dengan 3 ikon kontrol jendela kecil (`-`, `□`, `×`) di sudut kanan atas.
* **Sudut Tegas:** Gunakan `border-radius` kecil (`0px` hingga `4px`).
* **Tipografi:** Gunakan font *monospace* yang rapi seperti **IBM Plex Mono** atau **Space Mono** untuk judul *title bar*, tombol, dan nominal Rupiah agar angka sejajar.
* **Progress Bar Bersegmen:** Indikator pengeluaran bulanan berbentuk kotak-kotak terpisah ala jendela *downloading* klasik.
* **Container Mobile-First:** Lebar maksimal `430px` di tengah layar jika dibuka di desktop, penuh (`100%`) di layar HP.

---

## 🛠️ 2. Tech Stack & Hosting Gratis

* **Frontend Framework:** React + Vite + Tailwind CSS (ringan, cepat, sangat cocok untuk PWA).
* **Database & Autentikasi:** **Supabase** (PostgreSQL + Supabase Auth + Row Level Security) — *Free Tier*.
* **Hosting:** **Vercel** (Auto-deploy dari GitHub, HTTPS gratis) — *Free Tier*.
* **PWA Support:** `vite-plugin-pwa` (Manifest, Ikon, Service Worker agar bisa di-*install* lewat *Add to Home Screen*).

### Library Animasi & Interaksi (Pembagian Tugas)

Agar tidak terjadi konflik animasi pada elemen DOM yang sama, pembagian tugasnya adalah:

1. **GSAP (`gsap`):**
   * Animasi *counter* (angka berjalan) saat nominal saldo berubah.
   * Animasi pengisian kotak-kotak pada *segmented progress bar*.
   * Efek *stagger* (muncul berurutan) pada daftar riwayat transaksi.
2. **Motion (`motion` / Framer Motion):**
   * Transisi perpindahan halaman/tab pada *Bottom Navigation*.
   * Animasi buka-tutup *modal popup* jendela retro (efek *pop-in* ala dialog OS).
   * Interaksi tekan tombol (*micro-interaction* `whileTap`).
3. **Lenis (`lenis`):**
   * *Smooth scrolling* pada halaman utama dan daftar riwayat transaksi yang panjang.
4. **SweetAlert2 (`sweetalert2`):**
   * Seluruh notifikasi aksi (berhasil tambah uang, berhasil tarik tunai, berhasil top up, konfirmasi hapus transaksi, dan pesan error).
   * **Wajib dikustomisasi CSS-nya** agar tampilannya mengikuti gaya jendela *Retro Forest OS* (latar `#173B32`, teks `#F2EEE3`, garis tepi `#8FA39B`, tombol konfirmasi `#D8C28A`, tanpa sudut membulat berlebihan).

---

## 🧠 3. Logika Bisnis & Aturan Saldo

Aplikasi memiliki 2 dompet bawaan: **Uang Saku** (`cash`) dan **Uang Mobile** (`mobile`).

### Matriks Perubahan Saldo

| Menu & Aksi | Jenis Pilihan | Tipe DB | Uang Mobile | Uang Saku | Total Gabungan | Masuk Total Pengeluaran? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Mobile (-)** | Transfer / QRIS / Belanja | `expense` | Berkurang (`amount + admin`) | Tetap | Berkurang | **Ya** |
| **Mobile (-)** | Penarikan *(Tarik Tunai)* | `transfer` | Berkurang (`amount + admin`) | Bertambah (`amount`) | Tetap *(kecuali ada admin)* | **Tidak** *(hanya `admin_fee` jika > 0)* |
| **Saku (-)** | Pengeluaran *(Makan, dll.)* | `expense` | Tetap | Berkurang (`amount + admin`) | Berkurang | **Ya** |
| **Saku (-)** | Top Up / Setor ke Mobile | `transfer` | Bertambah (`amount`) | Berkurang (`amount + admin`) | Tetap *(kecuali ada admin)* | **Tidak** *(hanya `admin_fee` jika > 0)* |
| **Mobile (+)** | Pemasukan | `income` | Bertambah (`amount`) | Tetap | Bertambah | — *(Masuk Pemasukan)* |
| **Saku (+)** | Pemasukan | `income` | Tetap | Bertambah (`amount`) | Bertambah | — *(Masuk Pemasukan)* |

### Aturan Penting

* **Biaya Admin Opsional:** Kolom `admin_fee` bersifat opsional dengan nilai *default* `0`. Jika diisi `> 0`, biaya admin selalu memotong dompet sumber (`wallet_id`) dan otomatis dihitung ke **Total Pengeluaran** (meskipun transaksi utamanya berstatus `transfer`).
* **Riwayat Tetap Lengkap:** Aktivitas `transfer` (Penarikan & Top Up) **tetap tersimpan dan tampil** di riwayat harian, mingguan, dan bulanan, hanya tidak ikut dijumlahkan ke nominal *Total Pengeluaran* agar tidak terjadi perhitungan ganda.
* **Perhitungan Saldo Dinamis:** Saldo tidak disimpan sebagai angka statis yang diubah manual, melainkan dihitung dinamis dari `initial_balance` + mutasi di tabel `transactions` agar 100% sinkron saat transaksi diedit atau dihapus.

---

## 🗄️ 4. Rancangan Database (Supabase PostgreSQL)

Semua tabel wajib mengaktifkan **Row Level Security (RLS)** dengan kebijakan `auth.uid() = user_id` agar data pengguna aman dan terisolasi.

### 1. Tabel `wallets`

* `id` (`UUID`, Primary Key, default `gen_random_uuid()`)
* `user_id` (`UUID`, Foreign Key -> `auth.users.id`, Not Null)
* `name` (`VARCHAR(50)`, Not Null — contoh: `"Uang Saku"`, `"Uang Mobile"`)
* `type` (`VARCHAR(20)`, Not Null — check: `'cash'`, `'mobile'`)
* `initial_balance` (`BIGINT`, Default `0`)
* `created_at` (`TIMESTAMPTZ`, Default `NOW()`)

### 2. Tabel `categories`

* `id` (`UUID`, Primary Key, default `gen_random_uuid()`)
* `user_id` (`UUID`, Foreign Key -> `auth.users.id`, Not Null)
* `name` (`VARCHAR(50)`, Not Null — contoh: `"Makan"`, `"Transfer"`, `"Penarikan"`, `"Top Up"`, `"Gaji"`)
* `type` (`VARCHAR(20)`, Not Null — check: `'income'`, `'expense'`, `'transfer'`)
* `icon` (`VARCHAR(30)`, Nullable)
* `created_at` (`TIMESTAMPTZ`, Default `NOW()`)

### 3. Tabel `transactions`

* `id` (`UUID`, Primary Key, default `gen_random_uuid()`)
* `user_id` (`UUID`, Foreign Key -> `auth.users.id`, Not Null)
* `type` (`VARCHAR(20)`, Not Null — check: `'income'`, `'expense'`, `'transfer'`)
* `wallet_id` (`UUID`, Foreign Key -> `wallets.id`, Not Null — dompet utama/sumber)
* `to_wallet_id` (`UUID`, Foreign Key -> `wallets.id`, Nullable — diisi **hanya** jika `type = 'transfer'`)
* `category_id` (`UUID`, Foreign Key -> `categories.id`, Nullable)
* `amount` (`BIGINT`, Not Null, check `> 0`)
* `admin_fee` (`BIGINT`, Default `0`, check `>= 0`)
* `note` (`TEXT`, Nullable)
* `transaction_date` (`TIMESTAMPTZ`, Default `NOW()`)
* `created_at` (`TIMESTAMPTZ`, Default `NOW()`)

---

## 📱 5. Struktur Halaman & Navigasi (*Bottom Menu*)

Navigasi bawah dirancang menyerupai *taskbar* retro dengan **4 tab utama**:

1. **Beranda (`/`)**
   * Kartu **Total Saldo Gabungan** bergaya jendela bertumpuk + tombol ikon mata untuk *Mode Privasi* (`Rp ••••••`).
   * 2 kartu sejajar untuk **Uang Saku** & **Uang Mobile**.
   * *Segmented Progress Bar* rasio pengeluaran bulan ini.
   * Daftar 5 aktivitas terbaru hari ini.
2. **Saku (`/saku`)**
   * Header saldo **Uang Saku** + ringkasan masuk/keluar bulan ini.
   * Dua tombol aksi besar: **`[ + Tambah ]`** dan **`[ - Kurang ]`**.
   * Daftar riwayat khusus Uang Saku.
3. **Mobile (`/mobile`)**
   * Header saldo **Uang Mobile** + ringkasan masuk/keluar bulan ini.
   * Dua tombol aksi besar: **`[ + Tambah ]`** dan **`[ - Kurang ]`**.
   * Daftar riwayat khusus Uang Mobile.
4. **Riwayat (`/riwayat`)**
   * Filter periode: **`Hari Ini`**, **`Minggu Ini`**, **`Bulan Ini`**.
   * Filter dompet: **`Semua`**, **`Saku`**, **`Mobile`**.
   * Ringkasan periode: Total Pemasukan, Total Pengeluaran, dan Total Pindah Saldo.
   * Daftar seluruh aktivitas lengkap dengan tombol hapus/edit.

### Modal Input Transaksi (Popup Dialog Retro)

Muncul saat menekan `+` atau `-` di halaman Saku/Mobile:

* **Jika `-` di Mobile:** Toggle pilihan **`Transfer / Belanja`** atau **`Penarikan`**.
* **Jika `-` di Saku:** Toggle pilihan **`Pengeluaran`** atau **`Top Up`**.
* Input: Nominal (`Rp`), Kategori, Biaya Admin (`Rp 0 — Opsional`), dan Catatan singkat.
* Setelah klik **Simpan**, tampilkan notifikasi **SweetAlert2** bertema retro (contoh: *"Berhasil! Penarikan Rp200.000 dipindahkan ke Uang Saku"*).

---

## ✅ 6. Checklist Persiapan Pengguna (Sebelum Mulai Coding)

Siapkan hal-hal berikut terlebih dahulu agar proses pengembangan bersama Antigravity berjalan lancar:

1. **Akun GitHub:** Untuk menyimpan kode proyek.
2. **Akun Supabase (Gratis):**
   * Buat proyek baru bernama `catat-tu`.
   * Catat **`Project URL`** dan **`anon public key`** dari menu *Project Settings > API*.
   * Aktifkan metode login *Email/Password* (dan/atau Google) di menu *Authentication*.
3. **Akun Vercel (Gratis):** Hubungkan dengan akun GitHub untuk *hosting* otomatis.
4. **File Environment (`.env`):** Nantinya isi dengan kredensial Supabase:

   ```env
   VITE_SUPABASE_URL=isi_dengan_url_supabase_anda
   VITE_SUPABASE_ANON_KEY=isi_dengan_anon_key_anda
   ```
5. **Aset Ikon PWA:** Siapkan 1 gambar logo aplikasi **Catat tu!** (format PNG ukuran `512x512` dan `192x192`) untuk dipasang di folder `public/` agar ikon tampil rapi saat di-install di layar HP.

---

## 🤖 7. Instruksi Pengerjaan untuk Antigravity

> **Catatan untuk Antigravity:** Baca seluruh spesifikasi di atas dan bangun proyek **Catat tu!** secara bertahap dengan urutan berikut:
>
> 1. Inisialisasi proyek **React + Vite + Tailwind CSS**, lalu instal dependensi: `@supabase/supabase-js`, `lucide-react`, `gsap`, `motion`, `lenis`, `sweetalert2`, dan `vite-plugin-pwa`.
> 2. Buatkan file `supabase/schema.sql` berisi skrip pembuatan tabel `wallets`, `categories`, `transactions`, kebijakan RLS, serta *database trigger* agar setiap pengguna baru otomatis mendapatkan 2 dompet bawaan (`Uang Saku` & `Uang Mobile`) beserta kategori standar.
> 3. Terapkan konfigurasi **Design System Retro Forest OS** di Tailwind dan CSS global (termasuk styling kustom untuk **SweetAlert2** dan *scrollbar*).
> 4. Bangun halaman Autentikasi (Login/Register) bergaya jendela *Login* retro.
> 5. Bangun 4 halaman utama (**Beranda**, **Saku**, **Mobile**, **Riwayat**), *Bottom Navigation Bar*, dan *Modal Input Transaksi* dengan logika saldo & biaya admin opsional yang akurat.
> 6. Integrasikan **GSAP** (counter saldo & progress bar), **Motion** (transisi tab & modal), **Lenis** (smooth scroll), dan **SweetAlert2** (notifikasi aksi).
> 7. Konfigurasi `vite-plugin-pwa` (`manifest.json` dengan `theme_color: "#0F2A24"` dan `background_color: "#0F2A24"`) agar aplikasi siap di-deploy ke **Vercel** dan di-install sebagai PWA di HP.