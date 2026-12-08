import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { db, hashPassword, isBcryptHash, verifyLegacyPbkdf2Password, generateKodeRegistrasi, createAuditLog } from "./database.js";
import { sendRegistrationConfirmationEmail, sendStatusUpdateEmail } from "./emailService.js";

// Path file konfigurasi superadmin lokal untuk persistensi password & token_version
const SUPERADMIN_FILE = process.env.SUPERADMIN_CONFIG_PATH
  ? path.resolve(process.env.SUPERADMIN_CONFIG_PATH)
  : path.resolve(process.cwd(), "superadmin_config.json");
const DEFAULT_SUPERADMIN_HASH = hashPassword("superadmin123");

interface SuperadminConfig {
  password_hash: string;
  token_version: number;
}

function getSuperadminConfig(): SuperadminConfig {
  if (fs.existsSync(SUPERADMIN_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(SUPERADMIN_FILE, "utf-8"));
      if (data && data.password_hash) {
        return {
          password_hash: data.password_hash,
          token_version: typeof data.token_version === "number" ? data.token_version : 0
        };
      }
    } catch (e) {
      console.error("Gagal membaca atau mem-parse superadmin_config.json:", e);
    }
  }
  return {
    password_hash: DEFAULT_SUPERADMIN_HASH,
    token_version: 0
  };
}

function saveSuperadminConfig(config: SuperadminConfig) {
  fs.writeFileSync(SUPERADMIN_FILE, JSON.stringify(config, null, 2));
}

// Konfigurasi Cookie HttpOnly untuk sesi admin
export const AUTH_COOKIE_NAME = "sipo_admin_token";

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000 // 24 jam
  };
}

function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

function clearAuthCookie(res: Response) {
  const { maxAge: _maxAge, ...clearOpts } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOpts);
}

// Secret key untuk penandatanganan token JWT-like stateless session
const JWT_SECRET = process.env.JWT_SECRET || "ormawa_super_secret_key_session_2026_993";

// Representasi manual JWT Token generator menggunakan standard Node crypto native (HS256)
// Menyematkan token_version untuk mendukung pencabutan token (token revocation) saat logout / reset sandi
export function generateToken(username: string, id_ormawa: number, token_version: number = 0): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  // Berlaku 24 jam
  const payload = Buffer.from(JSON.stringify({ 
    username, 
    id_ormawa, 
    token_version,
    exp: Date.now() + 24 * 60 * 60 * 1000 
  })).toString("base64url");
  
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token: string): { username: string; id_ormawa: number; token_version: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expectedSignature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest("base64url");
    
    const sigBuf = Buffer.from(signature, "utf-8");
    const expectedBuf = Buffer.from(expectedSignature, "utf-8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const decodedPayload = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (typeof decodedPayload.exp !== "number" || decodedPayload.exp < Date.now()) {
      return null;
    }
    return { 
      username: decodedPayload.username, 
      id_ormawa: decodedPayload.id_ormawa,
      token_version: typeof decodedPayload.token_version === "number" ? decodedPayload.token_version : 0
    };
  } catch (err) {
    return null;
  }
}

// Middleware Proteksi Halaman / API Admin (membaca HttpOnly Cookie & memverifikasi token_version)
export function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  let token: string | undefined = (req as any).cookies?.[AUTH_COOKIE_NAME];

  // Fallback opsional ke Authorization Bearer header (mis. untuk klien API/testing)
  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Akses ditolak. Sesi autentikasi tidak ditemukan." });
  }

  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ message: "Sesi admin kedaluwarsa atau tidak valid." });
  }

  // Verifikasi pencabutan token (token_version) untuk Super Admin
  if (user.username === "superadmin") {
    const superConfig = getSuperadminConfig();
    if (user.token_version !== superConfig.token_version) {
      clearAuthCookie(res);
      return res.status(401).json({ message: "Sesi Super Admin telah dicabut. Silakan login kembali." });
    }
    (req as any).admin = {
      id: 0,
      username: "superadmin",
      id_ormawa: 0,
      nama_ormawa: "Super Admin (Rektorat/Kampus)",
      token_version: superConfig.token_version
    };
    return next();
  }

  // Verifikasi token_version dan keberadaan akun tenant di database
  const query = `
    SELECT a.id_admin, a.username, a.id_ormawa, a.token_version, o.nama_ormawa
    FROM admin_ormawa a
    JOIN master_ormawa o ON a.id_ormawa = o.id_ormawa
    WHERE a.username = ?
  `;
  db.get(query, [user.username], (err, row: any) => {
    if (err) {
      console.error("Database error saat memverifikasi sesi admin:", err.message);
      return res.status(500).json({ message: "Kesalahan server saat memverifikasi sesi admin." });
    }
    if (!row) {
      clearAuthCookie(res);
      return res.status(401).json({ message: "Akun admin tidak ditemukan atau sudah dinonaktifkan." });
    }
    const currentVersion = typeof row.token_version === "number" ? row.token_version : 0;
    if (user.token_version !== currentVersion || user.id_ormawa !== row.id_ormawa) {
      clearAuthCookie(res);
      return res.status(401).json({ message: "Sesi admin telah dicabut atau kedaluwarsa. Silakan login kembali." });
    }

    (req as any).admin = {
      id: row.id_admin,
      username: row.username,
      id_ormawa: row.id_ormawa,
      nama_ormawa: row.nama_ormawa,
      token_version: currentVersion
    };
    return next();
  });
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
        } else if (action === "LOGOUT") {
          target = `Username: ${adminUser}`;
          details = "Admin logout dan sesi token dicabut";
        } else if (action === "UPDATE_ORMAWA_PROFILE") {
          target = `ORMAWA ID: ${adminOrmawaId}`;
          details = "Memperbarui profil organisasi, periode rekrutmen, atau kuota pendaftar";
        } else if (action === "UPDATE_HELPDESK") {
          const { id_ticket } = req.params;
          const { status } = req.body;
          target = `Tiket Help Desk #${id_ticket}`;
          details = `Memperbarui laporan Help Desk menjadi '${status || "Diproses"}'`;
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

// Helper evaluasi status periode rekrutmen & kuota ORMAWA
function parseDateBoundary(dateStr: string | null | undefined, isEndOfDay: boolean): Date | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    return isEndOfDay
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function evaluateRecruitmentStatus(
  ormawa: {
    tgl_buka?: string | null;
    tgl_tutup?: string | null;
    kuota_pendaftar?: number | null;
    is_open?: number | boolean | null;
  },
  jumlahPendaftar: number,
  now: Date = new Date()
) {
  const kuota = typeof ormawa.kuota_pendaftar === "number" && ormawa.kuota_pendaftar > 0 ? ormawa.kuota_pendaftar : 50;
  const isOpenFlag = Number(ormawa.is_open ?? 1) === 1;
  const sisaKuota = Math.max(0, kuota - jumlahPendaftar);
  const start = parseDateBoundary(ormawa.tgl_buka, false);
  const end = parseDateBoundary(ormawa.tgl_tutup, true);

  if (!isOpenFlag) {
    return {
      is_open: 0,
      kuota_pendaftar: kuota,
      jumlah_pendaftar: jumlahPendaftar,
      sisa_kuota: sisaKuota,
      bisa_daftar: false,
      status_pendaftaran: "Ditutup" as const,
      alasan_tutup: "Pendaftaran untuk ORMAWA ini sedang ditutup oleh pengurus."
    };
  }

  if (start && now < start) {
    return {
      is_open: 1,
      kuota_pendaftar: kuota,
      jumlah_pendaftar: jumlahPendaftar,
      sisa_kuota: sisaKuota,
      bisa_daftar: false,
      status_pendaftaran: "Belum Dibuka" as const,
      alasan_tutup: `Periode pendaftaran belum dimulai (dibuka mulai ${ormawa.tgl_buka}).`
    };
  }

  if (end && now > end) {
    return {
      is_open: 1,
      kuota_pendaftar: kuota,
      jumlah_pendaftar: jumlahPendaftar,
      sisa_kuota: sisaKuota,
      bisa_daftar: false,
      status_pendaftaran: "Sudah Berakhir" as const,
      alasan_tutup: `Periode pendaftaran telah berakhir pada ${ormawa.tgl_tutup}.`
    };
  }

  if (jumlahPendaftar >= kuota) {
    return {
      is_open: 1,
      kuota_pendaftar: kuota,
      jumlah_pendaftar: jumlahPendaftar,
      sisa_kuota: 0,
      bisa_daftar: false,
      status_pendaftaran: "Kuota Penuh" as const,
      alasan_tutup: `Maaf, kuota pendaftar (${kuota} orang) untuk ORMAWA ini sudah penuh.`
    };
  }

  return {
    is_open: 1,
    kuota_pendaftar: kuota,
    jumlah_pendaftar: jumlahPendaftar,
    sisa_kuota: sisaKuota,
    bisa_daftar: true,
    status_pendaftaran: "Dibuka" as const,
    alasan_tutup: ""
  };
}

// ----------------------------------------------------
// CONTROLLERS
// ----------------------------------------------------

// 1. Ambil seluruh daftar organisasi aktif + profil, periode rekrutmen, dan sisa kuota (Master ORMAWA)
export function dapatkanDaftarOrmawa(req: Request, res: Response) {
  try {
    const query = `
      SELECT 
        o.id_ormawa,
        o.nama_ormawa,
        o.deskripsi,
        o.visi_misi,
        o.syarat_pendaftaran,
        o.tgl_buka,
        o.tgl_tutup,
        o.kuota_pendaftar,
        o.is_open,
        COUNT(p.id_pendaftaran) AS jumlah_pendaftar
      FROM master_ormawa o
      LEFT JOIN pendaftaran p ON o.id_ormawa = p.id_ormawa
      GROUP BY o.id_ormawa
      ORDER BY o.id_ormawa ASC
    `;
    db.all(query, [], (err, rows: any[]) => {
      if (err) {
        console.error("Gagal mendapatkan list ormawa:", err.message);
        return res.status(500).json({ message: "Gagal mengambil daftar organisasi." });
      }
      const enriched = rows.map((row) => {
        const evalStatus = evaluateRecruitmentStatus(row, Number(row.jumlah_pendaftar || 0));
        return {
          id_ormawa: row.id_ormawa,
          nama_ormawa: row.nama_ormawa,
          deskripsi: row.deskripsi || "",
          visi_misi: row.visi_misi || "",
          syarat_pendaftaran: row.syarat_pendaftaran || "",
          tgl_buka: row.tgl_buka || "",
          tgl_tutup: row.tgl_tutup || "",
          kuota_pendaftar: evalStatus.kuota_pendaftar,
          is_open: evalStatus.is_open,
          jumlah_pendaftar: evalStatus.jumlah_pendaftar,
          sisa_kuota: evalStatus.sisa_kuota,
          bisa_daftar: evalStatus.bisa_daftar,
          status_pendaftaran: evalStatus.status_pendaftaran
        };
      });
      return res.status(200).json({ success: true, data: enriched });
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

    // E. Pastikan ID ORMAWA valid, dalam periode buka (tgl_buka <= now <= tgl_tutup, is_open = 1), dan kuota masih tersedia
    const ormawaCheckQuery = `
      SELECT 
        o.id_ormawa,
        o.nama_ormawa,
        o.tgl_buka,
        o.tgl_tutup,
        o.kuota_pendaftar,
        o.is_open,
        COUNT(p.id_pendaftaran) AS jumlah_pendaftar
      FROM master_ormawa o
      LEFT JOIN pendaftaran p ON o.id_ormawa = p.id_ormawa
      WHERE o.id_ormawa = ?
      GROUP BY o.id_ormawa
    `;
    db.get(ormawaCheckQuery, [ormawaId], (err, ormRow: any) => {
      if (err) {
        console.error("Gagal memvalidasi ormawa:", err.message);
        return res.status(500).json({ message: "Terjadi kesalahan sistem saat seleksi ormawa." });
      }
      if (!ormRow) {
        return res.status(400).json({ message: "Organisasi pilihan Anda tidak ditemukan atau tidak aktif." });
      }

      const recruitment = evaluateRecruitmentStatus(ormRow, Number(ormRow.jumlah_pendaftar || 0));
      if (!recruitment.bisa_daftar) {
        return res.status(400).json({ message: recruitment.alasan_tutup });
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

        // Generate Kode Registrasi Unik (SIPO-XXXXXX) untuk privasi pengecekan status
        const kodeRegistrasi = generateKodeRegistrasi();

        // Simpan pendaftar ke basis data
        const insertQuery = `
          INSERT INTO pendaftaran (nim, nama, jurusan, email, alasan, berkas_ktm, id_ormawa, kode_registrasi, status_seleksi) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
        `;

        const stmt = db.prepare(insertQuery);
        stmt.run([nim, cleanNama, cleanJurusan, cleanEmail, cleanAlasan, berkas_ktm, ormawaId, kodeRegistrasi], async function(err) {
          if (err) {
            console.error("Insert pendaftaran error:", err.message);
            return res.status(500).json({ message: "Gagal mengirim formulir pendaftaran." });
          }

          const insertedId = this.lastID;

          // Kirim email konfirmasi pendaftaran berisi Kode Registrasi (SMTP nyata / fallback simulasi)
          const emailLog = await sendRegistrationConfirmationEmail({
            to: cleanEmail,
            recipientName: cleanNama,
            ormawaName: ormRow.nama_ormawa,
            nim,
            kodeRegistrasi
          });

          return res.status(201).json({
            success: true,
            message: "Formulir pendaftaran berhasil dikirim! Simpan Kode Registrasi Anda untuk memeriksa status kelolosan.",
            data: {
              id_pendaftaran: insertedId,
              nim,
              nama: cleanNama,
              nama_ormawa: ormRow.nama_ormawa,
              kode_registrasi: kodeRegistrasi,
              emailSent: emailLog
            }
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

// 3. Cek Status Pendaftaran Mahasiswa (Wajib NIM + id_ormawa + kode_registrasi demi privasi pendaftar)
export function cekStatusMahasiswa(req: Request, res: Response) {
  try {
    const { nim } = req.params;
    const { id_ormawa, kode_registrasi } = req.query;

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

    if (!kode_registrasi || typeof kode_registrasi !== "string" || kode_registrasi.trim().length === 0) {
      return res.status(400).json({ message: "Kode Registrasi (contoh: SIPO-XXXXXX) wajib diisi untuk menjaga privasi status Anda." });
    }

    const cleanKode = kode_registrasi.trim().toUpperCase();

    // Query status seleksi dengan filter strict (NIM + id_ormawa + kode_registrasi)
    const query = `
      SELECT p.nim, p.nama, p.jurusan, p.status_seleksi, p.kode_registrasi, p.created_at, o.nama_ormawa
      FROM pendaftaran p
      JOIN master_ormawa o ON p.id_ormawa = o.id_ormawa
      WHERE p.nim = ? AND p.id_ormawa = ? AND UPPER(p.kode_registrasi) = ?
    `;
    db.get(query, [nim, ormawaId, cleanKode], (err, row: any) => {
      if (err) {
        console.error("Cek status database error:", err.message);
        return res.status(500).json({ message: "Gagal memproses pengecekan status." });
      }

      if (!row) {
        return res.status(404).json({ message: "Data pendaftaran tidak ditemukan. Pastikan NIM, Organisasi, dan Kode Registrasi yang Anda masukkan benar." });
      }

      return res.status(200).json({
        success: true,
        data: {
          nim: row.nim,
          nama: row.nama,
          jurusan: row.jurusan,
          status_seleksi: row.status_seleksi,
          kode_registrasi: row.kode_registrasi,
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

// 3b. Pemulihan / Lihat Ulang Kode Registrasi (Verifikasi 3 faktor: NIM + id_ormawa + Email terdaftar)
export function pulihkanKodeRegistrasi(req: Request, res: Response) {
  try {
    const { id_ormawa, nim, email } = req.body;

    const nimRegex = /^[0-9]{10}$/;
    const cleanNim = typeof nim === "string" ? nim.trim() : "";
    if (!cleanNim || !nimRegex.test(cleanNim)) {
      return res.status(400).json({ message: "NIM tidak valid. Harus berupa tepat 10 digit angka." });
    }

    const ormawaId = parseInt(String(id_ormawa ?? ""), 10);
    if (isNaN(ormawaId)) {
      return res.status(400).json({ message: "Organisasi (ORMAWA) tujuan wajib dipilih." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const rawEmail = typeof email === "string" ? email.trim() : "";
    if (!rawEmail || !emailRegex.test(rawEmail)) {
      return res.status(400).json({ message: "Masukkan alamat email valid yang digunakan saat mendaftar." });
    }

    const cleanEmail = sanitizeString(rawEmail).toLowerCase();

    const query = `
      SELECT p.id_pendaftaran, p.nim, p.nama, p.email, p.kode_registrasi, p.id_ormawa, o.nama_ormawa
      FROM pendaftaran p
      JOIN master_ormawa o ON p.id_ormawa = o.id_ormawa
      WHERE p.nim = ? AND p.id_ormawa = ? AND LOWER(TRIM(p.email)) = ?
    `;

    db.get(query, [cleanNim, ormawaId, cleanEmail], async (err, row: any) => {
      if (err) {
        console.error("Pemulihan kode registrasi database error:", err.message);
        return res.status(500).json({ message: "Gagal memproses permintaan pemulihan kode registrasi." });
      }

      if (!row || !row.kode_registrasi) {
        return res.status(404).json({
          message:
            "Data pendaftaran tidak ditemukan. Pastikan ORMAWA, NIM, dan alamat Email sama persis dengan yang Anda gunakan saat mendaftar."
        });
      }

      const emailLog = await sendRegistrationConfirmationEmail({
        to: row.email,
        recipientName: row.nama,
        ormawaName: row.nama_ormawa,
        nim: row.nim,
        kodeRegistrasi: row.kode_registrasi
      });

      return res.status(200).json({
        success: true,
        message: "Kode registrasi Anda berhasil ditemukan dan diverifikasi.",
        data: {
          nim: row.nim,
          nama: row.nama,
          id_ormawa: row.id_ormawa,
          nama_ormawa: row.nama_ormawa,
          kode_registrasi: row.kode_registrasi,
          email_mode: emailLog.mode
        }
      });
    });
  } catch (err) {
    console.error("Pulihkan kode registrasi error:", err);
    return res.status(500).json({ message: "Kesalahan server saat memulihkan kode registrasi." });
  }
}

// 3c. Help Desk / Lapor Kendala Mahasiswa ke Admin ORMAWA (Public dengan validasi ketat)
export function buatTiketHelpdesk(req: Request, res: Response) {
  try {
    const { id_ormawa, nim, nama, kontak, pesan } = req.body;

    const ormawaId = parseInt(String(id_ormawa ?? ""), 10);
    if (isNaN(ormawaId)) {
      return res.status(400).json({ message: "Organisasi (ORMAWA) tujuan wajib dipilih." });
    }

    const nimRegex = /^[0-9]{10}$/;
    const cleanNim = typeof nim === "string" ? nim.trim() : "";
    if (!cleanNim || !nimRegex.test(cleanNim)) {
      return res.status(400).json({ message: "NIM tidak valid. Harus terdiri dari tepat 10 digit angka." });
    }

    const cleanNama = sanitizeString(typeof nama === "string" ? nama : "");
    if (!cleanNama || cleanNama.length < 2) {
      return res.status(400).json({ message: "Nama lengkap wajib diisi minimal 2 karakter." });
    }

    const cleanKontak = sanitizeString(typeof kontak === "string" ? kontak : "");
    if (!cleanKontak || cleanKontak.length < 5) {
      return res.status(400).json({ message: "Kontak aktif (WhatsApp / Email) wajib diisi agar admin dapat menghubungi Anda." });
    }

    const cleanPesan = sanitizeString(typeof pesan === "string" ? pesan : "");
    if (!cleanPesan || cleanPesan.length < 10) {
      return res.status(400).json({ message: "Jelaskan kendala atau laporan Anda minimal 10 karakter." });
    }

    db.get("SELECT id_ormawa, nama_ormawa FROM master_ormawa WHERE id_ormawa = ?", [ormawaId], (err, ormRow: any) => {
      if (err) {
        console.error("Helpdesk ormawa lookup error:", err.message);
        return res.status(500).json({ message: "Gagal memverifikasi organisasi tujuan." });
      }
      if (!ormRow) {
        return res.status(400).json({ message: "Organisasi (ORMAWA) yang dipilih tidak ditemukan." });
      }

      const stmt = db.prepare(`
        INSERT INTO helpdesk_tickets (id_ormawa, nim, nama, kontak, pesan, status)
        VALUES (?, ?, ?, ?, ?, 'Terbuka')
      `);
      stmt.run([ormawaId, cleanNim, cleanNama, cleanKontak, cleanPesan], function (insertErr) {
        if (insertErr) {
          console.error("Insert helpdesk ticket error:", insertErr.message);
          return res.status(500).json({ message: "Gagal mengirim laporan ke Help Desk." });
        }

        const ticketId = this.lastID;
        const nomorTiket = `HD-${String(ticketId).padStart(4, "0")}`;

        return res.status(201).json({
          success: true,
          message: `Laporan Anda berhasil dikirim ke Help Desk Admin ${ormRow.nama_ormawa}. Pengurus akan segera menghubungi Anda melalui kontak yang dicantumkan.`,
          data: {
            id_ticket: ticketId,
            nomor_tiket: nomorTiket,
            id_ormawa: ormawaId,
            nama_ormawa: ormRow.nama_ormawa,
            status: "Terbuka"
          }
        });
      });
      stmt.finalize();
    });
  } catch (err) {
    console.error("Buat tiket helpdesk error:", err);
    return res.status(500).json({ message: "Kesalahan server saat mengirim laporan Help Desk." });
  }
}

// 3d. Daftar Tiket Help Desk Khusus Tenant Admin ORMAWA Aktif (Anti-IDOR)
export function dapatkanTiketHelpdeskAdmin(req: Request, res: Response) {
  try {
    const admin = (req as any).admin;
    const query = `
      SELECT id_ticket, id_ormawa, nim, nama, kontak, pesan, status, balasan_admin, created_at, updated_at
      FROM helpdesk_tickets
      WHERE id_ormawa = ?
      ORDER BY CASE WHEN status = 'Terbuka' THEN 0 ELSE 1 END, id_ticket DESC
    `;
    db.all(query, [admin.id_ormawa], (err, rows: any[]) => {
      if (err) {
        console.error("Gagal mengambil tiket helpdesk:", err.message);
        return res.status(500).json({ message: "Gagal mengambil daftar laporan Help Desk." });
      }
      return res.status(200).json({
        success: true,
        data: rows || []
      });
    });
  } catch (err) {
    console.error("Dapatkan tiket helpdesk error:", err);
    return res.status(500).json({ message: "Kesalahan server saat memuat tiket Help Desk." });
  }
}

// 3e. Update Status / Catatan Balasan Help Desk Khusus Tenant Admin ORMAWA (Anti-IDOR)
export function updateTiketHelpdeskAdmin(req: Request, res: Response) {
  try {
    const admin = (req as any).admin;
    const idTicket = parseInt(String(req.params.id_ticket ?? ""), 10);
    if (isNaN(idTicket)) {
      return res.status(400).json({ message: "ID tiket Help Desk tidak valid." });
    }

    const { status, balasan_admin } = req.body;
    const allowedStatus = ["Terbuka", "Selesai"];
    if (status && !allowedStatus.includes(status)) {
      return res.status(400).json({ message: "Status tiket harus 'Terbuka' atau 'Selesai'." });
    }

    const cleanBalasan = typeof balasan_admin === "string" ? sanitizeString(balasan_admin) : undefined;

    db.get(
      "SELECT id_ticket, status, balasan_admin FROM helpdesk_tickets WHERE id_ticket = ? AND id_ormawa = ?",
      [idTicket, admin.id_ormawa],
      (err, row: any) => {
        if (err) {
          console.error("Gagal memeriksa tiket helpdesk:", err.message);
          return res.status(500).json({ message: "Kesalahan basis data saat memeriksa tiket." });
        }
        if (!row) {
          return res.status(404).json({ message: "Tiket Help Desk tidak ditemukan pada organisasi Anda." });
        }

        const nextStatus = status || row.status;
        const nextBalasan = cleanBalasan !== undefined ? cleanBalasan : row.balasan_admin || "";

        db.run(
          "UPDATE helpdesk_tickets SET status = ?, balasan_admin = ?, updated_at = datetime('now', 'localtime') WHERE id_ticket = ? AND id_ormawa = ?",
          [nextStatus, nextBalasan, idTicket, admin.id_ormawa],
          (updateErr) => {
            if (updateErr) {
              console.error("Gagal update tiket helpdesk:", updateErr.message);
              return res.status(500).json({ message: "Gagal memperbarui laporan Help Desk." });
            }
            return res.status(200).json({
              success: true,
              message: `Tiket Help Desk #${idTicket} berhasil diperbarui (${nextStatus}).`,
              data: {
                id_ticket: idTicket,
                status: nextStatus,
                balasan_admin: nextBalasan
              }
            });
          }
        );
      }
    );
  } catch (err) {
    console.error("Update tiket helpdesk error:", err);
    return res.status(500).json({ message: "Kesalahan server saat memperbarui tiket Help Desk." });
  }
}

// 4. Login Admin (Multi-Tenant) dengan HttpOnly Cookie & Auto-Migrasi Hash PBKDF2 -> bcrypt
export function loginAdmin(req: Request, res: Response) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username dan Password wajib diisi." });
    }

    const cleanUsername = username.trim();

    // Autentikasi Dinamis Super Admin (Rektorat/Kampus) menggunakan bcrypt
    if (cleanUsername === "superadmin") {
      const superConfig = getSuperadminConfig();
      const isMatch = bcrypt.compareSync(password, superConfig.password_hash);
      if (isMatch) {
        const token = generateToken("superadmin", 0, superConfig.token_version);
        setAuthCookie(res, token);
        return res.status(200).json({
          success: true,
          message: "Login Super-Admin Berhasil!",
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

    // Query ke admin_ormawa bersambung ke master_ormawa (termasuk token_version)
    const query = `
      SELECT a.id_admin, a.username, a.password_hash, a.id_ormawa, a.token_version, o.nama_ormawa 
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

      // Verifikasi kata sandi: utamakan bcrypt; jika akun masih legacy PBKDF2, verifikasi lalu migrasikan ke bcrypt
      let isPasswordMatch = false;
      let needsMigrationToBcrypt = false;

      if (isBcryptHash(row.password_hash)) {
        isPasswordMatch = bcrypt.compareSync(password, row.password_hash);
      } else {
        isPasswordMatch = verifyLegacyPbkdf2Password(password, row.password_hash);
        if (isPasswordMatch) {
          needsMigrationToBcrypt = true;
        }
      }

      if (!isPasswordMatch) {
        return res.status(401).json({ message: "Gagal login. Sandi yang dimasukkan salah." });
      }

      // Migrasi otomatis hash legacy PBKDF2 ke standar bcrypt saat berhasil login
      if (needsMigrationToBcrypt) {
        const upgradedHash = hashPassword(password);
        db.run(
          "UPDATE admin_ormawa SET password_hash = ? WHERE id_admin = ?",
          [upgradedHash, row.id_admin],
          (migErr) => {
            if (migErr) {
              console.error("Gagal memigrasikan hash password ke bcrypt:", migErr.message);
            } else {
              console.log(`Password hash akun '${row.username}' berhasil dimigrasikan ke bcrypt.`);
            }
          }
        );
      }

      const tokenVersion = typeof row.token_version === "number" ? row.token_version : 0;
      const token = generateToken(row.username, row.id_ormawa, tokenVersion);
      setAuthCookie(res, token);

      return res.status(200).json({
        success: true,
        message: "Login Admin Berhasil!",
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

// 4b. Cek Sesi Admin Aktif dari HttpOnly Cookie
export function dapatkanSesiAdmin(req: Request, res: Response) {
  const admin = (req as any).admin;
  return res.status(200).json({
    success: true,
    admin: {
      id: admin.id,
      username: admin.username,
      id_ormawa: admin.id_ormawa,
      nama_ormawa: admin.nama_ormawa
    }
  });
}

// 4c. Logout Admin & Cabut Token (Increment token_version + Hapus Cookie)
export function logoutAdmin(req: Request, res: Response) {
  try {
    const admin = (req as any).admin;

    if (admin.username === "superadmin") {
      const superConfig = getSuperadminConfig();
      saveSuperadminConfig({
        ...superConfig,
        token_version: superConfig.token_version + 1
      });
      clearAuthCookie(res);
      return res.status(200).json({
        success: true,
        message: "Logout Super Admin berhasil. Sesi sebelumnya telah dicabut."
      });
    }

    db.run(
      "UPDATE admin_ormawa SET token_version = token_version + 1 WHERE username = ?",
      [admin.username],
      (err) => {
        if (err) {
          console.error("Gagal mencabut token_version saat logout:", err.message);
        }
        clearAuthCookie(res);
        return res.status(200).json({
          success: true,
          message: "Logout berhasil. Sesi sebelumnya telah dicabut."
        });
      }
    );
  } catch (error) {
    console.error("Logout Admin error:", error);
    clearAuthCookie(res);
    return res.status(500).json({ message: "Terjadi kesalahan saat logout." });
  }
}

// 5. Ambil Semua Data Pendaftar (Terisolasi Tenant-Specific, TANPA menarik kolom berkas_ktm Base64 agar ringan)
export function dapatkanSemuaPendaftar(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;

    const query = `
      SELECT id_pendaftaran, nim, nama, jurusan, email, alasan, status_seleksi, kode_registrasi, created_at 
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

// 5b. Lazy-Load Berkas KTM Pendaftar (Terisolasi Tenant-Specific, Anti-IDOR)
export function dapatkanKtmPendaftar(req: Request, res: Response) {
  try {
    const { id_pendaftaran } = req.params;
    const adminOrmawaId = (req as any).admin.id_ormawa;

    const pendaftaranId = parseInt(id_pendaftaran, 10);
    if (isNaN(pendaftaranId)) {
      return res.status(400).json({ message: "ID Pendaftaran tidak valid." });
    }

    const query = `
      SELECT id_pendaftaran, nim, nama, berkas_ktm
      FROM pendaftaran
      WHERE id_pendaftaran = ? AND id_ormawa = ?
    `;

    db.get(query, [pendaftaranId, adminOrmawaId], (err, row: any) => {
      if (err) {
        console.error("Dapatkan KTM pendaftar error:", err.message);
        return res.status(500).json({ message: "Gagal memuat berkas KTM dari database." });
      }

      if (!row) {
        return res.status(404).json({ message: "Berkas KTM tidak ditemukan atau Anda tidak memiliki hak akses." });
      }

      return res.status(200).json({
        success: true,
        data: {
          id_pendaftaran: row.id_pendaftaran,
          nim: row.nim,
          nama: row.nama,
          berkas_ktm: row.berkas_ktm
        }
      });
    });
  } catch (error) {
    console.error("Get KTM error:", error);
    return res.status(500).json({ message: "Kesalahan server saat memuat berkas KTM." });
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

      db.get(studentQuery, [pendaftaranId, adminOrmawaId], async (errRow, row: any) => {
        if (errRow || !row) {
          console.error("Gagal mendapatkan rincian siswa untuk pengiriman email:", errRow?.message);
          return res.status(200).json({
            success: true,
            message: `Berhasil mengubah status seleksi pendaftar ID ${pendaftaranId} menjadi: ${status}, namun sistem gagal memuat metadata email.`,
            updatedId: pendaftaranId,
            newStatus: status
          });
        }

        // Kirim notifikasi surel (SMTP nyata via Nodemailer atau graceful fallback simulasi)
        const emailLog = await sendStatusUpdateEmail({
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
      SELECT kode_registrasi, nim, nama, jurusan, email, alasan, status_seleksi, created_at 
      FROM pendaftaran 
      WHERE id_ormawa = ?
      ORDER BY created_at ASC
    `;
    db.all(query, [adminOrmawaId], (err, rows: any[]) => {
      if (err) {
        console.error("Export CSV database query error:", err.message);
        return res.status(500).send("Gagal mengambil data pendaftaran untuk pengeksporan.");
      }

      // Header Kolom CSV (di-escape dan di-split dengan semicolon ";" agar Excel mendeteksi kolom secara terpisah)
      const headers = ["Kode Registrasi", "NIM", "Nama Mahasiswa", "Jurusan", "Email", "Alasan Bergabung", "Status Seleksi", "Tanggal Pendaftaran"];
      const escapedHeaders = headers.map(escapeCSVValue);
      const csvRows = [escapedHeaders.join(";")];

      for (const row of rows) {
        const fields = [
          escapeCSVValue(row.kode_registrasi || "-"),
          escapeCSVValue(row.nim),
          escapeCSVValue(row.nama),
          escapeCSVValue(row.jurusan),
          escapeCSVValue(row.email),
          escapeCSVValue(row.alasan),
          escapeCSVValue(row.status_seleksi),
          escapeCSVValue(row.created_at)
        ];
        csvRows.push(fields.join(";"));
      }

      // Gabungkan rekaman dengan Windows CRLF (\r\n) dan tambahkan UTF-8 BOM (\uFEFF)
      // agar Excel secara otomatis mendeteksi format kolom UTF-8 dalam berbagai regional settings (e.g. Indonesia)
      const csvContent = "\uFEFF" + csvRows.join("\r\n");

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

// 9b. Ambil Profil & Pengaturan Rekrutmen ORMAWA Milik Admin Aktif
export function dapatkanProfilOrmawaAdmin(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;
    if (!adminOrmawaId || adminOrmawaId === 0) {
      return res.status(403).json({ message: "Hanya Admin ORMAWA tenant yang dapat mengelola profil organisasi." });
    }

    const query = `
      SELECT 
        o.id_ormawa,
        o.nama_ormawa,
        o.deskripsi,
        o.visi_misi,
        o.syarat_pendaftaran,
        o.tgl_buka,
        o.tgl_tutup,
        o.kuota_pendaftar,
        o.is_open,
        COUNT(p.id_pendaftaran) AS jumlah_pendaftar
      FROM master_ormawa o
      LEFT JOIN pendaftaran p ON o.id_ormawa = p.id_ormawa
      WHERE o.id_ormawa = ?
      GROUP BY o.id_ormawa
    `;

    db.get(query, [adminOrmawaId], (err, row: any) => {
      if (err) {
        console.error("Gagal memuat profil ORMAWA admin:", err.message);
        return res.status(500).json({ message: "Gagal memuat profil organisasi." });
      }
      if (!row) {
        return res.status(404).json({ message: "Organisasi tidak ditemukan." });
      }

      const evalStatus = evaluateRecruitmentStatus(row, Number(row.jumlah_pendaftar || 0));
      return res.status(200).json({
        success: true,
        data: {
          id_ormawa: row.id_ormawa,
          nama_ormawa: row.nama_ormawa,
          deskripsi: row.deskripsi || "",
          visi_misi: row.visi_misi || "",
          syarat_pendaftaran: row.syarat_pendaftaran || "",
          tgl_buka: row.tgl_buka || "",
          tgl_tutup: row.tgl_tutup || "",
          kuota_pendaftar: evalStatus.kuota_pendaftar,
          is_open: evalStatus.is_open,
          jumlah_pendaftar: evalStatus.jumlah_pendaftar,
          sisa_kuota: evalStatus.sisa_kuota,
          bisa_daftar: evalStatus.bisa_daftar,
          status_pendaftaran: evalStatus.status_pendaftaran
        }
      });
    });
  } catch (error) {
    console.error("dapatkanProfilOrmawaAdmin error:", error);
    return res.status(500).json({ message: "Kesalahan server saat memuat profil organisasi." });
  }
}

// 9c. Perbarui Profil & Periode Rekrutmen ORMAWA Milik Admin Aktif (Terkunci Tenant)
export function updateProfilOrmawaAdmin(req: Request, res: Response) {
  try {
    const adminOrmawaId = (req as any).admin.id_ormawa;
    if (!adminOrmawaId || adminOrmawaId === 0) {
      return res.status(403).json({ message: "Hanya Admin ORMAWA tenant yang dapat mengubah profil organisasi." });
    }

    const { deskripsi, visi_misi, syarat_pendaftaran, tgl_buka, tgl_tutup, kuota_pendaftar, is_open } = req.body;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!tgl_buka || !datePattern.test(String(tgl_buka).trim())) {
      return res.status(400).json({ message: "Tanggal buka wajib berformat YYYY-MM-DD." });
    }
    if (!tgl_tutup || !datePattern.test(String(tgl_tutup).trim())) {
      return res.status(400).json({ message: "Tanggal tutup wajib berformat YYYY-MM-DD." });
    }

    const cleanTglBuka = String(tgl_buka).trim();
    const cleanTglTutup = String(tgl_tutup).trim();
    if (cleanTglTutup < cleanTglBuka) {
      return res.status(400).json({ message: "Tanggal tutup tidak boleh lebih awal dari tanggal buka." });
    }

    const parsedKuota = parseInt(String(kuota_pendaftar), 10);
    if (isNaN(parsedKuota) || parsedKuota < 1 || parsedKuota > 10000) {
      return res.status(400).json({ message: "Kuota pendaftar harus berupa angka antara 1 hingga 10.000." });
    }

    const normalizedIsOpen = is_open === true || is_open === 1 || is_open === "1" ? 1 : 0;
    const stripHtmlTags = (val: string) => val.replace(/<[^>]*>/g, "").trim();
    const cleanDeskripsi = stripHtmlTags(String(deskripsi || ""));
    const cleanVisiMisi = stripHtmlTags(String(visi_misi || ""));
    const cleanSyarat = stripHtmlTags(String(syarat_pendaftaran || ""));

    const updateQuery = `
      UPDATE master_ormawa
      SET
        deskripsi = ?,
        visi_misi = ?,
        syarat_pendaftaran = ?,
        tgl_buka = ?,
        tgl_tutup = ?,
        kuota_pendaftar = ?,
        is_open = ?
      WHERE id_ormawa = ?
    `;

    const stmt = db.prepare(updateQuery);
    stmt.run(
      [cleanDeskripsi, cleanVisiMisi, cleanSyarat, cleanTglBuka, cleanTglTutup, parsedKuota, normalizedIsOpen, adminOrmawaId],
      function (err) {
        if (err) {
          console.error("Gagal update profil ORMAWA:", err.message);
          return res.status(500).json({ message: "Gagal menyimpan perubahan profil organisasi." });
        }
        if (this.changes === 0) {
          return res.status(404).json({ message: "Organisasi tidak ditemukan." });
        }
        return res.status(200).json({
          success: true,
          message: "Profil organisasi dan pengaturan periode rekrutmen berhasil diperbarui!"
        });
      }
    );
    stmt.finalize();
  } catch (error) {
    console.error("updateProfilOrmawaAdmin error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan server saat memperbarui profil organisasi." });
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
      const superConfig = getSuperadminConfig();
      const isMatch = bcrypt.compareSync(passwordCurrent, superConfig.password_hash);
      if (!isMatch) {
        return res.status(400).json({ message: "Kata sandi saat ini salah." });
      }

      // Simpan sandi baru (bcrypt) + naikkan token_version untuk mencabut sesi lain
      const newHash = hashPassword(passwordNew);
      const nextVersion = superConfig.token_version + 1;
      saveSuperadminConfig({ password_hash: newHash, token_version: nextVersion });

      // Terbitkan cookie baru agar sesi perangkat ini tetap aktif sedangkan sesi lain dicabut
      const refreshedToken = generateToken("superadmin", 0, nextVersion);
      setAuthCookie(res, refreshedToken);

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
    const query = "SELECT password_hash, id_ormawa, token_version FROM admin_ormawa WHERE username = ?";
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
        if (isBcryptHash(row.password_hash)) {
          isMatch = bcrypt.compareSync(passwordCurrent, row.password_hash);
        } else {
          isMatch = verifyLegacyPbkdf2Password(passwordCurrent, row.password_hash);
        }

        if (!isMatch) {
          return res.status(400).json({ message: "Kata sandi saat ini salah." });
        }

        // Simpan sandi baru (bcrypt) dan naikkan token_version untuk mencabut sesi lama
        const newHash = hashPassword(passwordNew);
        const nextVersion = (typeof row.token_version === "number" ? row.token_version : 0) + 1;
        db.run(
          "UPDATE admin_ormawa SET password_hash = ?, token_version = ? WHERE username = ?",
          [newHash, nextVersion, adminUser],
          (errUpdate) => {
            try {
              if (errUpdate) {
                console.error("Gagal ganti sandi:", errUpdate.message);
                return res.status(500).json({ message: "Gagal memperbarui kata sandi baru di database." });
              }

              // Terbitkan cookie baru untuk sesi saat ini
              const refreshedToken = generateToken(adminUser, row.id_ormawa, nextVersion);
              setAuthCookie(res, refreshedToken);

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
          }
        );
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

          // Hash password baru menggunakan standar bcryptjs & naikkan token_version agar sesi lama dicabut
          const hash = hashPassword(passwordNew);

          db.run(
            "UPDATE admin_ormawa SET password_hash = ?, token_version = token_version + 1 WHERE id_admin = ?",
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
