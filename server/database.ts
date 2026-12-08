import sqlite3 from "sqlite3";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";

// Mengaktifkan mode verbose untuk debugging database
const sqlite = sqlite3.verbose();

// Path ke file database SQLite (dapat dioverride via DB_PATH untuk isolasi automated testing)
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(process.cwd(), "ormawa.sqlite");

export const db = new sqlite.Database(DB_PATH, (err) => {
  if (err) {
    console.error("Gagal membuka database SQLite:", err.message);
  } else if (process.env.NODE_ENV !== "test") {
    console.log("Koneksi database SQLite berhasil tersambung di:", DB_PATH);
    // Konfigurasi awal langsung saat koneksi terbuka agar konkurensi & integritas selalu aktif
    db.run("PRAGMA journal_mode = WAL;");
    db.run("PRAGMA busy_timeout = 5000;");
    db.run("PRAGMA foreign_keys = ON;");
  } else {
    db.run("PRAGMA journal_mode = WAL;");
    db.run("PRAGMA busy_timeout = 5000;");
    db.run("PRAGMA foreign_keys = ON;");
  }
});

export function closeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.close((err) => (err ? reject(err) : resolve()));
  });
}

// Standar tunggal hashing password menggunakan bcryptjs (cost factor 10).
// Alasan: bcrypt menghasilkan salt acak unik per password dan bersifat adaptif (lambat secara terukur)
// sehingga jauh lebih tahan terhadap rainbow table & GPU brute-force dibanding PBKDF2 dengan salt statis.
const BCRYPT_SALT_ROUNDS = 10;

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, BCRYPT_SALT_ROUNDS);
}

export function isBcryptHash(hash: string): boolean {
  return hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$");
}

// Helper khusus untuk memverifikasi akun lama (legacy PBKDF2) agar dapat dimigrasikan
// otomatis ke format bcrypt saat admin berhasil login.
export function verifyLegacyPbkdf2Password(password: string, storedHash: string): boolean {
  const salt = "ormawa_salt_secret_2026";
  const iterations = 10000;
  const keylen = 64;
  const digest = "sha256";
  const derived = crypto.pbkdf2Sync(password, salt, iterations, keylen, digest).toString("hex");
  const a = Buffer.from(derived, "utf-8");
  const b = Buffer.from(storedHash, "utf-8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Helper internal untuk generate kode registrasi unik format SIPO-XXXXXX (tanpa karakter ambigu 0/O/1/I)
export function generateKodeRegistrasi(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `SIPO-${code}`;
}

function runAsync(sql: string, params: any[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, (err) => (err ? reject(err) : resolve()));
  });
}

function allAsync<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows as T[])));
  });
}

function getAsync<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row as T | undefined)));
  });
}

// Inisialisasi Tabel Relasional, Migrasi Idempoten, dan Seeding Data Default Multi-Tenant
export async function initializeDatabase(): Promise<void> {
  // Optimasi konkurensi SQLite: WAL memungkinkan read & write bersamaan tanpa mudah memicu SQLITE_BUSY
  await runAsync("PRAGMA journal_mode = WAL;");
  await runAsync("PRAGMA busy_timeout = 5000;");
  await runAsync("PRAGMA foreign_keys = ON;");

  // Hapus tabel lama versi 1.0 (jika ada) untuk menghindari tumpang tindih kolom
  await runAsync("DROP TABLE IF EXISTS admin");
  await runAsync("DROP TABLE IF EXISTS pendaftar");

  // 1. Membuat Tabel Master_Ormawa (dengan profil & pengaturan periode rekrutmen)
  await runAsync(`
    CREATE TABLE IF NOT EXISTS master_ormawa (
      id_ormawa INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_ormawa VARCHAR(100) NOT NULL UNIQUE,
      deskripsi TEXT,
      visi_misi TEXT DEFAULT '',
      syarat_pendaftaran TEXT DEFAULT '',
      tgl_buka TEXT DEFAULT '2026-01-01',
      tgl_tutup TEXT DEFAULT '2027-12-31',
      kuota_pendaftar INTEGER NOT NULL DEFAULT 50,
      is_open INTEGER NOT NULL DEFAULT 1
    )
  `);

  // Migrasi idempoten kolom baru pada master_ormawa untuk database lama
  const ormawaCols = await allAsync<{ name: string }>("PRAGMA table_info(master_ormawa)");
  const ormawaColNames = new Set(ormawaCols.map((c) => c.name));
  const ormawaMigrations: Array<{ col: string; sql: string }> = [
    { col: "visi_misi", sql: "ALTER TABLE master_ormawa ADD COLUMN visi_misi TEXT DEFAULT ''" },
    { col: "syarat_pendaftaran", sql: "ALTER TABLE master_ormawa ADD COLUMN syarat_pendaftaran TEXT DEFAULT ''" },
    { col: "tgl_buka", sql: "ALTER TABLE master_ormawa ADD COLUMN tgl_buka TEXT DEFAULT '2026-01-01'" },
    { col: "tgl_tutup", sql: "ALTER TABLE master_ormawa ADD COLUMN tgl_tutup TEXT DEFAULT '2027-12-31'" },
    { col: "kuota_pendaftar", sql: "ALTER TABLE master_ormawa ADD COLUMN kuota_pendaftar INTEGER NOT NULL DEFAULT 50" },
    { col: "is_open", sql: "ALTER TABLE master_ormawa ADD COLUMN is_open INTEGER NOT NULL DEFAULT 1" }
  ];
  for (const m of ormawaMigrations) {
    if (!ormawaColNames.has(m.col)) {
      await runAsync(m.sql);
      console.log(`Migrasi kolom '${m.col}' pada tabel master_ormawa berhasil.`);
    }
  }

  // Pastikan baris lama yang belum punya nilai tanggal/profil mendapatkan default yang layak
  await runAsync(`
    UPDATE master_ormawa
    SET
      tgl_buka = COALESCE(NULLIF(tgl_buka, ''), '2026-01-01'),
      tgl_tutup = COALESCE(NULLIF(tgl_tutup, ''), '2027-12-31'),
      kuota_pendaftar = COALESCE(kuota_pendaftar, 50),
      is_open = COALESCE(is_open, 1),
      visi_misi = COALESCE(NULLIF(visi_misi, ''), 'Mewujudkan organisasi mahasiswa yang aktif, kolaboratif, dan berdampak positif bagi lingkungan kampus.'),
      syarat_pendaftaran = COALESCE(NULLIF(syarat_pendaftaran, ''), 'Mahasiswa aktif (dibuktikan dengan KTM), berkomitmen mengikuti seluruh rangkaian seleksi dan kegiatan organisasi.')
  `);

  // 2. Membuat Tabel Admin_Ormawa (dengan token_version untuk pencabutan sesi / token revocation)
  await runAsync(`
    CREATE TABLE IF NOT EXISTS admin_ormawa (
      id_admin INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(100) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      id_ormawa INTEGER NOT NULL,
      token_version INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE
    )
  `);

  const adminCols = await allAsync<{ name: string }>("PRAGMA table_info(admin_ormawa)");
  if (!adminCols.some((c) => c.name === "token_version")) {
    await runAsync("ALTER TABLE admin_ormawa ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0");
    console.log("Migrasi kolom token_version pada tabel admin_ormawa berhasil.");
  }

  // 3. Membuat Tabel Pendaftaran (dengan kode_registrasi unik untuk privasi cek status)
  await runAsync(`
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
      kode_registrasi VARCHAR(20),
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE,
      CONSTRAINT check_nim CHECK (
        length(nim) <= 10 AND 
        nim GLOB '[0-9]*' AND 
        length(nim) >= 1
      ),
      UNIQUE(nim, id_ormawa)
    )
  `);

  const pendaftaranCols = await allAsync<{ name: string }>("PRAGMA table_info(pendaftaran)");
  if (!pendaftaranCols.some((c) => c.name === "kode_registrasi")) {
    await runAsync("ALTER TABLE pendaftaran ADD COLUMN kode_registrasi VARCHAR(20)");
    console.log("Migrasi kolom kode_registrasi pada tabel pendaftaran berhasil.");
  }
  await runAsync("CREATE UNIQUE INDEX IF NOT EXISTS idx_pendaftaran_kode_registrasi ON pendaftaran(kode_registrasi)");

  // Backfill kode_registrasi bagi pendaftar lama yang belum memilikinya
  const rowsWithoutCode = await allAsync<{ id_pendaftaran: number }>(
    "SELECT id_pendaftaran FROM pendaftaran WHERE kode_registrasi IS NULL OR kode_registrasi = ''"
  );
  for (const row of rowsWithoutCode) {
    let assigned = false;
    for (let attempt = 0; attempt < 5 && !assigned; attempt++) {
      try {
        await runAsync("UPDATE pendaftaran SET kode_registrasi = ? WHERE id_pendaftaran = ?", [
          generateKodeRegistrasi(),
          row.id_pendaftaran
        ]);
        assigned = true;
      } catch {
        // Retry if rare collision occurs
      }
    }
  }

  // 4. Membuat Tabel Audit Log Keamanan dengan relasi ORMAWA
  await runAsync(`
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
  `);

  // 5. Membuat Tabel Help Desk / Laporan Kendala Mahasiswa (Terisolasi per ORMAWA)
  await runAsync(`
    CREATE TABLE IF NOT EXISTS helpdesk_tickets (
      id_ticket INTEGER PRIMARY KEY AUTOINCREMENT,
      id_ormawa INTEGER NOT NULL,
      nim VARCHAR(10) NOT NULL,
      nama VARCHAR(150) NOT NULL,
      kontak VARCHAR(150) NOT NULL,
      pesan TEXT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Terbuka' CHECK (status IN ('Terbuka', 'Selesai')),
      balasan_admin TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE
    )
  `);

  // Seeding Master Ormawa secara otomatis jika kosong
  const countRow = await getAsync<{ count: number }>("SELECT COUNT(*) as count FROM master_ormawa");
  if (countRow && countRow.count === 0) {
    const listOrmawa = [
      {
        nama: "BEM Universitas",
        deskripsi: "Badan Eksekutif Mahasiswa tingkat Universitas sebagai lembaga eksekutif tertinggi.",
        visi_misi: "Menjadi wadah kolaborasi, advokasi, dan penggerak inovasi mahasiswa yang inklusif dan berdampak nyata bagi kampus serta masyarakat.",
        syarat: "Mahasiswa aktif minimal semester 2, melampirkan KTM aktif, bersedia mengikuti Latihan Kepemimpinan dan wawancara pengurus.",
        tgl_buka: "2026-01-01",
        tgl_tutup: "2027-12-31",
        kuota: 50
      },
      {
        nama: "HIMTIF (Himpunan Mahasiswa Teknik Informatika)",
        deskripsi: "Wadah pengembangan minat bakat akademis maupun organisatoris mahasiswa program studi Teknik Informatika.",
        visi_misi: "Mencetak talenta teknologi informasi yang unggul dalam riset, rekayasa perangkat lunak, dan solidaritas himpunan.",
        syarat: "Mahasiswa aktif Prodi Teknik Informatika/Ilmu Komputer, melampirkan KTM aktif, memiliki minat pengembangan teknologi dan kerja tim.",
        tgl_buka: "2026-01-01",
        tgl_tutup: "2027-12-31",
        kuota: 40
      },
      {
        nama: "MAPALA (Mahasiswa Pencinta Alam)",
        deskripsi: "Organisasi pecinta alam, kegiatan alam liar, pelestarian lingkungan, dan aksi sosial.",
        visi_misi: "Menumbuhkan jiwa tangguh, kepedulian konservasi alam, dan kesiapsiagaan tanggap bencana di kalangan mahasiswa.",
        syarat: "Mahasiswa aktif semua jurusan, sehat jasmani & rohani, melampirkan KTM aktif, bersedia mengikuti Pendidikan Dasar (Diksar).",
        tgl_buka: "2026-01-01",
        tgl_tutup: "2027-12-31",
        kuota: 30
      }
    ];

    for (const item of listOrmawa) {
      await runAsync(
        `INSERT INTO master_ormawa (nama_ormawa, deskripsi, visi_misi, syarat_pendaftaran, tgl_buka, tgl_tutup, kuota_pendaftar, is_open)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [item.nama, item.deskripsi, item.visi_misi, item.syarat, item.tgl_buka, item.tgl_tutup, item.kuota]
      );
    }

    console.log("Seeding Master Ormawa berhasil dilakukan.");

    // Seeding Admin_Ormawa dengan standar bcryptjs
    const listAdmins = [
      { username: "admin_bem", pass: "bem123", ormawaId: 1 },
      { username: "admin_himtif", pass: "himtif123", ormawaId: 2 },
      { username: "admin_mapala", pass: "mapala123", ormawaId: 3 }
    ];

    for (const adm of listAdmins) {
      await runAsync(
        "INSERT INTO admin_ormawa (username, password_hash, id_ormawa, token_version) VALUES (?, ?, ?, 0)",
        [adm.username, hashPassword(adm.pass), adm.ormawaId]
      );
    }

    console.log("------------------------------------------------------------------");
    console.log("SEEDING ADMIN UNTUK MULTI-ORMAWA BERHASIL!");
    console.log("1. BEM Admin: username 'admin_bem', password: 'bem123'");
    console.log("2. HIMTIF Admin: username 'admin_himtif', password: 'himtif123'");
    console.log("3. MAPALA Admin: username 'admin_mapala', password: 'mapala123'");
    console.log("------------------------------------------------------------------");
  }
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
