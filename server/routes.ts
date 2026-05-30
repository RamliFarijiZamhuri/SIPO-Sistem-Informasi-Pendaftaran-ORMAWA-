import { Router } from "express";
import {
  dapatkanDaftarOrmawa,
  daftarMahasiswa,
  cekStatusMahasiswa,
  loginAdmin,
  dapatkanSemuaPendaftar,
  updateStatusSeleksi,
  exportDataPendaftarCSV,
  requireAdminAuth,
  auditLogger,
  hapusPendaftar,
  dapatkanAuditLogs,
  superDapatkanOrmawaDanAdmins,
  superTambahOrmawaDanAdmin,
  superHapusOrmawa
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
router.get("/pendaftaran/status/:nim", cekStatusMahasiswa);

// ----------------------------------------------------
// Admin Protected Endpoints (Autentikasi & Seleksi)
// ----------------------------------------------------

// Login Admin untuk mendapatkan Token JWT-like session (Tercatat Log Audit)
router.post("/admin/login", auditLogger("LOGIN"), loginAdmin);

// Memperoleh daftar pendaftar mahasiswa (Membutuhkan Bearer Token)
router.get("/admin/pendaftar", requireAdminAuth, dapatkanSemuaPendaftar);

// Mengupdate status seleksi pendaftaran (Membutuhkan Bearer Token & Tercatat Log Audit)
router.patch("/admin/pendaftar/:id_pendaftaran/status", requireAdminAuth, auditLogger("UPDATE_STATUS"), updateStatusSeleksi);

// Menghapus data pendaftar mahasiswa (Membutuhkan Bearer Token & Tercatat Log Audit)
router.delete("/admin/pendaftar/:id_pendaftaran", requireAdminAuth, auditLogger("DELETE_PENDAFTAR"), hapusPendaftar);

// Download data pendaftar dalam bentuk sheet CSV (Membutuhkan Bearer Token & Tercatat Log Audit)
router.get("/admin/pendaftar/export/csv", requireAdminAuth, auditLogger("EXPORT_CSV"), exportDataPendaftarCSV);

// Mengambil seluruh rekaman log audit keamanan organisasi (Membutuhkan Bearer Token)
router.get("/admin/audit-logs", requireAdminAuth, dapatkanAuditLogs);

// ----------------------------------------------------
// Super Admin Protected Endpoints (Rektorat/Campus level)
// ----------------------------------------------------

// Ambil list semua Ormawa dan adminnya (Membutuhkan Bearer Token)
router.get("/super/ormawa", requireAdminAuth, superDapatkanOrmawaDanAdmins);

// Membuat Ormawa baru beserta Adminnya (Membutuhkan Bearer Token & Tercatat Log Audit)
router.post("/super/ormawa", requireAdminAuth, superTambahOrmawaDanAdmin);

// Menghapus Ormawa beserta seluruh isinya (Membutuhkan Bearer Token & Tercatat Log Audit)
router.delete("/super/ormawa/:id_ormawa", requireAdminAuth, superHapusOrmawa);

export default router;
