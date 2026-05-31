import { StatusSeleksi } from "../src/types.js";

interface EmailPayload {
  to: string;
  recipientName: string;
  ormawaName: string;
  status: StatusSeleksi;
}

export interface SentEmailLog {
  id: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
}

// In-memory array to store mock emails generated during server lifetime
export const mockEmailLogs: SentEmailLog[] = [];

/**
 * Simulates sending an email notification to a student when their status changes.
 * Consoles the email in a beautifully formatted box and stores it in memory.
 */
export function sendMockEmail(payload: EmailPayload): SentEmailLog {
  const { to, recipientName, ormawaName, status } = payload;
  const timestamp = new Date().toLocaleString("id-ID");
  const emailId = "mail_" + Math.random().toString(36).substring(2, 9);
  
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
    // Status 'Pending'
    subject = `🕒 Pembaruan Status Pendaftaran ${ormawaName}`;
    body = `Halo ${recipientName},

Menginfokan bahwa status kelulusan berkas pendaftaran Anda pada organisasi ${ormawaName} saat ini telah dikembalikan oleh Admin ke status: MENUNGGU VERIFIKASI (PENDING).

Dokumen dan formulir Anda saat ini sedang berada dalam masa pengkajian ulang (re-review) oleh panitia seleksi. Anda dapat memantau status kelulusan Anda secara real-time pada menu cek status di portal utama.

Hormat kami,
Panitia Seleksi ${ormawaName}`;
  }

  const logEntry: SentEmailLog = {
    id: emailId,
    to,
    subject,
    body,
    timestamp
  };

  // 1. Simpan ke log memory
  mockEmailLogs.push(logEntry);

  // 2. Tampilkan di terminal server dengan format ASCII super elegan
  console.log(`
┌──────────────────────────────────────────────────────────────┐
│  ✉️ [MOCK EMAIL SERVICE] SENDING OUTBOUND EMAIL ATTEMPTS     │
├──────────────────────────────────────────────────────────────┤
│  Message ID: ${emailId.padEnd(48, " ")}│
│  Timestamp:  ${timestamp.padEnd(48, " ")}│
│  Recipient:  ${to.padEnd(48, " ")}│
│  Student:    ${recipientName.padEnd(48, " ")}│
│  Subject:    ${subject.padEnd(48, " ")}│
├──────────────────────────────────────────────────────────────┤
│  BODY CONTENT:                                               │
│                                                              │
${body.split("\n").map(line => `│  ${line.padEnd(60, " ").substring(0, 60)}│`).join("\n")}
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  ✓ STATUS: SIMULATED SUCCESS (MOCK SMTP HANDLER OK)          │
└──────────────────────────────────────────────────────────────┘
`);

  return logEntry;
}
