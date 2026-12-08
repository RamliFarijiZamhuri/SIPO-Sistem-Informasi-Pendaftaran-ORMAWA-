import { Router } from "express";
import {
  dapatkanDaftarOrmawa,
  daftarMahasiswa,
  cekStatusMahasiswa,
  pulihkanKodeRegistrasi,
  buatTiketHelpdesk,
  dapatkanTiketHelpdeskAdmin,
  updateTiketHelpdeskAdmin,
  loginAdmin,
  dapatkanSesiAdmin,
  logoutAdmin,
  dapatkanSemuaPendaftar,
  dapatkanKtmPendaftar,
  updateStatusSeleksi,
  exportDataPendaftarCSV,
  requireAdminAuth,
  auditLogger,
  hapusPendaftar,
  dapatkanAuditLogs,
  dapatkanProfilOrmawaAdmin,
  updateProfilOrmawaAdmin,
  superDapatkanOrmawaDanAdmins,
  superTambahOrmawaDanAdmin,
  superHapusOrmawa,
  updatePasswordSelf,
  resetUserPassword
} from "./controllers.js";

const router = Router();

// ----------------------------------------------------
// Public Endpoints (Calon Anggota Mahasiswa)
// ----------------------------------------------------

// Mengambil seluruh ORMAWA yang aktif untuk pilihan dropdown
router.get("/ormawa", dapatkanDaftarOrmawa);

// Mengirimkan form pendaftaran mahasiswa baru
router.post("/pendaftaran", daftarMahasiswa);

// Melakukan pengecekan status berdasarkan NIM (Butuh id_ormawa via query)
// Catatan: Dilindungi strict rate limiter pada server.ts
router.get("/pendaftaran/status/:nim", cekStatusMahasiswa);

// Pemulihan / lihat ulang Kode Registrasi berdasarkan verifikasi NIM + id_ormawa + Email terdaftar
// Catatan: Dilindungi strict rate limiter pada server.ts
router.post("/pendaftaran/lupa-kode", pulihkanKodeRegistrasi);

// Mengirim laporan kendala / pesan Help Desk mahasiswa ke Admin ORMAWA tujuan
router.post("/helpdesk", buatTiketHelpdesk);

// ----------------------------------------------------
// Admin Auth & Session Endpoints (HttpOnly Cookie + Token Revocation)
// ----------------------------------------------------

// Login Admin untuk menerbitkan HttpOnly Cookie sesi (Dilindungi strict rate limiter & Tercatat Log Audit)
router.post("/admin/login", auditLogger("LOGIN"), loginAdmin);

// Cek sesi admin aktif dari HttpOnly Cookie
router.get("/admin/me", requireAdminAuth, dapatkanSesiAdmin);

// Logout Admin (Cabut token via token_version + Hapus Cookie + Audit Log)
router.post("/admin/logout", requireAdminAuth, auditLogger("LOGOUT"), logoutAdmin);

// Ganti password mandiri (Admin ORMAWA & Super Admin) + cabut sesi perangkat lain
router.post("/admin/change-password", requireAdminAuth, updatePasswordSelf);

// ----------------------------------------------------
// Admin Protected Endpoints (Autentikasi & Seleksi Terisolasi Tenant)
// ----------------------------------------------------

// Memperoleh daftar pendaftar mahasiswa TANPA berkas KTM Base64 agar ringan
router.get("/admin/pendaftar", requireAdminAuth, dapatkanSemuaPendaftar);

// Lazy-load berkas KTM Base64 hanya saat admin membuka modal pratinjau (Anti-IDOR)
router.get("/admin/pendaftar/:id_pendaftaran/ktm", requireAdminAuth, dapatkanKtmPendaftar);

// Mengupdate status seleksi pendaftaran (Tercatat Log Audit)
router.patch("/admin/pendaftar/:id_pendaftaran/status", requireAdminAuth, auditLogger("UPDATE_STATUS"), updateStatusSeleksi);

// Menghapus data pendaftar mahasiswa (Tercatat Log Audit)
router.delete("/admin/pendaftar/:id_pendaftaran", requireAdminAuth, auditLogger("DELETE_PENDAFTAR"), hapusPendaftar);

// Download data pendaftar dalam bentuk sheet CSV (Tercatat Log Audit)
router.get("/admin/pendaftar/export/csv", requireAdminAuth, auditLogger("EXPORT_CSV"), exportDataPendaftarCSV);

// Mengambil seluruh rekaman log audit keamanan organisasi
router.get("/admin/audit-logs", requireAdminAuth, dapatkanAuditLogs);

// Mengambil & memperbarui profil serta pengaturan periode rekrutmen ORMAWA milik admin aktif
router.get("/admin/ormawa/profil", requireAdminAuth, dapatkanProfilOrmawaAdmin);
router.put("/admin/ormawa/profil", requireAdminAuth, auditLogger("UPDATE_ORMAWA_PROFILE"), updateProfilOrmawaAdmin);

// Mengambil & membalas tiket Help Desk / laporan kendala mahasiswa khusus ORMAWA milik admin aktif
router.get("/admin/helpdesk", requireAdminAuth, dapatkanTiketHelpdeskAdmin);
router.patch("/admin/helpdesk/:id_ticket", requireAdminAuth, auditLogger("UPDATE_HELPDESK"), updateTiketHelpdeskAdmin);

// ----------------------------------------------------
// Super Admin Protected Endpoints (Rektorat/Campus level)
// ----------------------------------------------------

// Ambil list semua Ormawa dan adminnya
router.get("/super/ormawa", requireAdminAuth, superDapatkanOrmawaDanAdmins);

// Membuat Ormawa baru beserta Adminnya
router.post("/super/ormawa", requireAdminAuth, superTambahOrmawaDanAdmin);

// Menghapus Ormawa beserta seluruh isinya
router.delete("/super/ormawa/:id_ormawa", requireAdminAuth, superHapusOrmawa);

// Reset password admin ORMAWA oleh Super Admin (otomatis cabut sesi lama admin target)
router.post("/super/reset-password", requireAdminAuth, resetUserPassword);

export default router;
