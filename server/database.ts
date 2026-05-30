import sqlite3 from "sqlite3";
import path from "path";
import crypto from "crypto";

// Mengaktifkan mode verbose untuk debugging database
const sqlite = sqlite3.verbose();

// Path ke file database SQLite
const DB_PATH = path.resolve(process.cwd(), "ormawa.sqlite");

export const db = new sqlite.Database(DB_PATH, (err) => {
  if (err) {
    console.error("Gagal membuka database SQLite:", err.message);
  } else {
    console.log("Koneksi database SQLite berhasil tersambung di:", DB_PATH);
  }
});

// Fungsi untuk melakukan hashing kata sandi secara aman dengan standard PBKDF2 (Native Node.js Crypto)
export function hashPassword(password: string): string {
  const salt = "ormawa_salt_secret_2026";
  const iterations = 10000;
  const keylen = 64;
  const digest = "sha256";
  return crypto.pbkdf2Sync(password, salt, iterations, keylen, digest).toString("hex");
}

// Inisialisasi Tabel Relasional dan Seeding Data Default Multi-Tenant
export function initializeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Aktifkan dukungan Foreign Key di SQLite
      db.run("PRAGMA foreign_keys = ON;", (err) => {
        if (err) console.error("Gagal mengaktifkan PRAGMA foreign_keys:", err.message);
      });

      // Hapus tabel lama versi 1.0 (jika ada) untuk menghindari tumpang tindih kolom
      db.run("DROP TABLE IF EXISTS admin");
      db.run("DROP TABLE IF EXISTS pendaftar");

      // 1. Membuat Tabel Master_Ormawa
      db.run(`
        CREATE TABLE IF NOT EXISTS master_ormawa (
          id_ormawa INTEGER PRIMARY KEY AUTOINCREMENT,
          nama_ormawa VARCHAR(100) NOT NULL UNIQUE,
          deskripsi TEXT
        )
      `, (err) => {
        if (err) {
          console.error("Gagal membuat tabel master_ormawa:", err.message);
          return reject(err);
        }
      });

      // 2. Membuat Tabel Admin_Ormawa
      db.run(`
        CREATE TABLE IF NOT EXISTS admin_ormawa (
          id_admin INTEGER PRIMARY KEY AUTOINCREMENT,
          username VARCHAR(100) NOT NULL UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          id_ormawa INTEGER NOT NULL,
          FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error("Gagal membuat tabel admin_ormawa:", err.message);
          return reject(err);
        }
      });

      // 3. Membuat Tabel Pendaftaran
      db.run(`
        CREATE TABLE IF NOT EXISTS pendaftaran (
          id_pendaftaran INTEGER PRIMARY KEY AUTOINCREMENT,
          nim VARCHAR(10) NOT NULL,
          nama VARCHAR(150) NOT NULL,
          jurusan VARCHAR(100) NOT NULL,
          email VARCHAR(100) NOT NULL,
          alasan TEXT NOT NULL,
          berkas_ktm TEXT NOT NULL,
          status_seleksi VARCHAR(20) DEFAULT 'Pending' CHECK (status_seleksi IN ('Pending', 'Lolos', 'Ditolak')),
          id_ormawa INTEGER NOT NULL,
          created_at TEXT DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE,
          CONSTRAINT check_nim CHECK (
            length(nim) <= 10 AND 
            nim GLOB '[0-9]*' AND 
            length(nim) >= 1
          ),
          UNIQUE(nim, id_ormawa)
        )
      `, (err) => {
        if (err) {
          console.error("Gagal membuat tabel pendaftaran:", err.message);
          return reject(err);
        }
      });

      // 4. Membuat Tabel Audit Log Keamanan dengan relasi ORMAWA
      db.run(`
        CREATE TABLE IF NOT EXISTS audit_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username VARCHAR(100) NOT NULL,
          action VARCHAR(100) NOT NULL,
          target VARCHAR(150),
          details TEXT,
          id_ormawa INTEGER,
          timestamp TEXT DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE SET NULL
        )
      `, (err) => {
        if (err) {
          console.error("Gagal membuat tabel audit_log:", err.message);
          return reject(err);
        }
      });

      // Seeding Master Ormawa secara otomatis jika kosong
      db.get("SELECT COUNT(*) as count FROM master_ormawa", [], (err, row: any) => {
        if (err) {
          console.error("Gagal mengecek tabel master_ormawa:", err.message);
          return reject(err);
        }

        if (row && row.count === 0) {
          const listOrmawa = [
            { nama: "BEM Universitas", deskripsi: "Badan Eksekutif Mahasiswa tingkat Universitas sebagai lembaga eksekutif tertinggi." },
            { nama: "HMTI (Himpunan Teknik Informatika)", deskripsi: "Wadah pengembangan minat bakat akademis maupun organisatoris mahasiswa program studi Teknik Informatika." },
            { nama: "MAPALA (Mahasiswa Pencinta Alam)", deskripsi: "Organisasi pecinta alam, kegiatan alam liar, pelestarian lingkungan, dan aksi sosial." }
          ];

          const stmtOrmawa = db.prepare("INSERT INTO master_ormawa (nama_ormawa, deskripsi) VALUES (?, ?)");
          listOrmawa.forEach((item) => {
            stmtOrmawa.run([item.nama, item.deskripsi]);
          });
          stmtOrmawa.finalize();

          console.log("Seeding Master Ormawa berhasil dilakukan.");

          // Sesaat setelah ormawa terbuat, lakukan seeding Admin_Ormawa yang terasosiasi secara aman
          const listAdmins = [
            { username: "admin_bem", pass: "bem123", ormawaId: 1 },
            { username: "admin_hmti", pass: "hmti123", ormawaId: 2 },
            { username: "admin_mapala", pass: "mapala123", ormawaId: 3 }
          ];

          const stmtAdmins = db.prepare("INSERT INTO admin_ormawa (username, password_hash, id_ormawa) VALUES (?, ?, ?)");
          listAdmins.forEach((adm) => {
            stmtAdmins.run([adm.username, hashPassword(adm.pass), adm.ormawaId]);
          });
          stmtAdmins.finalize();

          console.log("------------------------------------------------------------------");
          console.log("SEEDING ADMIN UNTUK MULTI-ORMAWA BERHASIL!");
          console.log("1. BEM Admin: username 'admin_bem', password: 'bem123'");
          console.log("2. HMTI Admin: username 'admin_hmti', password: 'hmti123'");
          console.log("3. MAPALA Admin: username 'admin_mapala', password: 'mapala123'");
          console.log("------------------------------------------------------------------");
        }

        resolve();
      });
    });
  });
}

// Fungsi helper untuk menyimpan entri audit log baru secara aman dengan prepared statement
export function createAuditLog(
  username: string,
  action: string,
  target?: string,
  details?: string,
  id_ormawa?: number
): Promise<void> {
  return new Promise((resolve) => {
    const query = `
      INSERT INTO audit_log (username, action, target, details, id_ormawa)
      VALUES (?, ?, ?, ?, ?)
    `;
    const stmt = db.prepare(query);
    stmt.run([username, action, target || null, details || null, id_ormawa || null], (err) => {
      if (err) {
        console.error("Gagal menyimpan audit log:", err.message);
      }
      stmt.finalize();
      resolve(); // Selalu selesaikan promise agar tidak men-block alur utama jika fungsi audit log gagal
    });
  });
}
