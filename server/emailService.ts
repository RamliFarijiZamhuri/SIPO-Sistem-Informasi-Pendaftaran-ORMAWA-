import nodemailer, { Transporter } from "nodemailer";
import { StatusSeleksi } from "../src/types.js";

export interface StatusEmailPayload {
  to: string;
  recipientName: string;
  ormawaName: string;
  status: StatusSeleksi;
}

export interface RegistrationEmailPayload {
  to: string;
  recipientName: string;
  ormawaName: string;
  nim: string;
  kodeRegistrasi: string;
}

export interface SentEmailLog {
  id: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  mode: "smtp" | "mock";
}

// In-memory array to store email logs generated during server lifetime (untuk pratinjau/testing)
export const mockEmailLogs: SentEmailLog[] = [];

// Singleton transporter Nodemailer (dibuat sekali saja lalu di-reuse di seluruh siklus hidup server)
let cachedTransporter: Transporter | null | undefined = undefined;

function getSmtpTransporter(): Transporter | null {
  if (cachedTransporter !== undefined) {
    return cachedTransporter;
  }

  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim() || "587";
  const port = parseInt(portRaw, 10);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  // Jika kredensial SMTP belum dikonfigurasi pada .env, lakukan graceful fallback ke mode simulasi
  if (!host || !user || !pass) {
    cachedTransporter = null;
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port: isNaN(port) ? 587 : port,
    secure: port === 465,
    auth: {
      user,
      pass
    }
  });

  return cachedTransporter;
}

export function resetEmailTransporterCache(): void {
  cachedTransporter = undefined;
}

function logSimulatedEmailToConsole(entry: SentEmailLog, recipientName: string) {
  if (process.env.NODE_ENV === "test") return;

  console.log(`
┌──────────────────────────────────────────────────────────────┐
│  ✉️ [MOCK EMAIL SERVICE] SIMULATED OUTBOUND EMAIL            │
├──────────────────────────────────────────────────────────────┤
│  Message ID: ${entry.id.padEnd(48, " ")}│
│  Timestamp:  ${entry.timestamp.padEnd(48, " ")}│
│  Recipient:  ${entry.to.padEnd(48, " ")}│
│  Student:    ${recipientName.padEnd(48, " ")}│
│  Subject:    ${entry.subject.slice(0, 48).padEnd(48, " ")}│
├──────────────────────────────────────────────────────────────┤
│  BODY CONTENT:                                               │
│                                                              │
${entry.body.split("\n").map((line) => `│  ${line.padEnd(60, " ").substring(0, 60)}│`).join("\n")}
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  ✓ STATUS: SIMULATED SUCCESS (SMTP FALLBACK MODE)            │
└──────────────────────────────────────────────────────────────┘
`);
}

async function dispatchEmail(params: {
  to: string;
  recipientName: string;
  subject: string;
  body: string;
}): Promise<SentEmailLog> {
  const { to, recipientName, subject, body } = params;
  const timestamp = new Date().toLocaleString("id-ID");
  const fallbackId = "mail_" + Math.random().toString(36).substring(2, 9);
  const transporter = getSmtpTransporter();

  if (transporter) {
    try {
      const fromAddress = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || "no-reply@sipo-kampus.ac.id";
      const info = await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        text: body
      });

      const smtpEntry: SentEmailLog = {
        id: info.messageId || fallbackId,
        to,
        subject,
        body,
        timestamp,
        mode: "smtp"
      };
      mockEmailLogs.push(smtpEntry);
      return smtpEntry;
    } catch (smtpError: any) {
      console.error("[EMAIL SERVICE] Pengiriman SMTP gagal, beralih ke mode simulasi:", smtpError?.message || smtpError);
    }
  }

  // Graceful fallback ke mode simulasi lokal
  const mockEntry: SentEmailLog = {
    id: fallbackId,
    to,
    subject,
    body,
    timestamp,
    mode: "mock"
  };
  mockEmailLogs.push(mockEntry);
  logSimulatedEmailToConsole(mockEntry, recipientName);
  return mockEntry;
}

/**
 * Mengirim email konfirmasi pendaftaran berhasil beserta Kode Registrasi Unik.
 */
export async function sendRegistrationConfirmationEmail(payload: RegistrationEmailPayload): Promise<SentEmailLog> {
  const { to, recipientName, ormawaName, nim, kodeRegistrasi } = payload;

  const subject = `✅ Bukti Pendaftaran ${ormawaName} — Kode Registrasi: ${kodeRegistrasi}`;
  const body = `Halo ${recipientName},

Terima kasih telah mendaftar sebagai calon anggota baru ${ormawaName} melalui Portal SIPO.

Berikut rincian pendaftaran Anda:
- NIM             : ${nim}
- Organisasi      : ${ormawaName}
- Kode Registrasi : ${kodeRegistrasi}
- Status Saat Ini : Menunggu Verifikasi (Pending)

PENTING: Harap simpan Kode Registrasi (${kodeRegistrasi}) ini dengan aman. Kode tersebut wajib digunakan bersama NIM Anda pada halaman "Cek Status" untuk melihat hasil seleksi secara privat.

Salam hangat,
Panitia Seleksi ${ormawaName}`;

  return dispatchEmail({ to, recipientName, subject, body });
}

/**
 * Mengirim email notifikasi saat Admin mengubah status seleksi pendaftar.
 */
export async function sendStatusUpdateEmail(payload: StatusEmailPayload): Promise<SentEmailLog> {
  const { to, recipientName, ormawaName, status } = payload;

  let subject = "";
  let body = "";

  if (status === "Lolos") {
    subject = `🎉 Selamat! Hasil Seleksi Anggota Baru ${ormawaName}`;
    body = `Halo ${recipientName},

Selamat! Pengurus ${ormawaName} dengan gembira mengumumkan bahwa hasil peninjauan dokumen administrasi Anda dinyatakan: LOLOS SELEKSI.

Selamat bergabung menjadi bagian dari keluarga besar ${ormawaName}!
Langkah dan instruksi berikutnya berupa jadwal wawancara, kumpul perdana, atau pengenalan divisi akan segera kami kirimkan kembali ke alamat surel Anda (${to}). Mohon pantau kotak masuk Anda secara berkala.

Salam hangat & Perjuangan,
Panitia Seleksi ${ormawaName}`;
  } else if (status === "Ditolak") {
    subject = `📢 Pengumuman Hasil Seleksi Administrasi ${ormawaName}`;
    body = `Halo ${recipientName},

Kami menyampaikan terima kasih yang sebesar-besarnya atas minat dan partisipasi aktif Anda dalam mendaftar sebagai calon anggota baru ${ormawaName}.

Setelah melakukan evaluasi dan peninjauan menyeluruh terhadap berkas pendaftaran Anda, dengan sangat menyesal kami mengabarkan bahwa saat ini Anda BELUM BERHASIL LOLOS ke tahapan seleksi berikutnya.

Keputusan seleksi administrasi ini bersifat mutlak. Penyeleksian didasarkan pada proporsi kuota dan kecocokan profil berkas tahun ini. Jangan berkecil hati, jadikan proses ini sebagai pengalaman berharga dan tetaplah semangat mengasah minat bakat Anda di berbagai organisasi kampus lainnya!

Hormat kami,
Panitia Seleksi ${ormawaName}`;
  } else {
    subject = `🕒 Pembaruan Status Pendaftaran ${ormawaName}`;
    body = `Halo ${recipientName},

Menginfokan bahwa status kelulusan berkas pendaftaran Anda pada organisasi ${ormawaName} saat ini telah dikembalikan oleh Admin ke status: MENUNGGU VERIFIKASI (PENDING).

Dokumen dan formulir Anda saat ini sedang berada dalam masa pengkajian ulang (re-review) oleh panitia seleksi. Anda dapat memantau status kelulusan Anda secara real-time pada menu cek status di portal utama.

Hormat kami,
Panitia Seleksi ${ormawaName}`;
  }

  return dispatchEmail({ to, recipientName, subject, body });
}

// Alias kompatibilitas ke belakang
export const sendMockEmail = sendStatusUpdateEmail;
