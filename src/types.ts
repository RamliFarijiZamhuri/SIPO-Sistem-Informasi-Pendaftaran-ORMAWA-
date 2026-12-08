// Definisi tipe data global untuk aplikasi Sistem Pendaftaran Ormawa (Versi 1.1)

export type StatusSeleksi = "Pending" | "Lolos" | "Ditolak";
export type StatusPendaftaranOrmawa = "Dibuka" | "Ditutup" | "Belum Dibuka" | "Sudah Berakhir" | "Kuota Penuh";

export interface Ormawa {
  id_ormawa: number;
  nama_ormawa: string;
  deskripsi: string;
  visi_misi: string;
  syarat_pendaftaran: string;
  tgl_buka: string;
  tgl_tutup: string;
  kuota_pendaftar: number;
  is_open: number;
  jumlah_pendaftar: number;
  sisa_kuota: number;
  bisa_daftar: boolean;
  status_pendaftaran: StatusPendaftaranOrmawa;
}

export interface Pendaftar {
  id_pendaftaran: number;
  kode_registrasi?: string;
  nim: string;
  nama: string;
  jurusan: string;
  email: string;
  alasan: string;
  berkas_ktm?: string; // Lazy-loaded via GET /api/admin/pendaftar/:id_pendaftaran/ktm
  status_seleksi: StatusSeleksi;
  id_ormawa?: number;
  created_at: string;
}

export interface Admin {
  id: number;
  username: string;
  id_ormawa: number;
  nama_ormawa: string;
}

export interface PendaftaranInput {
  id_ormawa: string;
  nim: string;
  nama: string;
  jurusan: string;
  email: string;
  alasan: string;
  berkas_ktm: string; // Base64 data string
}

export type StatusHelpdesk = "Terbuka" | "Selesai";

export interface HelpdeskTicket {
  id_ticket: number;
  id_ormawa: number;
  nim: string;
  nama: string;
  kontak: string;
  pesan: string;
  status: StatusHelpdesk;
  balasan_admin: string;
  created_at: string;
  updated_at: string;
}
