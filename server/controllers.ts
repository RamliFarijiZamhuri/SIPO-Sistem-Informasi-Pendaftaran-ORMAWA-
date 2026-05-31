import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { db, hashPassword, createAuditLog } from "./database.js";
import { sendMockEmail } from "./emailService.js";

// Path file konfigurasi superadmin lokal untuk persistensi password rill
const SUPERADMIN_FILE = path.resolve(process.cwd(), "superadmin_config.json");

function getSuperadminHash(): string {
  if (fs.existsSync(SUPERADMIN_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(SUPERADMIN_FILE, "utf-8"));
      if (data && data.password_hash) {
        return data.password_hash;
      }
    } catch (e) {
      console.error("Gagal membaca atau mem-parse superadmin_config.json:", e);
    }
  }
  // Default bcrypt hash untuk "superadmin123"
  return bcrypt.hashSync("superadmin123", 10);
}

function saveSuperadminHash(hash: string) {
  fs.writeFileSync(SUPERADMIN_FILE, JSON.stringify({ password_hash: hash }, null, 2));
}

// Secret key untuk penandatanganan token JWT-like stateless session
const JWT_SECRET = process.env.JWT_SECRET || "ormawa_super_secret_key_session_2026_993";

// Representasi manual JWT Token generator menggunakan standard Node crypto native
export function generateToken(username: string, id_ormawa: number): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  // Berlaku 24 jam
  const payload = Buffer.from(JSON.stringify({ 
    username, 
    id_ormawa, 
    exp: Date.now() + 24 * 60 * 60 * 1000 
  })).toString("base64url");
  
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token: string): { username: string; id_ormawa: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expectedSignature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest("base64url");
    
    if (signature !== expectedSignature) return null;
    const decodedPayload = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (decodedPayload.exp < Date.now()) {
      return null;
    }
    return { 
      username: decodedPayload.username, 
      id_ormawa: decodedPayload.id_ormawa 
    };
  } catch (err) {
    return null;
  }
}

// Middleware Proteksi Halaman / API Admin
export function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Akses ditolak. Token tidak ditemukan." });
  }

  const token = authHeader.split(" ")[1];
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ message: "Sesi admin kedaluwarsa atau tidak valid." });
  }

  // Menyimpan data admin yang terautentikasi ke objek request
  (req as any).admin = user;
  next();
}

// Middleware Audit Log untuk melacak berbagai aksi admin dengan aman dan terperinci
export function auditLogger(action: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const adminUser = (req as any).admin?.username || (action === "LOGIN" ? req.body.username : null) || "unknown_admin";
    const adminOrmawaId = (req as any).admin?.id_ormawa || null;

    // Menyadap res.json untuk merekam log saat aksi JSON sukses dilakukan (HTTP status 2xx)
    const originalJson = res.json;
    res.json = function (body: any) {
      res.json = originalJson; // Kembalikan ke fungsi original

      const statusCode = res.statusCode;
      if (statusCode >= 200 && statusCode < 300) {
        let target = "";
        let details = "";
        let ormawaIdToLog = adminOrmawaId;

        if (action === "UPDATE_STATUS") {
          const { id_pendaftaran } = req.params;
          const { status } = req.body;
          target = `Pendaftaran ID: ${id_pendaftaran}`;
          details = `Mengubah status seleksi menjadi: '${status}'`;
        } else if (action === "DELETE_PENDAFTAR") {
          const { id_pendaftaran } = req.params;
          target = `Pendaftaran ID: ${id_pendaftaran}`;
          details = `Menghapus pendaftar mahasiswa secara permanen dari basis data`;
        } else if (action === "LOGIN") {
          const { username } = req.body;
          target = `Username: ${username}`;
          details = "Admin berhasil login";
          if (body && body.admin && body.admin.id_ormawa) {
            ormawaIdToLog = body.admin.id_ormawa;
          }
        }
        
        // Simpan log tanpa mengganggu kecepatan respon klien
        createAuditLog(adminUser, action, target, details, ormawaIdToLog || undefined);
      }
      return originalJson.call(this, body);
    };

    // Menyadap res.send (misal untuk ekspor CSV / Unduhan berkas)
    const originalSend = res.send;
    res.send = function (body: any) {
      res.send = originalSend; // Kembalikan ke fungsi original

      const statusCode = res.statusCode;
      if (statusCode >= 200 && statusCode < 300) {
        let target = "";
        let details = "";

        if (action === "EXPORT_CSV") {
          target = "Pendaftar ORMAWA";
          details = "Mengekspor seluruh data pendaftar organisasi ke berkas CSV (Excel-Ready)";
        }

        createAuditLog(adminUser, action, target, details, adminOrmawaId || undefined);
      }
      return originalSend.call(this, body);
    };

    next();
  };
}

// Sanitasi string sederhana untuk mencegah karakter aneh / XSS dasar
function sanitizeString(str: string): string {
  if (!str) return "";
  return str.trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// ----------------------------------------------------
// CONTROLLERS
// ----------------------------------------------------

// 1. Ambil seluruh daftar organisasi aktif (Master ORMAWA)
export function dapatkanDaftarOrmawa(req: Request, res: Response) {
  try {
    const query = "SELECT id_ormawa, nama_ormawa, deskripsi FROM master_ormawa ORDER BY id_ormawa ASC";
    db.all(query, [], (err, rows) => {
      if (err) {
        console.error("Gagal mendapatkan list ormawa:", err.message);
        return res.status(500).json({ message: "Gagal mengambil daftar organisasi." });
      }
      return res.status(200).json({ success: true, data: rows });
    });
  } catch (error) {
    console.error("Dapatkan ormawa error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan server saat memuat organisasi." });
  }
}

// 2. Pendaftaran Calon Anggota Ormawa
export function daftarMahasiswa(req: Request, res: Response) {
  try {
    let { nim, nama, jurusan, email, alasan, berkas_ktm, id_ormawa } = req.body;

    // A. Validasi ID Ormawa yang dipilih
    if (!id_ormawa) {
      return res.status(400).json({ message: "Organisasi tujuan (ORMAWA) wajib dipilih." });
    }
    const ormawaId = parseInt(id_ormawa, 10);
    if (isNaN(ormawaId)) {
      return res.status(400).json({ message: "ID Organisasi tidak valid." });
    }

    // B. Validasi NIM di sisi server (Wajib 10 digit angka)
    if (!nim || typeof nim !== "string") {
      return res.status(400).json({ message: "NIM wajib diisi." });
    }
    nim = nim.trim();
    const nimRegex = /^[0-9]{10}$/;
    if (!nimRegex.test(nim)) {
      return res.status(400).json({ message: "NIM tidak valid. Harus tepat 10 digit angka saja!" });
    }

    // C. Validasi Input Lainnya
    if (!nama || typeof nama !== "string" || nama.trim().length === 0) {
      return res.status(400).json({ message: "Nama wajib diisi." });
    }
    if (!jurusan || typeof jurusan !== "string" || jurusan.trim().length === 0) {
      return res.status(400).json({ message: "Jurusan wajib diisi." });
    }
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({ message: "Email wajib berupa alamat surel valid." });
    }
    if (!alasan || typeof alasan !== "string" || alasan.trim().length === 0) {
      return res.status(400).json({ message: "Alasan bergabung wajib diisi." });
    }

    // D. Validasi Berkas KTM
    if (!berkas_ktm || typeof berkas_ktm !== "string" || !berkas_ktm.startsWith("data:")) {
      return res.status(400).json({ message: "Berkas KTM wajib diunggah." });
    }

    const mimeMatch = berkas_ktm.match(/^data:([^;]+);base64,/);
    if (!mimeMatch) {
      return res.status(400).json({ message: "Format file KTM rusak." });
    }

    const mimeType = mimeMatch[1];
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (!allowedMimeTypes.includes(mimeType)) {
      return res.status(400).json({ 
        message: "Format berkas KTM tidak diizinkan. Gunakan JPG, PNG, atau PDF." 
      });
    }

    const base64Length = berkas_ktm.split(",")[1].length;
    const fileSizeBytes = (base64Length * 3) / 4;
    const maxSizeBytes = 2 * 1024 * 1024; // 2MB

    if (fileSizeBytes > maxSizeBytes) {
      return res.status(400).json({ 
        message: "Ukuran berkas KTM terlalu besar (maksimal 2MB)." 
      });
    }

    // Sanitasi data string di server
    const cleanNama = sanitizeString(nama);
    const cleanJurusan = sanitizeString(jurusan);
    const cleanEmail = sanitizeString(email.trim());
    const cleanAlasan = sanitizeString(alasan);

    // E. Pastikan ID ORMAWA tersebut valid dan ada di database
    db.get("SELECT id_ormawa FROM master_ormawa WHERE id_ormawa = ?", [ormawaId], (err, ormRow) => {
      if (err) {
        console.error("Gagal memvalidasi ormawa:", err.message);
        return res.status(500).json({ message: "Terjadi kesalahan sistem saat seleksi ormawa." });
      }
      if (!ormRow) {
        return res.status(400).json({ message: "Organisasi pilihan Anda tidak ditemukan atau tidak aktif." });
      }

      // F. Mencegah pendaftaran ganda pada ORMAWA yang sama dengan NIM yang sama
      const selectQuery = "SELECT id_pendaftaran FROM pendaftaran WHERE nim = ? AND id_ormawa = ?";
      db.get(selectQuery, [nim, ormawaId], (err, row) => {
        if (err) {
          console.error("Database status duplication check error:", err.message);
          return res.status(500).json({ message: "Kesalahan internal pada basis data pendaftaran." });
        }

        if (row) {
          return res.status(409).json({ message: "Anda sudah terdaftar di organisasi ini. Silakan cek status pendaftaran Anda." });
        }

        // Simpan pendaftar ke basis data
        const insertQuery = `
          INSERT INTO pendaftaran (nim, nama, jurusan, email, alasan, berkas_ktm, id_ormawa, status_seleksi) 
          VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')
        `;

        const stmt = db.prepare(insertQuery);
        stmt.run([nim, cleanNama, cleanJurusan, cleanEmail, cleanAlasan, berkas_ktm, ormawaId], function(err) {
          if (err) {
            console.error("Insert pendaftaran error:", err.message);
            return res.status(500).json({ message: "Gagal mengirim formulir pendaftaran." });
          }

          return res.status(201).json({
            success: true,
            message: "Formulir pendaftaran berhasil dikirim! Silakan periksa status kelolosan Anda secara periodik.",
            data: { nim, nama: cleanNama }
          });
        });
        stmt.finalize();
      });
    });

  } catch (error) {
    console.error("Daftar error:", error);
    return res.status(500).json({ message: "Kesalahan server internal saat mendaftarkan mahasiswa." });
  }
}

// 3. Cek Status Pendaftaran Mahasiswa (NIM + id_ormawa)
export function cekStatusMahasiswa(req: Request, res: Response) {
  try {
    const { nim } = req.params;
    const { id_ormawa } = req.query;

    const nimRegex = /^[0-9]{10}$/;
    if (!nim || !nimRegex.test(nim)) {
      return res.status(400).json({ message: "NIM tidak valid. Harus berupa 10 digit angka." });
    }

    if (!id_ormawa) {
      return res.status(400).json({ message: "Organisasi (ORMAWA) wajib dipilih untuk melakukan pengecekan." });
    }

    const ormawaId = parseInt(id_ormawa as string, 10);
    if (isNaN(ormawaId)) {
      return res.status(400).json({ message: "ID Organisasi tidak valid." });
    }

    // Query status seleksi dengan filter strict (NIM + id_ormawa)
    const query = `
      SELECT p.nim, p.nama, p.jurusan, p.status_seleksi, p.created_at, o.nama_ormawa
      FROM pendaftaran p
      JOIN master_ormawa o ON p.id_ormawa = o.id_ormawa
      WHERE p.nim = ? AND p.id_ormawa = ?
    `;
    db.get(query, [nim, ormawaId], (err, row: any) => {
      if (err) {
        console.error("Cek status database error:", err.message);
        return res.status(500).json({ message: "Gagal memproses pengecekan status." });
      }

      if (!row) {
        return res.status(404).json({ message: "Data pendaftaran tidak ditemukan. Silakan periksa NIM dan Organisasi pilihan Anda." });
      }

      return res.status(200).json({
        success: true,
        data: {
          nim: row.nim,
          nama: row.nama,
          jurusan: row.jurusan,
          status_seleksi: row.status_seleksi,
          created_at: row.created_at,
          nama_ormawa: row.nama_ormawa
        }
      });
    });

  } catch (err) {
    console.error("Cek status error:", err);
    return res.status(500).json({ message: "Kesalahan saat melakukan pengecekan status." });
  }
}

// 4. Login Admin (Multi-Tenant)
export function loginAdmin(req: Request, res: Response) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username dan Password wajib diisi." });
    }

    const cleanUsername = username.trim();

    // Autentikasi Dinamis Super Admin (Rektorat/Kampus) menggunakan bcrypt / default
    if (cleanUsername === "superadmin") {
      const superHash = getSuperadminHash();
      const isMatch = bcrypt.compareSync(password, superHash);
      if (isMatch) {
        const token = generateToken("superadmin", 0);
        return res.status(200).json({
          success: true,
          message: "Login Super-Admin Berhasil!",
          token,
          admin: {
            id: 0,
            username: "superadmin",
            id_ormawa: 0,
            nama_ormawa: "Super Admin (Rektorat/Kampus)"
          }
        });
      } else {
        return res.status(401).json({ message: "Gagal login. Sandi Super Admin salah." });
      }
    }

    // Query ke admin_ormawa bersambung ke master_ormawa
    const query = `
      SELECT a.id_admin, a.username, a.password_hash, a.id_ormawa, o.nama_ormawa 
      FROM admin_ormawa a
      JOIN master_ormawa o ON a.id_ormawa = o.id_ormawa
      WHERE a.username = ?
    `;
    db.get(query, [cleanUsername], (err, row: any) => {
      if (err) {
        console.error("Database error during admin login:", err.message);
        return res.status(500).json({ message: "Terjadi kesalahan relasi pada basis data admin." });
      }

      if (!row) {
        return res.status(401).json({ message: "Gagal login. Username tidak terdaftar." });
      }

      // Verifikasi kata sandi (mendukung bcrypt dan legacy pbkdf2)
      let isPasswordMatch = false;
      if (row.password_hash.startsWith("$2a$") || row.password_hash.startsWith("$2b$")) {
        isPasswordMatch = bcrypt.compareSync(password, row.password_hash);
      } else {
        const checkHash = hashPassword(password);
        isPasswordMatch = (row.password_hash === checkHash);
      }

      if (!isPasswordMatch) {
         return res.status(401).json({ message: "Gagal login. Sandi yang dimasukkan salah." });
      }

      // Hasilkan token JWT-like yang cryptographically terisolasi berisi ID Ormawa
      const token = generateToken(row.username, row.id_ormawa);

      return res.status(200).json({
        success: true,
        message: "Login Admin Berhasil!",
        token,
        admin: {
          id: row.id_admin,
          username: row.username,
          id_ormawa: row.id_ormawa,
          nama_ormawa: row.nama_ormawa
        }
      });
    });
  } catch (error) {
    console.error("Login Admin error:", error);
    return res.status(500).json({ message: "Kesalahan server internal pada proses login." });
  }
}

// 5. Ambil Semua Data Pendaftar (Terisolasi Tenant-Specific)
export function dapatkanSemuaPendaftar(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;

    const query = `
      SELECT id_pendaftaran, nim, nama, jurusan, email, alasan, berkas_ktm, status_seleksi, created_at 
      FROM pendaftaran 
      WHERE id_ormawa = ?
      ORDER BY created_at DESC
    `;

    db.all(query, [adminOrmawaId], (err, rows) => {
      if (err) {
        console.error("Dapatkan pendaftar error:", err.message);
        return res.status(500).json({ message: "Gagal memuat list pendaftar dari database." });
      }

      return res.status(200).json({
        success: true,
        total: rows.length,
        data: rows
      });
    });
  } catch (error) {
    console.error("Get data error:", error);
    return res.status(500).json({ message: "Kesalahan server saat memuat pendaftar." });
  }
}

// 6. Update Status Seleksi Pendaftar (Terisolasi Tenant-Specific)
export function updateStatusSeleksi(req: Request, res: Response) {
  try {
    const { id_pendaftaran } = req.params;
    const { status } = req.body;
    const adminOrmawaId = (req as any).admin.id_ormawa;

    if (!status || !["Pending", "Lolos", "Ditolak"].includes(status)) {
      return res.status(400).json({ message: "Status tidak valid. Harus Pending, Lolos, atau Ditolak." });
    }

    const pendaftaranId = parseInt(id_pendaftaran, 10);
    if (isNaN(pendaftaranId)) {
      return res.status(400).json({ message: "ID Pendaftaran tidak valid." });
    }

    // Update status pendaftar dengan filter ID ORMAWA admin agar tidak terjadi ID Dororking
    const query = "UPDATE pendaftaran SET status_seleksi = ? WHERE id_pendaftaran = ? AND id_ormawa = ?";
    const stmt = db.prepare(query);
    stmt.run([status, pendaftaranId, adminOrmawaId], function(err) {
      if (err) {
        console.error("Update status error:", err.message);
        return res.status(500).json({ message: "Gagal mengganti status seleksi." });
      }

      if (this.changes === 0) {
        return res.status(404).json({ message: "Data pendaftar tidak ditemukan atau Anda tidak memiliki hak akses." });
      }

      // Fetch student details to trigger simulated email notification
      const studentQuery = `
        SELECT p.nama, p.email, o.nama_ormawa 
        FROM pendaftaran p 
        JOIN master_ormawa o ON p.id_ormawa = o.id_ormawa 
        WHERE p.id_pendaftaran = ? AND p.id_ormawa = ?
      `;

      db.get(studentQuery, [pendaftaranId, adminOrmawaId], (errRow, row: any) => {
        if (errRow || !row) {
          console.error("Gagal mendapatkan rincian siswa untuk pengiriman email:", errRow?.message);
          return res.status(200).json({
            success: true,
            message: `Berhasil mengubah status seleksi pendaftar ID ${pendaftaranId} menjadi: ${status}, namun sistem gagal memuat metadata email.`,
            updatedId: pendaftaranId,
            newStatus: status
          });
        }

        // Jalankan pemicu simulasi surel (mock outbound email)
        const emailLog = sendMockEmail({
          to: row.email,
          recipientName: row.nama,
          ormawaName: row.nama_ormawa,
          status: status as any
        });

        return res.status(200).json({
          success: true,
          message: `Berhasil mengubah status seleksi pendaftar ID ${pendaftaranId} menjadi: ${status} dan email notifikasi berhasil dikirim ke ${row.email}.`,
          updatedId: pendaftaranId,
          newStatus: status,
          emailSent: emailLog
        });
      });
    });
    stmt.finalize();

  } catch (error) {
    console.error("Update status error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan server saat memperbarui status." });
  }
}

// Helper untuk format value CSV
function escapeCSVValue(val: any): string {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

// 7. Export Seluruh Data Pendaftar ke format Excel-ready CSV (Terisolasi Tenant-Specific)
export function exportDataPendaftarCSV(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;

    const query = `
      SELECT nim, nama, jurusan, email, alasan, status_seleksi, created_at 
      FROM pendaftaran 
      WHERE id_ormawa = ?
      ORDER BY created_at ASC
    `;
    db.all(query, [adminOrmawaId], (err, rows: any[]) => {
      if (err) {
        console.error("Export CSV database query error:", err.message);
        return res.status(500).send("Gagal mengambil data pendaftaran untuk pengeksporan.");
      }

      // Header Kolom CSV
      const headers = ["NIM", "Nama Mahasiswa", "Jurusan", "Email", "Alasan Bergabung", "Status Seleksi", "Tanggal Pendaftaraan"];
      const csvRows = [headers.join(",")];

      for (const row of rows) {
        const fields = [
          escapeCSVValue(row.nim),
          escapeCSVValue(row.nama),
          escapeCSVValue(row.jurusan),
          escapeCSVValue(row.email),
          escapeCSVValue(row.alasan),
          escapeCSVValue(row.status_seleksi),
          escapeCSVValue(row.created_at)
        ];
        csvRows.push(fields.join(","));
      }

      const csvContent = csvRows.join("\n");

      // Set headers pengiriman response berkas CSV
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=pendaftar_ormawa_filtered.csv");
      
      return res.status(200).send(csvContent);
    });

  } catch (error) {
    console.error("Export CSV error:", error);
    return res.status(500).send("Kesalahan internal server saat mengekspor data.");
  }
}

// 8. Hapus Pendaftar (Proteksi Admin, Terisolasi Tenant-Specific)
export function hapusPendaftar(req: Request, res: Response) {
  try {
    const { id_pendaftaran } = req.params;
    const adminOrmawaId = (req as any).admin.id_ormawa;

    const pendaftaranId = parseInt(id_pendaftaran, 10);
    if (isNaN(pendaftaranId)) {
      return res.status(400).json({ message: "ID Pendaftaran tidak valid." });
    }

    const query = "DELETE FROM pendaftaran WHERE id_pendaftaran = ? AND id_ormawa = ?";
    const stmt = db.prepare(query);
    stmt.run([pendaftaranId, adminOrmawaId], function (err) {
      if (err) {
        console.error("Hapus pendaftar error:", err.message);
        return res.status(500).json({ message: "Gagal menghapus data pendaftar dari database." });
      }

      if (this.changes === 0) {
        return res.status(404).json({ message: "Data pendaftaran tidak ditemukan atau Anda tidak memiliki wewenang." });
      }

      return res.status(200).json({
        success: true,
        message: `Berhasil menghapus mahasiswa pendaftar ID ${pendaftaranId} secara permanen.`,
        deletedId: pendaftaranId
      });
    });
    stmt.finalize();
  } catch (error) {
    console.error("Hapus pendaftar error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan server saat menghapus." });
  }
}

// 9. Ambil Audit Log Terkait (Terisolasi Tenant-Specific)
export function dapatkanAuditLogs(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;

    // Admin hanya dapat melihat logs milik organisasinya sendiri
    const query = `
      SELECT id, username, action, target, details, timestamp 
      FROM audit_log 
      WHERE id_ormawa = ?
      ORDER BY id DESC
    `;

    db.all(query, [adminOrmawaId], (err, rows) => {
      if (err) {
        console.error("Dapatkan audit_log error:", err.message);
        return res.status(500).json({ message: "Gagal memuat log audit dari database." });
      }

      return res.status(200).json({
        success: true,
        total: rows.length,
        data: rows
      });
    });
  } catch (error) {
    console.error("Get audit log error:", error);
    return res.status(500).json({ message: "Kesalahan server saat memuat log audit." });
  }
}

// ----------------------------------------------------
// SUPER ADMIN ENDPOINTS (Operational management)
// ----------------------------------------------------

// Ambil list semua Ormawa beserta administrator mereka
export function superDapatkanOrmawaDanAdmins(req: Request, res: Response) {
  try {
    if ((req as any).admin.username !== "superadmin") {
      return res.status(403).json({ message: "Akses dilarang. Hanya khusus Super Admin." });
    }

    const query = `
      SELECT o.id_ormawa, o.nama_ormawa, o.deskripsi, a.id_admin, a.username
      FROM master_ormawa o
      LEFT JOIN admin_ormawa a ON o.id_ormawa = a.id_ormawa
      ORDER BY o.id_ormawa ASC
    `;

    db.all(query, [], (err, rows) => {
      if (err) {
        console.error("Super get ormawa error:", err.message);
        return res.status(500).json({ message: "Gagal memproses daftar ORMAWA." });
      }
      return res.status(200).json({ success: true, data: rows });
    });
  } catch (error) {
    console.error("Super get error:", error);
    return res.status(500).json({ message: "Kesalahan server internal." });
  }
}

// Tambah ORMAWA baru serta Administrator baru untuk ORMAWA tersebut
export function superTambahOrmawaDanAdmin(req: Request, res: Response) {
  try {
    if ((req as any).admin.username !== "superadmin") {
      return res.status(403).json({ message: "Akses dilarang. Hanya khusus Super Admin." });
    }

    const { nama_ormawa, deskripsi, admin_username, admin_password } = req.body;

    if (!nama_ormawa || !admin_username || !admin_password) {
      return res.status(400).json({ message: "Nama ORMAWA, Username, dan Kata Sandi admin wajib diisi." });
    }

    const cleanNama = sanitizeString(nama_ormawa);
    const cleanDeskripsi = sanitizeString(deskripsi || "");
    const cleanUsername = admin_username.trim();

    if (cleanUsername === "superadmin") {
      return res.status(400).json({ message: "Username 'superadmin' tidak boleh digunakan untuk tenant." });
    }

    // Hindari nama ormawa duplikat
    db.get("SELECT id_ormawa FROM master_ormawa WHERE nama_ormawa = ?", [cleanNama], (err, row) => {
      if (err) {
        return res.status(500).json({ message: "Gagal mengecek nama ORMAWA." });
      }
      if (row) {
        return res.status(400).json({ message: `Organisasi "${cleanNama}" sudah terdaftar.` });
      }

      // Hindari username admin duplikat
      db.get("SELECT id_admin FROM admin_ormawa WHERE username = ?", [cleanUsername], (err, rowUser) => {
        if (err) {
          return res.status(500).json({ message: "Gagal mengecek ketersediaan username." });
        }
        if (rowUser) {
          return res.status(400).json({ message: `Username admin "${cleanUsername}" sudah terpakai.` });
        }

        // Simpan ormawa dan admin ormawa baru
        db.serialize(() => {
          db.run("BEGIN TRANSACTION;");

          db.run(
            "INSERT INTO master_ormawa (nama_ormawa, deskripsi) VALUES (?, ?)",
            [cleanNama, cleanDeskripsi],
            function (errInsert) {
              if (errInsert) {
                db.run("ROLLBACK;");
                console.error("Insert ormawa error:", errInsert.message);
                return res.status(500).json({ message: "Gagal membuat tenant ORMAWA." });
              }

              const newOrmawaId = this.lastID;
              const pwdHash = hashPassword(admin_password);

              db.run(
                "INSERT INTO admin_ormawa (username, password_hash, id_ormawa) VALUES (?, ?, ?)",
                [cleanUsername, pwdHash, newOrmawaId],
                function (errAdmin) {
                  if (errAdmin) {
                    db.run("ROLLBACK;");
                    console.error("Insert admin error:", errAdmin.message);
                    return res.status(500).json({ message: "Gagal mengaitkan admin ORMAWA baru." });
                  }

                  db.run("COMMIT;", (errCommit) => {
                    if (errCommit) {
                      db.run("ROLLBACK;");
                      return res.status(500).json({ message: "Gagal menyimpan perubahan database." });
                    }

                    // Buat Log Audit Keamanan
                    createAuditLog(
                      "superadmin",
                      "CREATE_ORMAWA",
                      cleanNama,
                      `Berhasil mendaftarkan ORMAWA baru "${cleanNama}" dengan admin "${cleanUsername}"`,
                      undefined
                    );

                    return res.status(201).json({
                      success: true,
                      message: `Kemahasiswaan baru "${cleanNama}" berhasil didaftarkan ke sistem! Kredensial Admin: ${cleanUsername}`
                    });
                  });
                }
              );
            }
          );
        });
      });
    });
  } catch (error) {
    console.error("Super tambah ormawa error:", error);
    return res.status(500).json({ message: "Kesalahan server internal saat menyimpan ORMAWA." });
  }
}

// Menghapus ORMAWA (Cascades seluruh pendaftar, admin, audit log)
export function superHapusOrmawa(req: Request, res: Response) {
  try {
    if ((req as any).admin.username !== "superadmin") {
      return res.status(403).json({ message: "Akses dilarang. Hanya khusus Super Admin." });
    }

    const { id_ormawa } = req.params;
    const ormawaId = parseInt(id_ormawa, 10);
    if (isNaN(ormawaId)) {
      return res.status(400).json({ message: "ID Ormawa tidak valid." });
    }

    db.get("SELECT nama_ormawa FROM master_ormawa WHERE id_ormawa = ?", [ormawaId], (err, row: any) => {
      if (err || !row) {
        return res.status(404).json({ message: "ORMAWA tidak ditemukan di database." });
      }

      const namaOrmawa = row.nama_ormawa;

      // Hapus ormawa (cascade cascade cascade)
      db.run("DELETE FROM master_ormawa WHERE id_ormawa = ?", [ormawaId], function (errDel) {
        if (errDel) {
          console.error("Error deleting ormawa:", errDel.message);
          return res.status(500).json({ message: "Gagal menghapus data dari database." });
        }

        // Tulis log audit
        createAuditLog(
          "superadmin",
          "DELETE_ORMAWA",
          namaOrmawa,
          `Menghapus Ormawa "${namaOrmawa}" beserta seluruh user dan pendaftarnya secara menyeluruh`,
          undefined
        );

        return res.status(200).json({
          success: true,
          message: `Berhasil menghapus ORMAWA "${namaOrmawa}" beserta seluruh isinya dari sistem.`
        });
      });
    });
  } catch (error) {
    console.error("Super delete error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan internal." });
  }
}

// 5. Ganti Password Mandiri untuk Admin/Super Admin yang Sedang Aktif
export function updatePasswordSelf(req: Request, res: Response) {
  try {
    const { passwordCurrent, passwordNew, passwordConfirm } = req.body;
    const adminUser = (req as any).admin.username;

    if (!passwordCurrent || !passwordNew || !passwordConfirm) {
      return res.status(400).json({ message: "Semua kolom input password wajib diisi." });
    }

    if (passwordNew !== passwordConfirm) {
      return res.status(400).json({ message: "Kata sandi baru dan konfirmasi kata sandi baru tidak cocok." });
    }

    // Jika yang sedang login adalah superadmin (Admin Kampus/Rektorat)
    if (adminUser === "superadmin") {
      const currentHash = getSuperadminHash();
      const isMatch = bcrypt.compareSync(passwordCurrent, currentHash);
      if (!isMatch) {
        return res.status(400).json({ message: "Kata sandi saat ini salah." });
      }

      // Simpan sandi baru ke config
      const newHash = bcrypt.hashSync(passwordNew, 10);
      saveSuperadminHash(newHash);

      // Audit Log secara non-blocking
      createAuditLog(
        "superadmin",
        "CHANGE_PASSWORD_SELF",
        "superadmin",
        "Mereset / mengubah password mandiri sebagai Super Admin Kampus Rektorat",
        0
      ).catch((e) => console.error("Logged error:", e));

      return res.status(200).json({
        success: true,
        message: "Password Anda berhasil diperbarui!"
      });
    }

    // Jika yang sedang login adalah admin ormawa/UKM biasa
    const query = "SELECT password_hash, id_ormawa FROM admin_ormawa WHERE username = ?";
    db.get(query, [adminUser], (err, row: any) => {
      try {
        if (err) {
          console.error("Database query error in updatePasswordSelf:", err.message);
          return res.status(500).json({ message: "Gagal berinteraksi dengan basis data." });
        }

        if (!row) {
          return res.status(404).json({ message: "Akun admin tidak ditemukan." });
        }

        // Verifikasi sandi saat ini (mendukung bcrypt dan legacy pbkdf2)
        let isMatch = false;
        if (row.password_hash.startsWith("$2a$") || row.password_hash.startsWith("$2b$")) {
          isMatch = bcrypt.compareSync(passwordCurrent, row.password_hash);
        } else {
          isMatch = (hashPassword(passwordCurrent) === row.password_hash);
        }

        if (!isMatch) {
          return res.status(400).json({ message: "Kata sandi saat ini salah." });
        }

        // Simpan sandi baru ke database menggunakan bcrypt
        const newHash = bcrypt.hashSync(passwordNew, 10);
        db.run("UPDATE admin_ormawa SET password_hash = ? WHERE username = ?", [newHash, adminUser], (errUpdate) => {
          try {
            if (errUpdate) {
              console.error("Gagal ganti sandi:", errUpdate.message);
              return res.status(500).json({ message: "Gagal memperbarui kata sandi baru di database." });
            }

            // Tulis audit log secara non-blocking
            createAuditLog(
              adminUser,
              "CHANGE_PASSWORD_SELF",
              adminUser,
              "Mereset / mengubah password mandiri sebagai Administrator ORMAWA",
              row.id_ormawa
            ).catch((e) => console.error("Logged error:", e));

            return res.status(200).json({
              success: true,
              message: "Password Anda berhasil diperbarui!"
            });
          } catch (innerErr) {
            console.error("Error in updatePasswordSelf db.run callback block:", innerErr);
            return res.status(500).json({ message: "Kesalahan internal server saat memperbarui sandi." });
          }
        });
      } catch (innerErr) {
        console.error("Error in updatePasswordSelf db.get callback block:", innerErr);
        return res.status(500).json({ message: "Kesalahan internal server saat mencari akun." });
      }
    });

  } catch (error) {
    console.error("Change self password error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan internal server." });
  }
}

// 6. Reset Password UKM / BEM (Hanya Otoritas Kampus / superadmin)
export function resetUserPassword(req: Request, res: Response) {
  try {
    // PROTEKSI: Pastikan hanya role superadmin yang boleh mereset password UKM
    if ((req as any).admin.username !== "superadmin") {
      return res.status(403).json({ message: "Akses ditolak. Hanya Otoritas Kampus yang berwenang mereset password UKM." });
    }

    const { id_admin, passwordNew } = req.body;

    if (!id_admin || !passwordNew) {
      return res.status(400).json({ message: "ID Admin dan password baru wajib dilampirkan." });
    }

    if (passwordNew.trim().length === 0) {
      return res.status(400).json({ message: "Password baru tidak boleh kosong." });
    }

    const cleanIdAdmin = parseInt(id_admin, 10);
    if (isNaN(cleanIdAdmin)) {
      return res.status(400).json({ message: "ID Admin tidak valid." });
    }

    // Ambil data admin ormawa untuk logging
    db.get(
      "SELECT a.username, o.nama_ormawa, a.id_ormawa FROM admin_ormawa a JOIN master_ormawa o ON a.id_ormawa = o.id_ormawa WHERE a.id_admin = ?",
      [cleanIdAdmin],
      (err, row: any) => {
        try {
          if (err) {
            console.error("Database query error in resetUserPassword:", err.message);
            return res.status(500).json({ message: "Gagal menanyakan data admin ke basis data." });
          }

          if (!row) {
            return res.status(404).json({ message: "Admin ORMAWA tidak ditemukan." });
          }

          const targetUser = row.username;
          const targetOrmawa = row.nama_ormawa;

          // Hash password baru menggunakan bcryptjs
          const hash = bcrypt.hashSync(passwordNew, 10);

          db.run(
            "UPDATE admin_ormawa SET password_hash = ? WHERE id_admin = ?",
            [hash, cleanIdAdmin],
            function (errUpdate) {
              try {
                if (errUpdate) {
                  console.error("Gagal mereset sandi:", errUpdate.message);
                  return res.status(500).json({ message: "Gagal memperbarui password di database." });
                }

                // Tulis audit log secara non-blocking
                createAuditLog(
                  "superadmin",
                  "RESET_PASSWORD_ADMIN",
                  targetUser,
                  `Super Admin mereset password administrator ORMAWA "${targetOrmawa}" (${targetUser})`,
                  row.id_ormawa
                ).catch((auditErr) => {
                  console.error("Gagal menulis audit log:", auditErr);
                });

                return res.status(200).json({
                  success: true,
                  message: `Kata sandi administrator ORMAWA "${targetOrmawa}" berhasil di-reset.`
                });
              } catch (innerErr) {
                console.error("Error in resetUserPassword db.run callback block:", innerErr);
                return res.status(500).json({ message: "Terjadi kesalahan internal server saat mereset kata sandi." });
              }
            }
          );
        } catch (innerErr) {
          console.error("Error in resetUserPassword db.get callback block:", innerErr);
          return res.status(500).json({ message: "Terjadi kesalahan internal server saat mencari admin." });
        }
      }
    );

  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan internal server." });
  }
}
