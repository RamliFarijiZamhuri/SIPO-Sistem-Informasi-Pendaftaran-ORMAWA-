# 🎓 SIPO: Sistem Informasi Pendaftaran Online ORMAWA (Multi-Tenant)

SIPO (**Sistem Informasi Pendaftaran Online ORMAWA**) adalah aplikasi web full-stack modern yang dirancang untuk mendigitalisasi dan mendesentralisasi proses pendaftaran serta seleksi anggota baru Organisasi Kemahasiswaan (ORMAWA) di tingkat perguruan tinggi.

Aplikasi ini mengusung arsitektur **Multi-Tenant (Isolated Tenant Data)** di mana data pendaftar dari satu ORMAWA terisolasi secara aman dari ORMAWA lainnya, serta dilengkapi dengan pengawasan terpusat oleh **Super Admin (Rektorat/Kampus)**.

---

## 🚀 Fitur Utama

SIPO dibagi menjadi beberapa modul fungsional utama berdasarkan peran pengguna:

### 1. Panel Calon Mahasiswa (Pendaftar)
*   **Formulir Pendaftaran Interaktif**: Calon anggota dapat mengisi informasi akademis lengkap (NIM, Nama, Jurusan, Email, Alasan Bergabung) serta memilih ORMAWA yang dituju.
*   **Aman & Terisolasi**: Berkas yang dikirim akan otomatis masuk ke database sub-tenant ORMAWA bersangkutan tanpa bisa diakses oleh admin ORMAWA lain.
*   **Drag-and-Drop KTM Berkas**: Input Kartu Tanda Mahasiswa (KTM) yang tangguh mendukung metode *drag-and-drop* atau eksplorer berkas berformat gambar (JPG/PNG) atau PDF, dengan batas maksimal ukuran file 2MB demi efisiensi dan keandalan data.
*   **Pengecekan Status Seleksi Real-time**: Mahasiswa dapat memasukkan NIM 10 digit dan memilih ORMAWA untuk mengetahui status kelulusan seleksi administrasi mereka secara instan (**Pending / Lolos / Ditolak**).

### 2. Panel Admin Pengurus ORMAWA (Tenants)
*   **Autentikasi Terisolasi**: Setiap ORMAWA memegang kendali atas kredensial masuk pengurusnya sendiri.
*   **Dashboard Manajemen Pendaftar**: Meninjau data siswa pendaftar beserta berkas KTM (dilengkapi berkas pratinjau PDF interaktif dan Gambar secara langsung tanpa meninggalkan aplikasi).
*   **Aksi Cepat via AJAX**: Memperbarui status kelulusan peserta (Lolos / Ditolak) dan menghapus entri pendaftar secara langsung (*instant update*).
*   **Ekspor Data ke CSV**: Memungkinkan penilai mengunduh berkas rekap data pendaftar khusus organisasi mereka ke dalam format `.csv` dengan sekali klik.
*   **Log Audit Keamanan (Security Traceability)**: Mencatat setiap aktivitas krusial pengurus (seperti waktu masuk log, penghapusan data, dan mutasi status pendaftar) untuk akuntabilitas tinggi dan kepatuhan penuh dalam database internal.

### 3. Panel Super Admin (Rektorat / Pengelola Kampus)
*   **Otoritas Tertinggi**: Masuk dengan akun eksekutif kampus untuk mengawasi seluruh aktivitas tenant tingkat makro.
*   **Manajemen Lembaga Kemahasiswaan & Tenant Control**:
    *   **Menambah ORMAWA Baru**: Mendaftarkan nama organisasi baru sekaligus membuatkan akun Administrator pertama yang langsung siap digunakan.
    *   **Likuidasi Organisasi (Hapus)**: Menghapus ORMAWA yang nonaktif secara permanen dari database beserta seluruh data admin, data pendaftar, dan log audit di dalamnya (*Cascaded DB constraints*).
    *   **Reset Password UKM / BEM (Hierarki Otoritas)**: Super Admin (Otoritas Kampus) dapat langsung menimpa (*overwrite*) kata sandi akun pelaksana UKM yang kehilangan akses dengan sandi baru menggunakan dialog instan SweetAlert2 tanpa harus mengetahui kredensial sebelumnya.
*   **Ganti Password Mandiri**: Menu "Pengaturan Akun" eksekutif untuk memperbarui sandi mandiri Super Admin dengan validasi presisi bcrypt serta dilengkapi dengan fitur toggling *Eye / EyeOff* untuk melihat masukan sandi secara aman dan responsif.
*   **Pengawasan Terpusat**: Memantau seluruh ormawa yang terdaftar secara dinamis dalam satu layar.

---

## 🛠️ Stack Teknologi

Aplikasi ini dibangun menggunakan arsitektur robust dan ringan dengan performa tinggi:

### Frontend
-   **React 19** (Functional Components & Hooks)
-   **Vite** (Sistem Build Cepat)
-   **Tailwind CSS (v4)** (Desain UI Responsif dan Modern)
-   **Lucide React** (Set Ikon Kategori UI Terpadu)
-   **Framer Motion / Motion** (Animasi Transisi Halus)

### Backend (Server-side)
-   **Express.js** (Perutean API yang efisien)
-   **SQLite3** (Mesin database relasional tertanam yang andal, tahan banting, dan tanpa setup rumit)
-   **TSX & Esbuild** (Transpilasi TypeScript tangguh untuk tahap *development* dan *production pooling*)

---

## 📂 Struktur Direktori

```bash
├── server/
│   ├── database.ts      # Konfigurasi skema SQLite, inisialisasi tabel, and seed data awal
│   ├── controllers.ts   # Logika pemrosesan bisnis API (Pendaftaran, Admin, Audit Logs, Super Admin)
│   └── routes.ts        # Definisi semua endpoint perutean API yang diamankan middleware
├── src/
│   ├── components/
│   │   ├── Navbar.tsx               # Menu navigasi responsif multi-role
│   │   ├── PendaftaranForm.tsx      # Formulir pendaftaran online + drag drop berkas
│   │   ├── CekStatus.tsx            # Antarmuka pengecekan status seleksi real-time
│   │   ├── AdminLogin.tsx           # Halaman login multi-tenant & super admin
│   │   ├── AdminDashboard.tsx       # Panel kustom admin ormawa beserta log audit & ekspor CSV
│   │   └── SuperAdminDashboard.tsx  # Panel master rilis/manajemen ormawa baru rektorat
│   ├── App.tsx          # Komponen gerbang utama aplikasi
│   ├── main.tsx         # Render root React ke index.html
│   ├── types.ts         # Deklarasi Type struktur data TypeScript
│   └── index.css        # Impor global Tailwind CSS
├── server.ts            # Entrypoint utama server full-stack Express + Vite Middleware
├── package.json         # Pengelola library aplikasi & scripts build
└── tsconfig.json        # Pengaturan Type safety compiler TypeScript
```

---

## 🔐 Kredensial Pengujian (Demo Login)

Untuk masuk ke halaman Admin atau Super Admin, navigasikan ke tab **Masuk Pengurus/Admin** di pojok kanan atas, lalu gunakan akun-akun berikut:

### 1. Akun Super Admin (Manajer Kampus / Rektorat)
*   **Username**: `superadmin`
*   **Password**: `superadmin123`
*   *(Gunakan akun ini untuk menambah organisasi baru seperti "UKM Seni", "Sains Club", atau mengganti admin baru)*

### 2. Akun Administrator ORMAWA Aktif (Default Tenant)
*   **BEM Universitas**:
    *   Username: `admin_bem` | Password: `bem123`
*   **HMTI (Himpunan Mahasiswa Teknik Informatika)**:
    *   Username: `admin_hmti` | Password: `hmti123`
*   **MAPALA (Mahasiswa Pecinta Alam)**:
    *   Username: `admin_mapala` | Password: `mapala123`

---

## 💻 Cara Menjalankan secara Lokal

Ikuti langkah-langkah di bawah ini untuk memulai pengembangan SIPO di mesin lokal Anda:

### 1. Prasyarat (Prerequisites)
Pastikan Anda telah memasang **Node.js** (rekomendasi Versi 18 ke atas) dan **npm** di komputer Anda.

### 2. Kloning dan Masuk ke Direktori Proyek
```bash
cd react-example
```

### 3. Pasang Dependensi
Instal modul-modul yang dibutuhkan menggunakan perintah npm:
```bash
npm install
```

### 4. Jalankan Aplikasi (Mode Development)
Jalankan server pengembangan lokal terintegrasi Express + Vite:
```bash
npm run dev
```
Setelah aktif, buka browser Anda dan arahkan ke alamat default:
👉 **`http://localhost:3000`**

### 5. Kompilasi & Menjalankan Mode Produksi (Production Build)
Untuk memaketkan aplikasi ke performa produksi yang super efisien:
```bash
# Build frontend statik dan kompilasi server menggunakan esbuild
npm run build

# Menjalankan aplikasi yang sudah diproduksi
npm run start
```

---

## 🛡️ Jaminan Keamanan Sistem & Durabilitas
1.  **Enkripsi Berkas Berbasis Base64**: Berkas KTM dikonversi menjadi representasi teks base64 sebelum digabungkan ke database. Menjamin keutuhan data saat dideploy pada lingkungan serverless seperti Cloud Run yang bersifat stateless.
2.  **Proteksi JSON Web Token (JWT)**: Semua endpoint database admin dilindungi oleh otentikasi Bearer Token untuk mencegah kebocoran informasi pendaftar.
3.  **Traceability**: Setiap pengubahan status kelulusan peserta seleksi dan manipulasi database terintegrasi otomatis dengan log audit secara permanen.
