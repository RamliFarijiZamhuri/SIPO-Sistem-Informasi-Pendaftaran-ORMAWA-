import os from "os";
import path from "path";

// Isolasi penuh database dan konfigurasi superadmin agar test tidak menyentuh ormawa.sqlite produksi
const runId = `${process.pid}_${Date.now()}`;
process.env.NODE_ENV = "test";
process.env.DB_PATH = path.join(os.tmpdir(), `sipo_test_${runId}.sqlite`);
process.env.SUPERADMIN_CONFIG_PATH = path.join(os.tmpdir(), `sipo_superadmin_${runId}.json`);
process.env.JWT_SECRET = "test_jwt_secret_key_for_vitest";
process.env.CORS_ORIGINS = "http://localhost:3000";
// Pastikan SMTP kosong agar test berjalan pada mode graceful fallback simulasi tanpa akses jaringan keluar
delete process.env.SMTP_HOST;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;
