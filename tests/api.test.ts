import fs from "fs";
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { Express } from "express";

const DUMMY_PNG_BASE64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

let app: Express;
let createAppFn: (options?: { attachGlobalErrorHandler?: boolean }) => Express;
let closeDatabaseFn: () => Promise<void>;

function extractAuthCookie(setCookieHeader: string | string[] | undefined): string {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const authCookie = cookies.find((c) => c.startsWith("sipo_admin_token="));
  return authCookie ? authCookie.split(";")[0] : "";
}

beforeAll(async () => {
  const dbModule = await import("../server/database.js");
  const serverModule = await import("../server.js");
  await dbModule.initializeDatabase();
  closeDatabaseFn = dbModule.closeDatabase;
  createAppFn = serverModule.createApp;
  app = createAppFn({ attachGlobalErrorHandler: true });
});

afterAll(async () => {
  if (closeDatabaseFn) {
    await closeDatabaseFn();
  }
  const dbPath = process.env.DB_PATH;
  const superPath = process.env.SUPERADMIN_CONFIG_PATH;
  for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`, superPath]) {
    if (file && fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
      } catch {
        // Abaikan jika file sudah terhapus oleh OS
      }
    }
  }
});

describe("A. Validasi Pendaftaran, Periode Rekrutmen, Kuota & Privasi Cek Status", () => {
  let bemPendaftarId = 0;
  let bemKodeRegistrasi = "";

  it("menolak pendaftaran jika NIM tidak tepat 10 digit angka", async () => {
    const resShort = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 1,
      nim: "12345",
      nama: "Budi Santoso",
      jurusan: "Teknik Informatika",
      email: "budi@kampus.ac.id",
      alasan: "Ingin belajar organisasi",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(resShort.status).toBe(400);

    const resAlpha = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 1,
      nim: "12345ABCDE",
      nama: "Budi Santoso",
      jurusan: "Teknik Informatika",
      email: "budi@kampus.ac.id",
      alasan: "Ingin belajar organisasi",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(resAlpha.status).toBe(400);
  });

  it("menerima pendaftaran valid, menghasilkan Kode Registrasi unik, dan mengirim notifikasi email", async () => {
    const res = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 1,
      nim: "2026010001",
      nama: "Siti Aminah",
      jurusan: "Teknik Informatika",
      email: "siti@kampus.ac.id",
      alasan: "Ingin berkontribusi di BEM Universitas",
      berkas_ktm: DUMMY_PNG_BASE64
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.kode_registrasi).toMatch(/^SIPO-[A-Z0-9]{6}$/);
    expect(res.body.data.emailSent).toBeDefined();
    expect(res.body.data.emailSent.mode).toBe("mock");
    expect(res.body.data.emailSent.body).toContain(res.body.data.kode_registrasi);

    bemPendaftarId = res.body.data.id_pendaftaran;
    bemKodeRegistrasi = res.body.data.kode_registrasi;
  });

  it("menolak duplikasi NIM pada ORMAWA yang sama (409), tetapi mengizinkan di ORMAWA berbeda (201)", async () => {
    const dupRes = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 1,
      nim: "2026010001",
      nama: "Siti Aminah",
      jurusan: "Teknik Informatika",
      email: "siti@kampus.ac.id",
      alasan: "Coba daftar ulang di BEM",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(dupRes.status).toBe(409);

    const otherOrmawaRes = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 2,
      nim: "2026010001",
      nama: "Siti Aminah",
      jurusan: "Teknik Informatika",
      email: "siti@kampus.ac.id",
      alasan: "Mendaftar juga di HMTI",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(otherOrmawaRes.status).toBe(201);
    expect(otherOrmawaRes.body.data.kode_registrasi).not.toBe(bemKodeRegistrasi);
  });

  it("mewajibkan kombinasi NIM + ORMAWA + Kode Registrasi pada halaman cek status", async () => {
    const noCode = await request(app).get("/api/pendaftaran/status/2026010001?id_ormawa=1");
    expect(noCode.status).toBe(400);

    const wrongCode = await request(app).get(
      "/api/pendaftaran/status/2026010001?id_ormawa=1&kode_registrasi=SIPO-ZZZZZZ"
    );
    expect(wrongCode.status).toBe(404);

    const validCheck = await request(app).get(
      `/api/pendaftaran/status/2026010001?id_ormawa=1&kode_registrasi=${bemKodeRegistrasi}`
    );
    expect(validCheck.status).toBe(200);
    expect(validCheck.body.data.nim).toBe("2026010001");
    expect(validCheck.body.data.status_seleksi).toBe("Pending");
  });

  it("memungkinkan mahasiswa melihat ulang Kode Registrasi melalui verifikasi ORMAWA + NIM + Email terdaftar", async () => {
    // Email tidak cocok wajib ditolak (404)
    const wrongEmail = await request(app).post("/api/pendaftaran/lupa-kode").send({
      id_ormawa: 1,
      nim: "2026010001",
      email: "bukan-siti@kampus.ac.id"
    });
    expect(wrongEmail.status).toBe(404);

    // Kombinasi ORMAWA + NIM + Email cocok mengembalikan kode registrasi asli
    const validRecover = await request(app).post("/api/pendaftaran/lupa-kode").send({
      id_ormawa: 1,
      nim: "2026010001",
      email: "SITI@KAMPUS.AC.ID"
    });
    expect(validRecover.status).toBe(200);
    expect(validRecover.body.success).toBe(true);
    expect(validRecover.body.data.kode_registrasi).toBe(bemKodeRegistrasi);
  });

  it("menolak pendaftaran saat periode tutup (is_open=0 / tanggal lewat) atau kuota penuh", async () => {
    // Login admin MAPALA (id_ormawa = 3)
    const loginMapala = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_mapala", password: "mapala123" });
    expect(loginMapala.status).toBe(200);
    const cookieMapala = extractAuthCookie(loginMapala.headers["set-cookie"]);

    // 1. Tutup manual (is_open = 0)
    const closeRes = await request(app)
      .put("/api/admin/ormawa/profil")
      .set("Cookie", cookieMapala)
      .send({
        deskripsi: "MAPALA",
        visi_misi: "Konservasi",
        syarat_pendaftaran: "KTM aktif",
        tgl_buka: "2026-01-01",
        tgl_tutup: "2027-12-31",
        kuota_pendaftar: 1,
        is_open: 0
      });
    expect(closeRes.status).toBe(200);

    const regClosed = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 3,
      nim: "2026030001",
      nama: "Andi",
      jurusan: "Biologi",
      email: "andi@kampus.ac.id",
      alasan: "Suka alam",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(regClosed.status).toBe(400);

    // 2. Periode kedaluwarsa (tgl_tutup di masa lalu)
    const pastRes = await request(app)
      .put("/api/admin/ormawa/profil")
      .set("Cookie", cookieMapala)
      .send({
        deskripsi: "MAPALA",
        visi_misi: "Konservasi",
        syarat_pendaftaran: "KTM aktif",
        tgl_buka: "2020-01-01",
        tgl_tutup: "2020-12-31",
        kuota_pendaftar: 1,
        is_open: 1
      });
    expect(pastRes.status).toBe(200);

    const regExpired = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 3,
      nim: "2026030001",
      nama: "Andi",
      jurusan: "Biologi",
      email: "andi@kampus.ac.id",
      alasan: "Suka alam",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(regExpired.status).toBe(400);

    // 3. Buka dengan kuota 1 -> pendaftar pertama diterima, pendaftar kedua ditolak (kuota penuh)
    const openQuotaOne = await request(app)
      .put("/api/admin/ormawa/profil")
      .set("Cookie", cookieMapala)
      .send({
        deskripsi: "MAPALA",
        visi_misi: "Konservasi",
        syarat_pendaftaran: "KTM aktif",
        tgl_buka: "2026-01-01",
        tgl_tutup: "2027-12-31",
        kuota_pendaftar: 1,
        is_open: 1
      });
    expect(openQuotaOne.status).toBe(200);

    const regFirst = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 3,
      nim: "2026030001",
      nama: "Andi Pertama",
      jurusan: "Biologi",
      email: "andi1@kampus.ac.id",
      alasan: "Suka alam",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(regFirst.status).toBe(201);

    const regFull = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 3,
      nim: "2026030002",
      nama: "Andi Kedua",
      jurusan: "Biologi",
      email: "andi2@kampus.ac.id",
      alasan: "Ingin ikut juga",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(regFull.status).toBe(400);
    expect(bemPendaftarId).toBeGreaterThan(0);
  });
});

describe("B. Isolasi Multi-Tenant (Anti-IDOR)", () => {
  let cookieBem = "";
  let cookieHmti = "";
  let bemOnlyApplicantId = 0;

  beforeAll(async () => {
    // Daftarkan 1 pendaftar khusus BEM (id_ormawa = 1)
    const reg = await request(app).post("/api/pendaftaran").send({
      id_ormawa: 1,
      nim: "2026990001",
      nama: "Target Isolasi BEM",
      jurusan: "Hukum",
      email: "isolasi@kampus.ac.id",
      alasan: "Khusus menguji isolasi tenant",
      berkas_ktm: DUMMY_PNG_BASE64
    });
    expect(reg.status).toBe(201);
    bemOnlyApplicantId = reg.body.data.id_pendaftaran;

    const loginBem = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_bem", password: "bem123" });
    expect(loginBem.status).toBe(200);
    cookieBem = extractAuthCookie(loginBem.headers["set-cookie"]);

    const loginHmti = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_himtif", password: "himtif123" });
    expect(loginHmti.status).toBe(200);
    cookieHmti = extractAuthCookie(loginHmti.headers["set-cookie"]);
  });

  it("GET /api/admin/pendaftar hanya mengembalikan tenant milik admin & menyembunyikan berkas_ktm Base64", async () => {
    const bemList = await request(app).get("/api/admin/pendaftar").set("Cookie", cookieBem);
    expect(bemList.status).toBe(200);
    const foundInBem = bemList.body.data.find((p: any) => p.id_pendaftaran === bemOnlyApplicantId);
    expect(foundInBem).toBeDefined();
    expect(foundInBem.berkas_ktm).toBeUndefined();

    const hmtiList = await request(app).get("/api/admin/pendaftar").set("Cookie", cookieHmti);
    expect(hmtiList.status).toBe(200);
    const foundInHmti = hmtiList.body.data.find((p: any) => p.id_pendaftaran === bemOnlyApplicantId);
    expect(foundInHmti).toBeUndefined();
  });

  it("Admin ORMAWA B (HMTI) mendapat 404 saat mencoba melihat KTM, mengubah status, atau menghapus pendaftar ORMAWA A (BEM)", async () => {
    // 1. Akses KTM milik BEM oleh Admin BEM -> 200
    const ownKtm = await request(app)
      .get(`/api/admin/pendaftar/${bemOnlyApplicantId}/ktm`)
      .set("Cookie", cookieBem);
    expect(ownKtm.status).toBe(200);
    expect(ownKtm.body.data.berkas_ktm).toBe(DUMMY_PNG_BASE64);

    // 2. Akses KTM milik BEM oleh Admin HMTI -> 404 (Anti-IDOR)
    const crossKtm = await request(app)
      .get(`/api/admin/pendaftar/${bemOnlyApplicantId}/ktm`)
      .set("Cookie", cookieHmti);
    expect(crossKtm.status).toBe(404);

    // 3. Ubah status pendaftar BEM oleh Admin HMTI -> 404 (Anti-IDOR)
    const crossStatus = await request(app)
      .patch(`/api/admin/pendaftar/${bemOnlyApplicantId}/status`)
      .set("Cookie", cookieHmti)
      .send({ status: "Lolos" });
    expect(crossStatus.status).toBe(404);

    // 4. Hapus pendaftar BEM oleh Admin HMTI -> 404 (Anti-IDOR)
    const crossDelete = await request(app)
      .delete(`/api/admin/pendaftar/${bemOnlyApplicantId}`)
      .set("Cookie", cookieHmti);
    expect(crossDelete.status).toBe(404);

    // 5. Pastikan Admin BEM sendiri masih bisa mengubah status & mengirim notifikasi email
    const ownStatus = await request(app)
      .patch(`/api/admin/pendaftar/${bemOnlyApplicantId}/status`)
      .set("Cookie", cookieBem)
      .send({ status: "Lolos" });
    expect(ownStatus.status).toBe(200);
    expect(ownStatus.body.emailSent).toBeDefined();
    expect(ownStatus.body.emailSent.to).toBe("isolasi@kampus.ac.id");
  });

  it("tiket Help Desk mahasiswa hanya tampil & bisa diperbarui oleh Admin ORMAWA tujuan (Anti-IDOR)", async () => {
    const createTicket = await request(app).post("/api/helpdesk").send({
      id_ormawa: 1,
      nim: "2026010002",
      nama: "Budi Santoso",
      kontak: "081234567890",
      pesan: "Saya lupa kode registrasi dan salah ketik alamat email saat mendaftar."
    });
    expect(createTicket.status).toBe(201);
    expect(createTicket.body.data.nomor_tiket).toMatch(/^HD-\d{4}$/);
    const ticketId = createTicket.body.data.id_ticket;

    // Admin BEM melihat tiket tersebut
    const bemTickets = await request(app).get("/api/admin/helpdesk").set("Cookie", cookieBem);
    expect(bemTickets.status).toBe(200);
    expect(bemTickets.body.data.some((t: any) => t.id_ticket === ticketId)).toBe(true);

    // Admin HIMTIF tidak boleh melihat maupun mengubah tiket milik BEM
    const hmtiTickets = await request(app).get("/api/admin/helpdesk").set("Cookie", cookieHmti);
    expect(hmtiTickets.status).toBe(200);
    expect(hmtiTickets.body.data.some((t: any) => t.id_ticket === ticketId)).toBe(false);

    const crossUpdate = await request(app)
      .patch(`/api/admin/helpdesk/${ticketId}`)
      .set("Cookie", cookieHmti)
      .send({ status: "Selesai", balasan_admin: "Coba ubah lintas tenant" });
    expect(crossUpdate.status).toBe(404);

    // Admin BEM dapat memperbarui status tiket menjadi Selesai
    const ownUpdate = await request(app)
      .patch(`/api/admin/helpdesk/${ticketId}`)
      .set("Cookie", cookieBem)
      .send({ status: "Selesai", balasan_admin: "Kode registrasi sudah dikirim via WhatsApp." });
    expect(ownUpdate.status).toBe(200);
    expect(ownUpdate.body.data.status).toBe("Selesai");
  });
});

describe("C. Autentikasi Cookie HttpOnly, Token Revocation & Rate Limiting", () => {
  it("menolak akses rute admin tanpa sesi (401) dan mencabut token lama setelah logout (401)", async () => {
    const unauth = await request(app).get("/api/admin/pendaftar");
    expect(unauth.status).toBe(401);

    const loginRes = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_bem", password: "bem123" });
    expect(loginRes.status).toBe(200);

    const rawSetCookie = String(loginRes.headers["set-cookie"] || "");
    expect(rawSetCookie.toLowerCase()).toContain("httponly");
    expect(rawSetCookie.toLowerCase()).toContain("samesite=lax");

    const cookie = extractAuthCookie(loginRes.headers["set-cookie"]);
    const meBefore = await request(app).get("/api/admin/me").set("Cookie", cookie);
    expect(meBefore.status).toBe(200);
    expect(meBefore.body.admin.username).toBe("admin_bem");

    const logoutRes = await request(app).post("/api/admin/logout").set("Cookie", cookie);
    expect(logoutRes.status).toBe(200);

    // Replay token lama pasca logout wajib ditolak karena token_version bertambah
    const meAfter = await request(app).get("/api/admin/me").set("Cookie", cookie);
    expect(meAfter.status).toBe(401);
  });

  it("mencabut sesi aktif admin ORMAWA seketika saat Super Admin mereset passwordnya", async () => {
    const loginHmti = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_himtif", password: "himtif123" });
    expect(loginHmti.status).toBe(200);
    const cookieHmti = extractAuthCookie(loginHmti.headers["set-cookie"]);

    const loginSuper = await request(app)
      .post("/api/admin/login")
      .send({ username: "superadmin", password: "superadmin123" });
    expect(loginSuper.status).toBe(200);
    const cookieSuper = extractAuthCookie(loginSuper.headers["set-cookie"]);

    const resetRes = await request(app)
      .post("/api/super/reset-password")
      .set("Cookie", cookieSuper)
      .send({ id_admin: 2, passwordNew: "himtif_baru_2026" });
    expect(resetRes.status).toBe(200);

    // Sesi lama admin_himtif harus langsung invalid (401)
    const hmtiAfterReset = await request(app).get("/api/admin/me").set("Cookie", cookieHmti);
    expect(hmtiAfterReset.status).toBe(401);

    // Login dengan sandi baru berhasil (200)
    const relogin = await request(app)
      .post("/api/admin/login")
      .send({ username: "admin_himtif", password: "himtif_baru_2026" });
    expect(relogin.status).toBe(200);
  });

  it("menerapkan strict rate limit (429 Too Many Requests) pada /api/admin/login setelah 10 percobaan", async () => {
    // Gunakan instance Express terpisah agar hitungan rate limit bersih tepat dari 0
    const rateLimitApp = createAppFn({ attachGlobalErrorHandler: true });

    for (let i = 1; i <= 10; i++) {
      const res = await request(rateLimitApp)
        .post("/api/admin/login")
        .send({ username: "admin_bem", password: "salah_password" });
      expect(res.status).toBe(401);
    }

    const blockedRes = await request(rateLimitApp)
      .post("/api/admin/login")
      .send({ username: "admin_bem", password: "salah_password" });
    expect(blockedRes.status).toBe(429);
  });
});
