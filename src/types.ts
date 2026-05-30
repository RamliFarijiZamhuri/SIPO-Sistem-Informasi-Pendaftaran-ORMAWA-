// Definisi tipe data global untuk aplikasi Sistem Pendaftaran Ormawa (Versi 1.1)

export type StatusSeleksi = "Pending" | "Lolos" | "Ditolak";

export interface Ormawa {
  id_ormawa: number;
  nama_ormawa: string;
  deskripsi: string;
}

export interface Pendaftar {
  id_pendaftaran: number;
  nim: string;
  nama: string;
  jurusan: string;
  email: string;
  alasan: string;
  berkas_ktm: string; // Base64 representation of KTM file upload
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
