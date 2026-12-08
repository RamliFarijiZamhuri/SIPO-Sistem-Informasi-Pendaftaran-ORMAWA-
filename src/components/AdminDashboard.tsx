import React, { useState, useEffect } from "react";
import { Download, Search, CheckCircle, XCircle, AlertCircle, Eye, RefreshCw, Layers, ShieldCheck, Trash2, History, Mail, Loader2, SlidersHorizontal, Save, LogOut } from "lucide-react";
import { Pendaftar, StatusSeleksi, Ormawa } from "../types.js";
import Swal from "sweetalert2";

interface AdminDashboardProps {
  adminUsername: string;
  adminNamaOrmawa: string;
  onLogout: () => void;
}

interface SelectedKtmState {
  id_pendaftaran: number;
  nim: string;
  nama: string;
  payload: string | null;
  loading: boolean;
  error: string;
}

export default function AdminDashboard({ adminUsername, adminNamaOrmawa, onLogout }: AdminDashboardProps) {
  const [pendaftarList, setPendaftarList] = useState<Pendaftar[]>([]);
  const [filteredList, setFilteredList] = useState<Pendaftar[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ status: "idle" | "success" | "error"; message: string }>({
    status: "idle",
    message: ""
  });

  // State filtering dan pencarian
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // State Modal Peninjauan KTM Berkas (Lazy-loaded dari endpoint terpisah)
  const [selectedKtm, setSelectedKtm] = useState<SelectedKtmState | null>(null);

  // State Audit Logs Keamanan baru
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [dashboardSubTab, setDashboardSubTab] = useState<"pendaftar" | "profil" | "audit">("pendaftar");

  // State Profil & Pengaturan Rekrutmen ORMAWA
  const [ormawaProfile, setOrmawaProfile] = useState<Ormawa | null>(null);
  const [profileDeskripsi, setProfileDeskripsi] = useState("");
  const [profileVisiMisi, setProfileVisiMisi] = useState("");
  const [profileSyarat, setProfileSyarat] = useState("");
  const [profileTglBuka, setProfileTglBuka] = useState("");
  const [profileTglTutup, setProfileTglTutup] = useState("");
  const [profileKuota, setProfileKuota] = useState("50");
  const [profileIsOpen, setProfileIsOpen] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);

  // State Modal Notifikasi Email Terkirim (SMTP / Simulation)
  const [sentEmailPreview, setSentEmailPreview] = useState<{ id: string; to: string; subject: string; body: string; timestamp: string; mode?: "smtp" | "mock" } | null>(null);

  // Ambil Profil & Periode Rekrutmen ORMAWA milik admin aktif
  const fetchOrmawaProfile = async () => {
    try {
      const response = await fetch("/api/admin/ormawa/profil", {
        credentials: "include"
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
      const result = await response.json();
      if (response.ok && result.data) {
        const p: Ormawa = result.data;
        setOrmawaProfile(p);
        setProfileDeskripsi(p.deskripsi || "");
        setProfileVisiMisi(p.visi_misi || "");
        setProfileSyarat(p.syarat_pendaftaran || "");
        setProfileTglBuka(p.tgl_buka || "");
        setProfileTglTutup(p.tgl_tutup || "");
        setProfileKuota(String(p.kuota_pendaftar ?? 50));
        setProfileIsOpen(Number(p.is_open ?? 1) === 1);
      }
    } catch (err) {
      console.error("Gagal memuat profil ORMAWA:", err);
    }
  };

  // Simpan perubahan Profil, Periode Rekrutmen, dan Kuota ORMAWA
  const handleSaveOrmawaProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setFeedback({ status: "idle", message: "" });
    try {
      const response = await fetch("/api/admin/ormawa/profil", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          deskripsi: profileDeskripsi,
          visi_misi: profileVisiMisi,
          syarat_pendaftaran: profileSyarat,
          tgl_buka: profileTglBuka,
          tgl_tutup: profileTglTutup,
          kuota_pendaftar: parseInt(profileKuota, 10),
          is_open: profileIsOpen ? 1 : 0
        })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Gagal memperbarui profil organisasi.");
      }

      Swal.fire({
        title: "Profil Diperbarui!",
        text: result.message || "Profil dan jadwal rekrutmen ORMAWA berhasil disimpan.",
        icon: "success",
        confirmButtonColor: "#14b8a6"
      });

      setFeedback({
        status: "success",
        message: result.message || "Profil organisasi berhasil diperbarui."
      });
      fetchOrmawaProfile();
      fetchAuditLogs();
    } catch (err: any) {
      console.error("Gagal update profil:", err);
      Swal.fire({
        title: "Gagal Menyimpan",
        text: err.message || "Terjadi kesalahan saat memperbarui profil.",
        icon: "error",
        confirmButtonColor: "#ef4444"
      });
      setFeedback({
        status: "error",
        message: err.message || "Gagal memperbarui profil organisasi."
      });
    } finally {
      setProfileSaving(false);
    }
  };

  // Ambil Data Audit Log Keamanan dari Server (HttpOnly Cookie, Otomatis Penyaringan Khusus Ormawa)
  const fetchAuditLogs = async () => {
    try {
      const response = await fetch("/api/admin/audit-logs", {
        credentials: "include"
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
      const result = await response.json();
      if (response.ok) {
        setAuditLogs(result.data || []);
      }
    } catch (err) {
      console.error("Gagal memuat log audit:", err);
    }
  };

  // Ambil Data Seluruh Pendaftar dari Server API (Ringan tanpa kolom Base64 KTM)
  const fetchData = async () => {
    setLoading(true);
    setFeedback({ status: "idle", message: "" });
    try {
      const response = await fetch("/api/admin/pendaftar", {
        credentials: "include"
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menarik data pendaftar.");
      }

      setPendaftarList(result.data || []);
      setFilteredList(result.data || []);
    } catch (err: any) {
      console.error(err);
      setFeedback({
        status: "error",
        message: err.message || "Gagal memperoleh sinkronisasi data dari database."
      });
    } finally {
      setLoading(false);
    }
  };

  // Lazy-load berkas KTM hanya saat admin membuka modal pratinjau
  const handleOpenKtm = async (item: Pendaftar) => {
    setSelectedKtm({
      id_pendaftaran: item.id_pendaftaran,
      nim: item.nim,
      nama: item.nama,
      payload: null,
      loading: true,
      error: ""
    });

    try {
      const response = await fetch(`/api/admin/pendaftar/${item.id_pendaftaran}/ktm`, {
        credentials: "include"
      });

      if (response.status === 401) {
        setSelectedKtm(null);
        onLogout();
        return;
      }

      const result = await response.json();
      if (!response.ok || !result.data?.berkas_ktm) {
        throw new Error(result.message || "Gagal memuat berkas KTM dari server.");
      }

      setSelectedKtm({
        id_pendaftaran: item.id_pendaftaran,
        nim: item.nim,
        nama: item.nama,
        payload: result.data.berkas_ktm,
        loading: false,
        error: ""
      });
    } catch (err: any) {
      console.error("Gagal mengambil KTM:", err);
      setSelectedKtm({
        id_pendaftaran: item.id_pendaftaran,
        nim: item.nim,
        nama: item.nama,
        payload: null,
        loading: false,
        error: err.message || "Gagal memuat berkas KTM."
      });
    }
  };

  useEffect(() => {
    fetchData();
    fetchAuditLogs();
    fetchOrmawaProfile();
  }, [adminUsername]);

  // Efek Samping untuk Pencarian dan Penyaringan Dinamis di Client
  useEffect(() => {
    let result = [...pendaftarList];

    // Filter berdasarkan Teks Pencarian (NIM / Nama / Jurusan)
    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.nim.includes(term) ||
          item.nama.toLowerCase().includes(term) ||
          item.jurusan.toLowerCase().includes(term)
      );
    }

    // Filter berdasarkan Status
    if (statusFilter !== "All") {
      result = result.filter((item) => item.status_seleksi === statusFilter);
    }

    setFilteredList(result);
  }, [searchTerm, statusFilter, pendaftarList]);

  // AJAX Fast call untuk mengubah status seleksi pendaftar (terkunci per ormawa)
  const handleUpdateStatus = async (idPendaftaran: number, newStatus: StatusSeleksi) => {
    try {
      const response = await fetch(`/api/admin/pendaftar/${idPendaftaran}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengubah status.");
      }

      // Pembaruan state lokal secara instan tanpa refresh total halaman
      setPendaftarList((prev) =>
        prev.map((item) =>
          item.id_pendaftaran === idPendaftaran ? { ...item, status_seleksi: newStatus } : item
        )
      );

      // SweetAlert2 Toast for status update
      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3500,
        timerProgressBar: true,
      });
      Toast.fire({
        icon: 'success',
        title: `Pendaftar #${idPendaftaran} diupdate menjadi [${newStatus}]`
      });

      setFeedback({
        status: "success",
        message: result.message || `Status seleksi pendaftaran ID ${idPendaftaran} berhasil diperbarui menjadi ${newStatus}.`
      });

      // Jika server membalas dengan info email terkirim, tampilkan live preview surel simulasi nya
      if (result.emailSent) {
        setSentEmailPreview(result.emailSent);
      }

      // Segarkan log audit sehabis aksi sukses
      fetchAuditLogs();

    } catch (err: any) {
      console.error(err);
      setFeedback({
        status: "error",
        message: err.message || "Gagal melakukan update status seleksi."
      });
    }
  };

  // Aksi menghapus pendaftar mahasiswa secara permanen (terkunci per ormawa)
  const handleDeletePendaftar = async (idPendaftaran: number) => {
    Swal.fire({
      title: "Hapus Pendaftar?",
      text: `Apakah Anda yakin ingin menghapus pendaftaran ID #${idPendaftaran} secara permanen? Tindakan ini tidak bisa dibatalkan dan tercatat di Log Audit.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444", // Merah
      cancelButtonColor: "#64748b", // Abu-abu slate
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true
    }).then(async (swalResult) => {
      if (swalResult.isConfirmed) {
        try {
          const response = await fetch(`/api/admin/pendaftar/${idPendaftaran}`, {
            method: "DELETE",
            credentials: "include"
          });

          if (response.status === 401) {
            onLogout();
            return;
          }

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.message || "Gagal menghapus pendaftar.");
          }

          setPendaftarList((prev) => prev.filter((item) => item.id_pendaftaran !== idPendaftaran));
          
          Swal.fire({
            title: "Berhasil!",
            text: `Data pendaftaran ID #${idPendaftaran} berhasil dihapus secara permanen.`,
            icon: "success",
            confirmButtonColor: "#14b8a6"
          });

          setFeedback({
            status: "success",
            message: `Pendaftaran ID ${idPendaftaran} berhasil dihapus secara permanen.`
          });

          // Segarkan log audit sehabis aksi sukses
          fetchAuditLogs();

        } catch (err: any) {
          console.error(err);
          Swal.fire({
            title: "Gagal Menghapus",
            text: err.message || "Gagal menghapus pendaftar mahasiswa.",
            icon: "error",
            confirmButtonColor: "#ef4444"
          });
          setFeedback({
            status: "error",
            message: err.message || "Gagal menghapus pendaftar."
          });
        }
      }
    });
  };

  // Fitur Ekspor Data ke berkas CSV yang di filter otomatis per ORMAWA yang sedang login
  const handleExportCSV = async () => {
    try {
      const response = await fetch("/api/admin/pendaftar/export/csv", {
        credentials: "include"
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Gagal mengunduh file ekspor CSV dari server.");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.setAttribute("download", `pendaftar_${adminNamaOrmawa.toLowerCase().replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      
      setFeedback({
        status: "success",
        message: `Data pendaftaran ${adminNamaOrmawa} berhasil diekspor!`
      });
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Kesalahan mendownload ekspor CSV.");
    }
  };

  // Ringkasan Data Statistik (Dihitung per ORMAWA saat ini)
  const stats = pendaftarList.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.status_seleksi === "Pending") acc.pending += 1;
      if (item.status_seleksi === "Lolos") acc.lolos += 1;
      if (item.status_seleksi === "Ditolak") acc.ditolak += 1;
      return acc;
    },
    { total: 0, pending: 0, lolos: 0, ditolak: 0 }
  );

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto animate-fade-in text-xs">
      
      {/* Header Dashboard & Infobar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-800">
              Panel Administrator / <span className="text-emerald-600">{adminNamaOrmawa}</span>
            </h2>
          </div>
          <p className="text-2xs text-slate-500 mt-1">
            Status login: <strong className="text-slate-800">{adminUsername}</strong> • Anda saat ini mengelola data pendaftar yang masuk terisolasi khusus untuk <strong>{adminNamaOrmawa}</strong>.
          </p>
        </div>

        {/* Tombol Segarkan & Eksport */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading && "animate-spin"}`} />
            <span>Segarkan Data</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-lg bg-teal-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-teal-400 active:translate-y-[1px] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor CSV {adminNamaOrmawa}</span>
          </button>
        </div>
      </div>

      {/* Kartu Ringkasan Statistik */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {/* Total Terdaftar */}
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Total Pendaftar {adminNamaOrmawa}</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-slate-800">{stats.total}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-3xs font-bold text-slate-600">Siswa</span>
          </div>
        </div>

        {/* Pending */}
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Status Pending</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-amber-600">{stats.pending}</span>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-3xs font-bold text-amber-700">Antrean</span>
          </div>
        </div>

        {/* Lolos */}
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Diterima (Lolos)</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-emerald-600">{stats.lolos}</span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-3xs font-bold text-emerald-700">Lolos</span>
          </div>
        </div>

        {/* Ditolak */}
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Ditolak</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-red-600">{stats.ditolak}</span>
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-3xs font-bold text-red-700">Batal</span>
          </div>
        </div>
      </div>

      {/* Operasional Box Feedback */}
      {feedback.status !== "idle" && (
        <div 
          className={`flex items-start gap-3 p-3.5 rounded-xl text-xs border ${
            feedback.status === "success" 
              ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.status === "success" ? (
            <CheckCircle className="h-4.5 w-4.5 text-emerald-600 mt-0.5" />
          ) : (
            <AlertCircle className="h-4.5 w-4.5 text-red-600 mt-0.5" />
          )}
          <p>{feedback.message}</p>
        </div>
      )}

      {/* Sub-tab navigator */}
      <div className="flex flex-wrap border-b border-slate-100 pb-px gap-2">
        <button
          onClick={() => setDashboardSubTab("pendaftar")}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold transition border-b-2 cursor-pointer ${
            dashboardSubTab === "pendaftar"
              ? "border-emerald-500 text-slate-800"
              : "border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-250"
          }`}
        >
          <Layers className="h-4 w-4 text-emerald-600" />
          <span>Daftar Calon Anggota ({pendaftarList.length})</span>
        </button>
        <button
          onClick={() => {
            setDashboardSubTab("profil");
            fetchOrmawaProfile();
          }}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold transition border-b-2 cursor-pointer ${
            dashboardSubTab === "profil"
              ? "border-emerald-500 text-slate-800"
              : "border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-250"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
          <span>Profil &amp; Rekrutmen</span>
        </button>
        <button
          onClick={() => {
            setDashboardSubTab("audit");
            fetchAuditLogs();
          }}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold transition border-b-2 cursor-pointer ${
            dashboardSubTab === "audit"
              ? "border-emerald-500 text-slate-800"
              : "border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-250"
          }`}
        >
          <History className="h-4 w-4 text-emerald-600" />
          <span>Log Audit Keamanan ({auditLogs.length})</span>
        </button>
      </div>

      {dashboardSubTab === "profil" ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                Pengaturan Profil &amp; Periode Rekrutmen ({adminNamaOrmawa})
              </h3>
              <p className="text-2xs text-slate-500 mt-0.5">
                Perubahan yang disimpan di sini akan langsung tampil pada Katalog ORMAWA dan divalidasi otomatis saat mahasiswa mendaftar.
              </p>
            </div>
            {ormawaProfile && (
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-extrabold border ${
                ormawaProfile.bisa_daftar
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                Status Publik: {ormawaProfile.status_pendaftaran} (Sisa {ormawaProfile.sisa_kuota}/{ormawaProfile.kuota_pendaftar})
              </span>
            )}
          </div>

          <form onSubmit={handleSaveOrmawaProfile} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-tgl-buka" className="text-2xs font-bold text-slate-700 uppercase">
                  Tanggal Buka Rekrutmen <span className="text-red-500">*</span>
                </label>
                <input
                  id="prof-tgl-buka"
                  type="date"
                  required
                  value={profileTglBuka}
                  onChange={(e) => setProfileTglBuka(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-tgl-tutup" className="text-2xs font-bold text-slate-700 uppercase">
                  Tanggal Tutup Rekrutmen <span className="text-red-500">*</span>
                </label>
                <input
                  id="prof-tgl-tutup"
                  type="date"
                  required
                  value={profileTglTutup}
                  onChange={(e) => setProfileTglTutup(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-kuota" className="text-2xs font-bold text-slate-700 uppercase">
                  Kuota Maksimal Pendaftar <span className="text-red-500">*</span>
                </label>
                <input
                  id="prof-kuota"
                  type="number"
                  min={1}
                  max={10000}
                  required
                  value={profileKuota}
                  onChange={(e) => setProfileKuota(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Status Pendaftaran Aktif</span>
                <span className="text-2xs text-slate-500">
                  Nonaktifkan jika ingin menutup pendaftaran sementara secara manual di luar jadwal tanggal.
                </span>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profileIsOpen}
                  onChange={(e) => setProfileIsOpen(e.target.checked)}
                  className="h-4 w-4 accent-teal-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700">
                  {profileIsOpen ? "Dibuka" : "Ditutup"}
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="prof-deskripsi" className="text-2xs font-bold text-slate-700 uppercase">
                Deskripsi Organisasi
              </label>
              <textarea
                id="prof-deskripsi"
                rows={3}
                value={profileDeskripsi}
                onChange={(e) => setProfileDeskripsi(e.target.value)}
                placeholder="Gambaran singkat tentang organisasi Anda..."
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 resize-y"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="prof-visi-misi" className="text-2xs font-bold text-slate-700 uppercase">
                Visi &amp; Misi
              </label>
              <textarea
                id="prof-visi-misi"
                rows={3}
                value={profileVisiMisi}
                onChange={(e) => setProfileVisiMisi(e.target.value)}
                placeholder="Tuliskan visi dan misi utama organisasi..."
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 resize-y"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="prof-syarat" className="text-2xs font-bold text-slate-700 uppercase">
                Syarat Pendaftaran
              </label>
              <textarea
                id="prof-syarat"
                rows={3}
                value={profileSyarat}
                onChange={(e) => setProfileSyarat(e.target.value)}
                placeholder="Contoh: Mahasiswa aktif minimal semester 2, melampirkan KTM aktif..."
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 resize-y"
              />
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-teal-400 shadow hover:bg-slate-800 disabled:bg-slate-400 transition cursor-pointer"
              >
                {profileSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Profil &amp; Jadwal</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : dashboardSubTab === "audit" ? (
        <div className="flex flex-col gap-4">
          {/* Audit Log Banner */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Log Audit Aktivitas & Mutasi Database ({adminNamaOrmawa})</h3>
            </div>
            <button
              onClick={fetchAuditLogs}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-2xs font-bold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Segarkan Log</span>
            </button>
          </div>

          {/* Audit Log Table */}
          <div className="overflow-x-auto bg-white rounded-xl border border-slate-100 shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/5 text-slate-700 border-b border-slate-100 font-bold uppercase tracking-wider text-2xs">
                  <th className="p-4 w-12">ID</th>
                  <th className="p-4">Waktu</th>
                  <th className="p-4">Staf Admin</th>
                  <th className="p-4">Aksi Keamanan</th>
                  <th className="p-4">Target (NIM / Akun)</th>
                  <th className="p-4">Detail Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400 font-medium">
                      Belum ada aktivitas admin yang tercatat atau terekam untuk organisasi ini.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition">
                      <td className="p-4 font-mono text-slate-400 font-medium">{log.id}</td>
                      <td className="p-4 text-slate-500 font-medium font-mono text-2xs">
                        {(() => {
                          if (!log.timestamp) return "-";
                          const formattedTime = log.timestamp.includes(" ") 
                            ? log.timestamp.replace(" ", "T") 
                            : log.timestamp;
                          const dateObj = new Date(formattedTime);
                          return isNaN(dateObj.getTime()) 
                            ? log.timestamp 
                            : dateObj.toLocaleString("id-ID", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit"
                              });
                        })()}
                      </td>
                      <td className="p-4 font-bold text-slate-800">
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2.5 py-1 text-2xs font-bold text-slate-700">
                          👤 {log.username}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-3xs font-extrabold uppercase ${
                          log.action === "DELETE_PENDAFTAR"
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : log.action === "UPDATE_STATUS"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : log.action === "LOGIN"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-slate-700">{log.target || "-"}</td>
                      <td className="p-4 text-slate-600 font-normal leading-relaxed">{log.details || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Action Bar: Pencarian & Filter Status */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-4 rounded-xl border border-slate-100 shadow-3xs">
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                placeholder="Cari NIM, Nama, atau Jurusan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-teal-500"
              />
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Filter Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white outline-none cursor-pointer"
              >
                <option value="All">Semua Pendaftar</option>
                <option value="Pending">Menunggu Verifikasi (Pending)</option>
                <option value="Lolos">Lolos Seleksi</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>
          </div>

          {/* Tabel Data Pendaftar */}
          <div className="overflow-x-auto bg-white rounded-xl border border-slate-100 shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/5 text-slate-700 border-b border-slate-100 font-bold uppercase tracking-wider text-2xs">
                  <th className="p-4">NIM</th>
                  <th className="p-4">Nama Pendaftar</th>
                  <th className="p-4">Detail Akademik / Kontak</th>
                  <th className="p-4">Alasan Bergabung</th>
                  <th className="p-4">Berkas KTM</th>
                  <th className="p-4 text-center">Status & Aksi Seleksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400 font-medium">
                      Tidak ada data pendaftar mahasiswa baru yang cocok dengan pencarian / penyaringan Anda.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => (
                    <tr key={item.id_pendaftaran} className="hover:bg-slate-50/50 transition">
                      {/* NIM & Kode Registrasi */}
                      <td className="p-4 font-mono">
                        <div className="font-bold text-slate-900">{item.nim}</div>
                        {item.kode_registrasi && (
                          <div className="text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-100 rounded px-1.5 py-0.5 w-fit mt-1">
                            {item.kode_registrasi}
                          </div>
                        )}
                      </td>
                      
                      {/* Nama */}
                      <td className="p-4 font-bold text-slate-850">
                        <div>
                          <p className="font-semibold text-slate-800 text-sm">{item.nama}</p>
                          <p className="text-3xs text-slate-400 mt-0.5">
                            Daftar: {(() => {
                              if (!item.created_at) return "-";
                              const formattedTime = item.created_at.includes(" ") 
                                ? item.created_at.replace(" ", "T") 
                                : item.created_at;
                              const dateObj = new Date(formattedTime);
                              return isNaN(dateObj.getTime()) 
                                ? item.created_at 
                                : dateObj.toLocaleDateString("id-ID");
                            })()}
                          </p>
                        </div>
                      </td>

                      {/* Detail Akademik / Kontak */}
                      <td className="p-4 text-xs font-semibold text-slate-500">
                        <div>
                          <p className="text-slate-700 text-2xs">🎓 {item.jurusan}</p>
                          <p className="text-slate-500 text-2xs mt-0.5">✉️ {item.email}</p>
                        </div>
                      </td>

                      {/* Alasan */}
                      <td className="p-4 text-slate-600 max-w-xs select-none">
                        <p className="line-clamp-2 hover:line-clamp-none text-2xs font-normal leading-relaxed transition-all cursor-help" title="Arahkan kursor atau klik ke baris ini untuk membaca alasan penuhnnya.">
                          {item.alasan}
                        </p>
                      </td>

                      {/* Berkas KTM */}
                      <td className="p-4">
                        <button
                          onClick={() => handleOpenKtm(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/20 bg-teal-50/40 px-3 py-1.5 text-2xs font-semibold text-teal-700 hover:bg-teal-50 hover:text-teal-800 transition cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Tinjau KTM</span>
                        </button>
                      </td>

                      {/* Status & Aksi Seleksi AJAX Dropdown & Delete */}
                      <td className="p-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={item.status_seleksi}
                              onChange={(e) => handleUpdateStatus(item.id_pendaftaran, e.target.value as StatusSeleksi)}
                              className={`rounded-lg border px-3 py-1.5 text-2xs font-extrabold outline-none cursor-pointer transition ${
                                item.status_seleksi === "Pending"
                                  ? "bg-amber-50 border-amber-300 text-amber-700"
                                  : item.status_seleksi === "Lolos"
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                                    : "bg-red-50 border-red-300 text-red-700"
                              }`}
                            >
                              <option value="Pending">🕒 Pending</option>
                              <option value="Lolos">✅ Lolos</option>
                              <option value="Ditolak">❌ Ditolak</option>
                            </select>

                            <button
                              onClick={() => handleDeletePendaftar(item.id_pendaftaran)}
                              className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                              title="Hapus pendaftar secara permanen"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-3xs text-slate-400 font-semibold" title="Pemrosesan instan via AJAX & Audit">
                            ⚡ Instan AJAX &amp; Audit
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Panel Sesi & Tombol Keluar Admin (ditempatkan di bagian bawah, bukan kanan atas) */}
      <div className="rounded-lg bg-surface border border-border shadow-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-subtle border border-primary-border text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-text-primary">
              Sesi Aktif: <span className="text-primary">{adminUsername}</span>
            </p>
            <p className="text-xs text-text-secondary">
              Pengurus {adminNamaOrmawa} • Keluar sesi akan mencabut token autentikasi Anda dari server.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md border border-danger-border bg-danger-bg px-4 py-2 text-xs font-bold text-danger-text hover:bg-danger hover:text-danger-foreground transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar Sesi Admin</span>
        </button>
      </div>

      {/* Modal Tinjau Berkas KTM (Komponen Dalam) */}
      {selectedKtm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-3xs animate-fade-in block">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl border border-slate-100 flex flex-col gap-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Pratinjau Kartu Tanda Mahasiswa</h3>
                <p className="text-3xs text-slate-500 mt-0.5">NIM: {selectedKtm.nim} • Nama: {selectedKtm.nama}</p>
              </div>
              <button
                onClick={() => setSelectedKtm(null)}
                className="font-bold text-slate-400 hover:text-slate-600 px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer"
              >
                Tutup [X]
              </button>
            </div>

            {/* Display berkas Base64 (Lazy-Loaded) */}
            <div className="h-96 w-full rounded-lg bg-slate-100 border border-slate-200 overflow-auto flex items-center justify-center">
              {selectedKtm.loading ? (
                <div className="flex flex-col items-center gap-2 text-slate-500">
                  <Loader2 className="h-7 w-7 animate-spin text-teal-500" />
                  <span className="text-xs font-semibold">Memuat berkas KTM dari server...</span>
                </div>
              ) : selectedKtm.error || !selectedKtm.payload ? (
                <div className="flex flex-col items-center gap-2 p-6 text-center text-red-600">
                  <AlertCircle className="h-7 w-7" />
                  <span className="text-xs font-semibold">{selectedKtm.error || "Berkas KTM tidak tersedia."}</span>
                </div>
              ) : (() => {
                const payload = selectedKtm.payload;
                const mimeType = payload.match(/data:([^;]+);base64,/)?.[1];
                if (mimeType === "application/pdf") {
                  return (
                    <object
                      data={payload}
                      type="application/pdf"
                      className="w-full h-full"
                    >
                      <div className="p-6 text-center">
                        <p className="text-xs font-semibold text-slate-600 mb-2">Browser Anda tidak mendukung pratinjau PDF langsung.</p>
                        <a
                          href={payload}
                          download={`KTM_${selectedKtm.nim}.pdf`}
                          className="px-4 py-2 bg-teal-500 rounded-xl text-slate-950 font-bold text-xs inline-block shadow-sm hover:bg-teal-400"
                        >
                          Klik untuk Mengunduh PDF KTM
                        </a>
                      </div>
                    </object>
                  );
                } else {
                  return (
                    <img
                      src={payload}
                      alt={`KTM ${selectedKtm.nama}`}
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  );
                }
              })()}
            </div>

            {selectedKtm.payload && (
              <div className="text-center pt-2">
                <a
                  href={selectedKtm.payload}
                  download={`KTM_${selectedKtm.nim}.${selectedKtm.payload.includes("application/pdf") ? "pdf" : "png"}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 shadow"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh Berkas Asli</span>
                </a>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Modal Simulasi Email Terkirim */}
      {sentEmailPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-3xs animate-fade-in block">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-0 shadow-2xl border border-slate-100 flex flex-col overflow-hidden text-xs">
            
            {/* Header Email Client Mock */}
            <div className="bg-slate-900 text-slate-100 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Mail className="h-4.5 w-4.5 text-teal-400" />
                  <span className="absolute -bottom-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-xs text-teal-400 flex items-center gap-1">
                    {sentEmailPreview.mode === "smtp" ? "SIPO SMTP Mailer" : "SIPO Mailer Simulator"}
                  </h3>
                  <p className="text-4xs text-slate-400">
                    {sentEmailPreview.mode === "smtp"
                      ? "SMTP Relay: Terkirim via Nodemailer SMTP"
                      : "SMTP Relay: Fallback simulasi lokal (.env SMTP belum diisi)"}
                  </p>
                </div>
              </div>
              <span className="rounded bg-teal-500/20 px-2 py-0.5 text-4xs font-bold text-teal-300 border border-teal-500/30 uppercase tracking-widest font-mono">
                {sentEmailPreview.mode === "smtp" ? "SMTP OK✓" : "Mock OK✓"}
              </span>
            </div>

            {/* Email Metadata */}
            <div className="bg-slate-50 border-b border-slate-150 px-5 py-3.5 flex flex-col gap-1.5 text-slate-600 font-medium">
              <div className="flex items-center">
                <span className="w-16 text-slate-400 font-bold uppercase text-3xs">Pengirim:</span>
                <span className="text-slate-800">no-reply@sipo-kampus.ac.id <strong className="text-teal-600">({adminNamaOrmawa})</strong></span>
              </div>
              <div className="flex items-center border-t border-slate-150/60 pt-1.5">
                <span className="w-16 text-slate-400 font-bold uppercase text-3xs">Penerima:</span>
                <span className="text-teal-700 bg-teal-50/70 px-1.5 py-0.5 rounded font-mono font-bold text-2xs">{sentEmailPreview.to}</span>
              </div>
              <div className="flex items-center border-t border-slate-150/60 pt-1.5">
                <span className="w-16 text-slate-400 font-bold uppercase text-3xs">Waktu:</span>
                <span className="text-slate-700">{sentEmailPreview.timestamp}</span>
              </div>
              <div className="flex items-start border-t border-slate-150/60 pt-1.5">
                <span className="w-16 text-slate-400 font-bold uppercase text-3xs pt-0.5">Subjek:</span>
                <span className="text-slate-900 font-extrabold text-xs flex-1">{sentEmailPreview.subject}</span>
              </div>
            </div>

            {/* Email Body */}
            <div className="px-6 py-5 max-h-[320px] overflow-y-auto bg-white text-slate-800 leading-relaxed font-sans text-xs whitespace-pre-line border-b border-slate-100 font-normal">
              {sentEmailPreview.body}
            </div>

            {/* Footer / Close Button */}
            <div className="bg-slate-50 p-4 flex gap-2 items-center justify-between">
              <span className="text-4xs text-slate-400 font-medium select-none">
                * Mahasiswa bersangkutan otomatis mendapatkan surel simulasi di atas.
              </span>
              <button
                onClick={() => setSentEmailPreview(null)}
                className="flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-teal-400 hover:bg-slate-800 cursor-pointer shadow-sm transition"
              >
                <span>Tutup Notifikasi</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
