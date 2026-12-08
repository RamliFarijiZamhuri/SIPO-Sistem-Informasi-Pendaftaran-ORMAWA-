# 🎓 SIPO: Sistem Informasi Pendaftaran Online ORMAWA (v1.1 Multi-Tenant)

**SIPO (Sistem Informasi Pendaftaran Online ORMAWA)** adalah aplikasi web *full-stack* berbasis TypeScript untuk mendigitalisasi dan mendesentralisasi proses pendaftaran serta seleksi anggota baru Organisasi Kemahasiswaan (ORMAWA) di perguruan tinggi.

Aplikasi ini menerapkan arsitektur **Multi-Tenant (Isolated Tenant Data)** di mana setiap ORMAWA memiliki ruang kelola terisolasi (anti-IDOR), dilengkapi **Katalog & Periode Rekrutmen**, **Kode Registrasi Unik** untuk privasi pengecekan status, **Notifikasi Email SMTP (Nodemailer)** dengan *fallback* simulasi, **Log Audit Keamanan**, serta pengawasan terpusat oleh **Super Admin (Rektorat/Kampus)**.

---

## 🚀 Fitur Utama

### 1. Panel Publik & Calon Mahasiswa
* **Katalog & Profil ORMAWA**: Menampilkan seluruh ORMAWA aktif lengkap dengan deskripsi, visi & misi, syarat pendaftaran, jadwal buka/tutup, *progress bar* sisa kuota, dan tombol cepat menuju formulir pendaftaran.
* **Formulir Pendaftaran Tervalidasi**: Input NIM 10 digit angka, biodata, pilihan ORMAWA (otomatis tervalidasi terhadap status `is_open`, rentang tanggal `tgl_buka <= now <= tgl_tutup`, dan kuota), serta unggah KTM *drag-and-drop* (JPG/PNG/PDF, maks. 2MB).
* **Kode Registrasi Unik (`SIPO-XXXXXX`)**: Setiap pendaftaran berhasil menghasilkan kode registrasi unik yang ditampilkan pada dialog SweetAlert2 serta dikirim via email notifikasi.
* **Cek Status Privat**: Mewajibkan kombinasi **NIM + ORMAWA + Kode Registrasi** agar pihak lain yang hanya mengetahui NIM tidak dapat mengintip status kelulusan (*Pending* / *Lolos* / *Ditolak*).

### 2. Panel Admin Pengurus ORMAWA (Tenant Terisolasi)
* **Autentikasi Berbasis HttpOnly Cookie**: Sesi admin dikunci ketat ke `id_ormawa` miliknya sendiri dan tidak disimpan di `localStorage`.
* **Dashboard Manajemen Pendaftar & Lazy-Load KTM**: Daftar pendaftar dimuat ringan tanpa menyertakan *payload* Base64 KTM; berkas KTM (pratinjau gambar/PDF interaktif) baru diambil dari server saat tombol **Tinjau KTM** ditekan.
* **Aksi Seleksi Instan & Notifikasi Email**: Mengubah status seleksi via AJAX (`PATCH`) otomatis mengirim notifikasi email (SMTP nyata atau simulasi lokal) dan mencatat aktivitas di log audit.
* **Pengaturan Profil & Periode Rekrutmen**: Admin ORMAWA dapat memperbarui deskripsi, visi & misi, syarat pendaftaran, tanggal buka/tutup, kuota maksimal, serta status buka/tutup manual organisasinya sendiri.
* **Ekspor CSV Ramah Excel**: Mengunduh rekap pendaftar khusus ORMAWA miliknya dalam format `.csv` dengan *UTF-8 BOM*, pemisah titik koma (`;`), dan *line ending* CRLF.
* **Log Audit Keamanan**: Mencatat login, logout, mutasi status, penghapusan pendaftar, ekspor CSV, dan pembaruan profil organisasi.

### 3. Panel Super Admin (Otoritas Kampus / Rektorat)
* **Manajemen Tenant ORMAWA**: Menambah ORMAWA baru sekaligus akun admin pertamanya dalam transaksi SQL atomis (`BEGIN TRANSACTION` ... `COMMIT`), serta menghapus ORMAWA beserta seluruh data terkaitnya (*cascading delete*).
* **Reset Password Admin ORMAWA**: Mereset sandi akun pengurus UKM/BEM secara aman sekaligus mencabut sesi aktif admin tersebut secara instan melalui kenaikan `token_version`.
* **Ganti Password Mandiri**: Memperbarui sandi Super Admin dengan verifikasi `bcryptjs` dan pencabutan sesi perangkat lain.

---

## 🛠️ Stack Teknologi & Struktur Direktori

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide React, Motion, SweetAlert2 |
| **Backend** | Express.js, TypeScript (`tsx` / `esbuild`), `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `bcryptjs`, `nodemailer` |
| **Database** | SQLite3 (`PRAGMA journal_mode = WAL`, `busy_timeout = 5000`, `foreign_keys = ON`) |
| **Testing** | Vitest + Supertest (database uji terisolasi di direktori temporer) |

```text
├── server/
│   ├── database.ts           # Skema SQLite, PRAGMA WAL/FK, migrasi idempoten, bcrypt & seeding
│   ├── controllers.ts        # Logika bisnis, auth HttpOnly cookie, token_version, anti-IDOR, audit log
│   ├── routes.ts             # Definisi endpoint REST API publik, admin, dan superadmin
│   └── emailService.ts       # Singleton Nodemailer SMTP + graceful fallback ke mode simulasi
├── src/
│   ├── components/
│   │   ├── Navbar.tsx              # Navigasi multi-tab (Katalog, Daftar, Cek Status, Admin)
│   │   ├── OrmawaCatalog.tsx       # Katalog & profil lengkap ORMAWA + jadwal & sisa kuota
│   │   ├── PendaftaranForm.tsx     # Formulir pendaftaran, validasi kuota/jadwal & Kode Registrasi
│   │   ├── CekStatus.tsx           # Cek status privat (NIM + ORMAWA + Kode Registrasi)
│   │   ├── AdminLogin.tsx          # Halaman login admin & super admin (HttpOnly cookie)
│   │   ├── AdminDashboard.tsx      # Dashboard tenant, lazy-load KTM, profil rekrutmen & audit log
│   │   └── SuperAdminDashboard.tsx # Panel rektorat untuk manajemen ORMAWA & reset sandi
│   ├── App.tsx               # Gerbang utama + pemulihan sesi via /api/admin/me
│   ├── types.ts              # Definisi kontrak tipe TypeScript
│   └── index.css             # Konfigurasi Tailwind CSS v4
├── tests/
│   ├── setup.ts              # Konfigurasi DB & env terisolasi untuk pengujian otomatis
│   └── api.test.ts           # Suite pengujian validasi, anti-IDOR, auth, revocation & rate limit
├── server.ts                 # Entrypoint Express + middleware hardening + Vite middleware
├── vitest.config.ts          # Konfigurasi test runner Vitest
├── .env.example              # Template variabel lingkungan
└── package.json              # Dependensi & skrip dev/build/lint/test
```

---

## 📡 Kontrak API

### 1. Endpoint Publik (Mahasiswa)
| Method | Endpoint | Deskripsi | Kode Respon |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Pengecekan kesehatan server | `200` |
| `GET` | `/api/ormawa` | Daftar seluruh ORMAWA + profil, jadwal rekrutmen, jumlah pendaftar & sisa kuota | `200`, `500` |
| `POST` | `/api/pendaftaran` | Kirim pendaftaran baru (validasi NIM, periode, kuota, duplikasi) + generate Kode Registrasi & email | `201`, `400`, `409`, `413`, `429` |
| `GET` | `/api/pendaftaran/status/:nim` | Cek status seleksi. Query wajib: `?id_ormawa=<id>&kode_registrasi=<SIPO-XXXXXX>` *(strict rate limit)* | `200`, `400`, `404`, `429` |

### 2. Endpoint Autentikasi & Admin ORMAWA (Wajib Cookie `sipo_admin_token`)
| Method | Endpoint | Deskripsi | Kode Respon |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Login Admin ORMAWA / Super Admin, menerbitkan cookie `HttpOnly` *(strict rate limit)* | `200`, `400`, `401`, `429` |
| `GET` | `/api/admin/me` | Mengambil profil sesi admin aktif dari cookie terverifikasi | `200`, `401` |
| `POST` | `/api/admin/logout` | Mencabut token (`token_version + 1`) dan menghapus cookie sesi | `200`, `401` |
| `POST` | `/api/admin/change-password` | Ganti password mandiri (`bcrypt`) + cabut sesi perangkat lain | `200`, `400`, `401` |
| `GET` | `/api/admin/pendaftar` | Daftar pendaftar khusus ORMAWA milik admin (**tanpa** kolom Base64 KTM) | `200`, `401` |
| `GET` | `/api/admin/pendaftar/:id_pendaftaran/ktm` | *Lazy-load* berkas KTM Base64 khusus milik ORMAWA admin *(anti-IDOR)* | `200`, `400`, `401`, `404` |
| `PATCH` | `/api/admin/pendaftar/:id_pendaftaran/status` | Ubah status (`Pending`/`Lolos`/`Ditolak`) + kirim notifikasi email + audit log | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/admin/pendaftar/:id_pendaftaran` | Hapus pendaftar khusus milik ORMAWA admin + audit log | `200`, `400`, `401`, `404` |
| `GET` | `/api/admin/pendaftar/export/csv` | Unduh CSV pendaftar terfilter khusus ORMAWA admin | `200`, `401` |
| `GET` | `/api/admin/audit-logs` | Riwayat log audit khusus ORMAWA admin | `200`, `401` |
| `GET` | `/api/admin/ormawa/profil` | Ambil profil, jadwal rekrutmen & kuota ORMAWA milik admin | `200`, `401`, `403`, `404` |
| `PUT` | `/api/admin/ormawa/profil` | Perbarui profil, visi/misi, syarat, tanggal buka/tutup, kuota & `is_open` | `200`, `400`, `401`, `403`, `404` |

### 3. Endpoint Super Admin (Khusus `username === "superadmin"`)
| Method | Endpoint | Deskripsi | Kode Respon |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/super/ormawa` | Daftar seluruh ORMAWA beserta akun admin terkait | `200`, `401`, `403` |
| `POST` | `/api/super/ormawa` | Tambah ORMAWA baru + akun admin pertamanya dalam transaksi SQL | `201`, `400`, `401`, `403` |
| `DELETE` | `/api/super/ormawa/:id_ormawa` | Hapus ORMAWA beserta seluruh admin & pendaftarnya (*cascade*) | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/super/reset-password` | Reset sandi admin ORMAWA (`bcrypt`) + cabut sesi aktif admin target | `200`, `400`, `401`, `403`, `404` |

### Ringkasan Kode Status Error
* **`400 Bad Request`**: Input tidak valid (NIM bukan 10 digit, format/ukuran KTM salah, periode tutup, kuota penuh, Kode Registrasi kosong, atau JSON rusak).
* **`401 Unauthorized`**: Cookie sesi tidak ada, tanda tangan token tidak valid, token kedaluwarsa, atau sesi telah dicabut (`token_version` tidak cocok).
* **`403 Forbidden`**: Akses ditolak karena peran tidak mencukupi (mis. admin tenant mengakses endpoint Super Admin) atau origin ditolak kebijakan CORS.
* **`404 Not Found`**: Data tidak ditemukan atau berada di bawah ORMAWA lain (proteksi anti-IDOR).
* **`409 Conflict`**: Duplikasi pendaftaran (NIM yang sama sudah mendaftar di ORMAWA yang sama).
* **`413 Payload Too Large`**: Ukuran request body melebihi batas server (10MB).
* **`429 Too Many Requests`**: Melebihi batas *rate limiter* (10 percobaan/15 menit untuk login & cek status, atau 200 req/15 menit untuk API umum).

---

## 🛡️ Arsitektur Keamanan

1. **HttpOnly Cookie Authentication**: Token sesi (`sipo_admin_token`, HMAC-SHA256, masa berlaku 24 jam) disimpan pada cookie dengan atribut `HttpOnly`, `SameSite=Lax`, dan `Secure` (aktif saat `NODE_ENV=production`). Frontend tidak menyimpan token di `localStorage` dan mengirim `credentials: "include"` pada seluruh permintaan.
2. **Token Revocation (`token_version`)**: Setiap akun admin memiliki kolom `token_version` di `admin_ormawa` (dan di konfigurasi `superadmin`). Nilai `token_version` ikut ditandatangani dalam token dan diverifikasi ulang oleh middleware `requireAdminAuth` pada setiap permintaan. Saat admin *logout*, mengganti sandi, atau sandinya di-*reset* oleh Super Admin, `token_version` dinaikkan sehingga seluruh token lama langsung ditolak dengan `401`.
3. **Standardisasi Hashing Password (`bcryptjs`)**: Seluruh akun baru, hasil *seeding*, dan hasil *reset* sandi menggunakan `bcryptjs` (salt acak unik per password dengan *cost factor* 10). Akun lama yang masih memakai format PBKDF2 *legacy* tetap dapat login dan akan **dimigrasikan otomatis** ke `bcrypt` begitu verifikasi berhasil.
4. **Express Security Hardening**:
   * Urutan middleware terjaga ketat: `helmet` -> `cors` -> `express-rate-limit` -> `body-parser` & `cookie-parser` -> `auth` & `routes` -> *global error handler*.
   * `app.disable("x-powered-by")` menyembunyikan identitas framework server.
   * **Helmet CSP** mengizinkan `data:` dan `blob:` pada `img-src`, `object-src`, dan `frame-src` agar pratinjau KTM gambar & PDF tetap berjalan aman.
   * **CORS Eksplisit** hanya mengizinkan daftar origin dari `CORS_ORIGINS` (menolak `*` karena `credentials: true`).
   * **Global Error Handler** tidak membocorkan `stack trace` maupun pesan galat internal saat `NODE_ENV=production`.
5. **Isolasi Multi-Tenant (Anti-IDOR) & SQL Injection**: Seluruh kueri SQL memakai *Prepared Statements* (`?`), dan setiap operasi baca/ubah/hapus/KTM admin mengunci klausa `WHERE ... AND id_ormawa = ?` berdasarkan klaim `id_ormawa` dari token terverifikasi di server.

---

## ⚠️ Catatan Teknis Penyimpanan SQLite & Berkas Base64

Agar arsitektur proyek dipahami secara transparan dan realistis untuk kebutuhan produksi:

1. **SQLite Bukan Penyimpanan Stateless Otomatis**:
   * Berkas basis data `ormawa.sqlite` (beserta file pendamping `-wal` dan `-shm`) disimpan di sistem berkas lokal server.
   * Jika aplikasi dijalankan pada **container (Docker/Kubernetes)** atau **VPS**, Anda **wajib memasang *persistent volume* / *persistent disk*** yang mengarah ke lokasi `DB_PATH` (dan `SUPERADMIN_CONFIG_PATH`).
   * Pada lingkungan *serverless / stateless* murni yang sistem berkas lokalnya bersifat sementara (*ephemeral*, seperti Cloud Run tanpa *mounted persistent storage* / replikasi Litestream), data SQLite akan hilang ketika instance di-restart atau di-scale ulang. Untuk *deployment stateless* berskala besar, migrasikan lapisan data ke database terkelola (misalnya PostgreSQL/MySQL).
2. **Trade-off Penyimpanan KTM Berformat Base64 (+33% Overhead) & Mitigasinya**:
   * Pengkodean biner gambar/PDF ke Base64 menambah ukuran data sekitar **+33%** dibanding ukuran berkas aslinya dan ikut memperbesar ukuran file database SQLite.
   * Pada proyek ini, *trade-off* tersebut dimitigasi dengan tiga langkah teknis:
     1. Pembatasan ketat ukuran unggahan KTM maksimal **2MB** di sisi klien maupun server.
     2. **Lazy-Loading KTM**: Endpoint `GET /api/admin/pendaftar` tidak ikut menarik kolom `berkas_ktm`; berkas hanya diunduh per pendaftar melalui `GET /api/admin/pendaftar/:id_pendaftaran/ktm` saat admin membuka modal pratinjau.
     3. **SQLite WAL Mode (`PRAGMA journal_mode = WAL`) & `PRAGMA busy_timeout = 5000`**: Memungkinkan pembacaan dan penulisan berjalan bersamaan dengan risiko `SQLITE_BUSY` yang jauh lebih rendah.
   * Untuk penggunaan kampus bervolume ribuan pendaftar, disarankan memindahkan penyimpanan berkas KTM ke **Object Storage** (seperti S3, Cloudflare R2, atau GCS) dan hanya menyimpan URL/object key pada basis data.

---

## 🔐 Kredensial Default (Seeding Awal)

* **Super Admin (Rektorat/Kampus)**: `superadmin` / `superadmin123`
* **Admin BEM Universitas**: `admin_bem` / `bem123`
* **Admin HIMTIF**: `admin_himtif` / `himtif123`
* **Admin MAPALA**: `admin_mapala` / `mapala123`

> Segera ubah kata sandi default dan `JWT_SECRET` sebelum digunakan di lingkungan produksi.

---

## 💻 Instalasi, Konfigurasi & Menjalankan Test

### 1. Prasyarat
Pastikan **Node.js versi 18+** dan **npm** telah terpasang.

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Lingkungan (`.env`)
Salin template `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Sesuaikan minimal `JWT_SECRET` dan `CORS_ORIGINS`. Untuk mengaktifkan pengiriman email SMTP nyata, isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, dan `SMTP_FROM`. Jika variabel `SMTP_*` dibiarkan kosong, sistem otomatis berjalan dalam mode simulasi lokal (*graceful fallback*).

### 4. Menjalankan Aplikasi
```bash
# Mode Development (Express + Vite HMR pada http://localhost:3000)
npm run dev

# Type-checking TypeScript
npm run lint

# Build & Jalankan Mode Produksi
npm run build
npm run start
```

### 5. Menjalankan Pengujian Otomatis (Automated Testing)
Suite pengujian otomatis berbasis **Vitest + Supertest** berjalan pada database SQLite temporer yang terisolasi penuh (tidak memengaruhi `ormawa.sqlite` utama):
```bash
npm test
```
Pengujian mencakup validasi pendaftaran (NIM, duplikasi, periode tutup, kuota penuh), privasi cek status (Kode Registrasi), isolasi multi-tenant anti-IDOR (KTM, ubah status, hapus pendaftar), autentikasi cookie `HttpOnly`, pencabutan token (`token_version`), serta *strict rate limiting* (`429`).
