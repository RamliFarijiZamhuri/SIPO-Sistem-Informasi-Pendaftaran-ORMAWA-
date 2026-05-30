import React, { useState, useEffect } from "react";
import { Search, Loader2, Hourglass, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { StatusSeleksi, Ormawa } from "../types.js";

// Respon pencarian status
interface StatusData {
  nim: string;
  nama: string;
  jurusan: string;
  status_seleksi: StatusSeleksi;
  created_at: string;
  nama_ormawa: string;
}

export default function CekStatus() {
  const [ormawaList, setOrmawaList] = useState<Ormawa[]>([]);
  const [selectedOrmawa, setSelectedOrmawa] = useState("");
  const [nimInput, setNimInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingOrmawas, setLoadingOrmawas] = useState(true);
  const [searchResult, setSearchResult] = useState<StatusData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  // Ambil daftar Organisasi (Master ORMAWA) saat load
  useEffect(() => {
    const fetchOrmawa = async () => {
      try {
        const response = await fetch("/api/ormawa");
        const result = await response.json();
        if (response.ok && result.success) {
          setOrmawaList(result.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat list ormawa:", err);
      } finally {
        setLoadingOrmawas(false);
      }
    };
    fetchOrmawa();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSearchResult(null);

    const cleanNim = nimInput.trim();
    const nimRegex = /^[0-9]{10}$/;
    if (!cleanNim || !nimRegex.test(cleanNim)) {
      setErrorMessage("NIM tidak valid! Harap masukkan tepat 10 digit angka saja.");
      return;
    }

    if (!selectedOrmawa) {
      setErrorMessage("Silakan pilih organisasi (ORMAWA) tujuan yang pernah Anda daftarkan.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/pendaftaran/status/${cleanNim}?id_ormawa=${selectedOrmawa}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal memperoleh status kelulusan.");
      }

      setSearchResult(result.data);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Data pendaftaran tidak ditemukan untuk kombinasi NIM & Organisasi pilihan Anda.");
    } finally {
      setLoading(false);
    }
  };

  const renderStatusCard = (data: StatusData) => {
    switch (data.status_seleksi) {
      case "Pending":
        return (
          <div className="flex flex-col gap-3 sm:gap-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 md:p-6 text-amber-900 shadow-3xs">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex h-10 sm:h-12 w-10 sm:w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600 shrink-0">
                <Hourglass className="h-5 sm:h-6 w-5 sm:w-6 animate-pulse" />
              </div>
              <div>
                <span className="text-2xs font-extrabold uppercase tracking-wider text-amber-700">Tujuan: {data.nama_ormawa}</span>
                <h3 className="text-xs sm:text-sm font-extrabold text-amber-800">Menunggu Verifikasi (Pending)</h3>
              </div>
            </div>
            <p className="text-2xs leading-relaxed text-amber-850">
              Halo <strong className="text-slate-800">{data.nama}</strong> ({data.nim}), berkas Anda di <strong className="text-emerald-700 font-bold">{data.nama_ormawa}</strong> sedang diperiksa oleh Admin Penilai. Mohon cek status secara dinamis nanti.
            </p>
            <div className="border-t border-amber-200/65 pt-3 text-2xs text-amber-700 flex flex-col gap-1">
              <span>Program Studi: <strong>{data.jurusan}</strong></span>
              <span>Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong></span>
            </div>
          </div>
        );

      case "Lolos":
        return (
          <div className="flex flex-col gap-3 sm:gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 md:p-6 text-emerald-900 shadow-3xs">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex h-10 sm:h-12 w-10 sm:w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 shrink-0">
                <CheckCircle2 className="h-5 sm:h-6 w-5 sm:w-6" />
              </div>
              <div>
                <span className="text-2xs font-extrabold uppercase tracking-wider text-emerald-700">Tujuan: {data.nama_ormawa}</span>
                <h3 className="text-xs sm:text-sm font-extrabold text-emerald-800">Dinyatakan LOLOS SELEKSI</h3>
              </div>
            </div>
            <p className="text-2xs leading-relaxed text-emerald-850">
              Selamat <strong className="text-slate-800">{data.nama}</strong> ({data.nim})! Anda telah dinyatakan <strong className="text-emerald-950 font-extrabold">Lolos Seleksi Administrasi</strong> pada organisasi <strong className="text-emerald-800 font-extrabold">{data.nama_ormawa}</strong>. Instruksi lebih lanjut akan segera dikomunikasikan panitia melalui surel Anda.
            </p>
            <div className="border-t border-emerald-200/65 pt-3 text-2xs text-emerald-750 flex flex-col gap-1">
              <span>Program Studi: <strong>{data.jurusan}</strong></span>
              <span>Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong></span>
            </div>
          </div>
        );

      case "Ditolak":
        return (
          <div className="flex flex-col gap-3 sm:gap-4 rounded-xl border border-red-200 bg-red-50/60 p-4 sm:p-5 md:p-6 text-red-900 shadow-3xs">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex h-10 sm:h-12 w-10 sm:w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 shrink-0">
                <XCircle className="h-5 sm:h-6 w-5 sm:w-6" />
              </div>
              <div>
                <span className="text-2xs font-extrabold uppercase tracking-wider text-red-700">Tujuan: {data.nama_ormawa}</span>
                <h3 className="text-xs sm:text-sm font-extrabold text-red-800">BELUM LOLOS SELEKSI</h3>
              </div>
            </div>
            <p className="text-2xs leading-relaxed text-red-850">
              Terima kasih atas partisipasi Anda, <strong className="text-slate-800">{data.nama}</strong> ({data.nim}). Hasil keputusan menilai pendaftaran Anda pada <strong className="text-slate-800">{data.nama_ormawa}</strong> saat ini <strong className="text-red-950 font-semibold">Belum Berhasil Lolos</strong>. Tetap semangat mengasah minat bakat di kesempatan berikutnya!
            </p>
            <div className="border-t border-red-200/65 pt-3 text-2xs text-red-700 flex flex-col gap-1">
              <span>Program Studi: <strong>{data.jurusan}</strong></span>
              <span>Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong></span>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="w-full mx-auto max-w-xl bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4 sm:gap-6 p-4 sm:p-6 md:p-8">
      
      {/* Header Bagian */}
      <div className="border-b border-slate-100 pb-3 sm:pb-4">
        <h2 className="text-lg sm:text-xl font-bold text-slate-800">Pengecekan Status Seleksi</h2>
        <p className="text-2xs sm:text-xs text-slate-500 mt-1.5 leading-relaxed">
          Gunakan Nomor Induk Mahasiswa 10 digit serta pilih organisasi tujuan yang Anda daftarkan untuk memeriksa status penerimaan Anda secara real-time.
        </p>
      </div>

      {/* Form Cek Status */}
      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:gap-4">
        {/* Dropdown Ormawa */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="select-ormawa-check" className="text-2xs sm:text-xs font-semibold text-slate-700">
            Pilih Organisasi (ORMAWA) Yang Anda Daftar:
          </label>
          {loadingOrmawas ? (
            <div className="flex items-center gap-2 text-2xs sm:text-xs font-semibold text-slate-500 py-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
              <span>Memuat organisasi...</span>
            </div>
          ) : (
            <select
              id="select-ormawa-check"
              required
              value={selectedOrmawa}
              onChange={(e) => setSelectedOrmawa(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-slate-700 bg-white outline-none transition focus:border-teal-500 font-sans cursor-pointer"
            >
              <option value="">-- PILIH ORGANISASI --</option>
              {ormawaList.map((orm) => (
                <option key={orm.id_ormawa} value={orm.id_ormawa}>
                  {orm.nama_ormawa}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Input NIM + Tombol Cari */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="input-nim-check" className="text-2xs sm:text-xs font-semibold text-slate-700">
            Nomor Induk Mahasiswa (NIM):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                id="input-nim-check"
                type="text"
                required
                maxLength={10}
                placeholder="Ketik 10 digit NIM..."
                value={nimInput}
                onChange={(e) => setNimInput(e.target.value.replace(/[^0-9]/g, ""))}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3 sm:pr-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-800 outline-none transition focus:border-teal-500"
              />
              <Search className="absolute left-3 sm:left-3.5 top-2.5 sm:top-3 h-4 w-4 text-slate-400" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-slate-900 px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:translate-y-[1px] disabled:bg-slate-400 flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Cari Status</span>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Tampilan Error Banner */}
      {errorMessage && (
        <div className="flex items-start gap-2 sm:gap-2.5 p-3 sm:p-3.5 rounded-xl bg-red-50 text-red-800 border border-red-200 text-2xs sm:text-xs">
          <AlertCircle className="h-4 sm:h-4.5 w-4 sm:w-4.5 shrink-0 text-red-600 mt-0.5" />
          <div>
            <span className="font-semibold block">Data Tidak Ditemukan</span>
            <p className="mt-0.5 text-opacity-95 text-2xs leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Tampilan Hasil Seleksi Kartu */}
      {searchResult && (
        <div className="mt-1 sm:mt-2 animate-fade-in text-2xs sm:text-xs">
          {renderStatusCard(searchResult)}
        </div>
      )}
    </div>
  );
}
