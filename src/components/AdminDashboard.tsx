import React, { useState, useEffect } from "react";
import { Download, Search, CheckCircle, XCircle, AlertCircle, Eye, RefreshCw, Layers, ShieldCheck, Trash2, History } from "lucide-react";
import { Pendaftar, StatusSeleksi } from "../types.js";

interface AdminDashboardProps {
  adminToken: string;
  adminUsername: string;
  adminNamaOrmawa: string;
}

export default function AdminDashboard({ adminToken, adminUsername, adminNamaOrmawa }: AdminDashboardProps) {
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

  // State Modal Peninjauan KTM Berkas
  const [selectedKtm, setSelectedKtm] = useState<{ nim: string; nama: string; payload: string } | null>(null);

  // State Audit Logs Keamanan baru
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [dashboardSubTab, setDashboardSubTab] = useState<"pendaftar" | "audit">("pendaftar");

  // Ambil Data Audit Log Keamanan dari Server (Protected, Otomatis Penyaringan Khusus Ormawa)
  const fetchAuditLogs = async () => {
    try {
      const response = await fetch("/api/admin/audit-logs", {
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });
      const result = await response.json();
      if (response.ok) {
        setAuditLogs(result.data || []);
      }
    } catch (err) {
      console.error("Gagal memuat log audit:", err);
    }
  };

  // Ambil Data Seluruh Pendaftar dari Server API (Protected, Otomatis Penyaringan Khusus Ormawa)
  const fetchData = async () => {
    setLoading(true);
    setFeedback({ status: "idle", message: "" });
    try {
      const response = await fetch("/api/admin/pendaftar", {
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });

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

  useEffect(() => {
    fetchData();
    fetchAuditLogs();
  }, [adminToken]);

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
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify({ status: newStatus })
      });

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

      setFeedback({
        status: "success",
        message: `Status seleksi pendaftaran ID ${idPendaftaran} berhasil diperbarui menjadi ${newStatus}.`
      });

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
    if (!window.confirm(`Yakin ingin menghapus pendaftaran ID ${idPendaftaran} secara permanen? Tindakan ini tidak bisa dibatalkan dan tercatat di Log Audit.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/pendaftar/${idPendaftaran}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus pendaftar.");
      }

      setPendaftarList((prev) => prev.filter((item) => item.id_pendaftaran !== idPendaftaran));
      setFeedback({
        status: "success",
        message: `Pendaftaran ID ${idPendaftaran} berhasil dihapus secara permanen.`
      });

      // Segarkan log audit sehabis aksi sukses
      fetchAuditLogs();

    } catch (err: any) {
      console.error(err);
      setFeedback({
        status: "error",
        message: err.message || "Gagal menghapus pendaftar."
      });
    }
  };

  // Fitur Ekspor Data ke berkas CSV yang di filter otomatis per ORMAWA yang sedang login
  const handleExportCSV = async () => {
    try {
      const response = await fetch("/api/admin/pendaftar/export/csv", {
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });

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
    <div className="flex flex-col gap-4 sm:gap-6 w-full animate-fade-in text-xs px-4 sm:px-6 lg:px-8 py-4">
      {/* Wrapper max-width untuk desktop */}
      <div className="max-w-7xl mx-auto w-full">
      
      {/* Header Dashboard & Infobar */}
      <div className="flex flex-col gap-3 sm:gap-4 border-b border-slate-100 pb-4 sm:pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <ShieldCheck className="h-4 sm:h-5 w-4 sm:w-5 text-emerald-600" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
              Panel Administrator / <span className="text-emerald-600 text-sm sm:text-base">{adminNamaOrmawa}</span>
            </h2>
          </div>
          <p className="text-2xs sm:text-xs text-slate-500 mt-1.5 leading-relaxed">
            Status login: <strong className="text-slate-800">{adminUsername}</strong> • Anda saat ini mengelola data pendaftar yang masuk terisolasi khusus untuk <strong>{adminNamaOrmawa}</strong>.
          </p>
        </div>

        {/* Tombol Segarkan & Eksport */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center justify-center sm:justify-start gap-1.5 rounded-lg border border-slate-200 bg-white px-3 sm:px-3.5 py-2 text-2xs sm:text-xs font-semibold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading && "animate-spin"}`} />
            <span>Segarkan Data</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center sm:justify-start gap-1.5 rounded-lg bg-teal-500 px-3 sm:px-4 py-2 text-2xs sm:text-xs font-bold text-slate-950 shadow-sm transition hover:bg-teal-400 active:translate-y-[1px] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="truncate">Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Kartu Ringkasan Statistik */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {/* Total Terdaftar */}
        <div className="rounded-lg sm:rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider leading-tight">Total Pendaftar</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-base sm:text-lg font-extrabold text-slate-800">{stats.total}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-2xs sm:text-3xs font-bold text-slate-600">Siswa</span>
          </div>
        </div>

        {/* Pending */}
        <div className="rounded-lg sm:rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider leading-tight">Pending</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-base sm:text-lg font-extrabold text-amber-600">{stats.pending}</span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-2xs sm:text-3xs font-bold text-amber-700">Antrean</span>
          </div>
        </div>

        {/* Lolos */}
        <div className="rounded-lg sm:rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider leading-tight">Lolos</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-base sm:text-lg font-extrabold text-emerald-600">{stats.lolos}</span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-2xs sm:text-3xs font-bold text-emerald-700">Lolos</span>
          </div>
        </div>

        {/* Ditolak */}
        <div className="rounded-lg sm:rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-3xs">
          <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider leading-tight">Ditolak</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-base sm:text-lg font-extrabold text-red-600">{stats.ditolak}</span>
            <span className="rounded-full bg-red-50 px-2 py-0.5 text-2xs sm:text-3xs font-bold text-red-700">Batal</span>
          </div>
        </div>
      </div>

      {/* Operasional Box Feedback */}
      {feedback.status !== "idle" && (
        <div 
          className={`flex items-start gap-2 sm:gap-3 p-3 sm:p-3.5 rounded-lg sm:rounded-xl text-2xs sm:text-xs border ${
            feedback.status === "success" 
              ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.status === "success" ? (
            <CheckCircle className="h-4 sm:h-4.5 w-4 sm:w-4.5 text-emerald-600 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="h-4 sm:h-4.5 w-4 sm:w-4.5 text-red-600 mt-0.5 shrink-0" />
          )}
          <p className="leading-relaxed">{feedback.message}</p>
        </div>
      )}

      {/* Sub-tab navigator */}
      <div className="flex border-b border-slate-100 pb-px gap-1 sm:gap-2 overflow-x-auto">
        <button
          onClick={() => setDashboardSubTab("pendaftar")}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 text-2xs sm:text-xs font-bold transition border-b-2 cursor-pointer whitespace-nowrap ${
            dashboardSubTab === "pendaftar"
              ? "border-emerald-500 text-slate-800"
              : "border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-250"
          }`}
        >
          <Layers className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-emerald-600" />
          <span>Calon ({pendaftarList.length})</span>
        </button>
        <button
          onClick={() => {
            setDashboardSubTab("audit");
            fetchAuditLogs();
          }}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 text-2xs sm:text-xs font-bold transition border-b-2 cursor-pointer whitespace-nowrap ${
            dashboardSubTab === "audit"
              ? "border-emerald-500 text-slate-800"
              : "border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-250"
          }`}
        >
          <History className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-emerald-600" />
          <span>Audit ({auditLogs.length})</span>
        </button>
      </div>

      {dashboardSubTab === "audit" ? (
        <div className="flex flex-col gap-4">
          {/* Audit Log Banner */}
          <div className="flex flex-col gap-2 sm:gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl border border-slate-100 shadow-3xs">
            <div className="flex items-center gap-2">
              <History className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-emerald-600" />
              <h3 className="text-2xs sm:text-xs font-bold text-slate-800 uppercase tracking-wider">Log Audit ({adminNamaOrmawa})</h3>
            </div>
            <button
              onClick={fetchAuditLogs}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-2xs font-bold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer w-full sm:w-auto justify-center sm:justify-start"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Segarkan Log</span>
            </button>
          </div>

          {/* Audit Log Table - Desktop Only */}
          <div className="hidden md:block overflow-x-auto bg-white rounded-xl border border-slate-100 shadow-sm">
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
                      <td className="p-4 font-mono text-slate-400 font-medium text-2xs">{log.id}</td>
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
                      <td className="p-4 text-slate-600 font-normal leading-relaxed text-2xs">{log.details || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Audit Log Cards - Mobile Only */}
          <div className="md:hidden flex flex-col gap-2 sm:gap-3">
            {auditLogs.length === 0 ? (
              <div className="p-6 sm:p-8 text-center text-slate-400 font-medium text-sm">
                Belum ada aktivitas admin yang tercatat.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="bg-white p-3 sm:p-4 rounded-lg border border-slate-100 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xs font-mono text-slate-400">ID: {log.id}</span>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-2xs font-extrabold uppercase ${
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
                  </div>
                  <div className="border-t border-slate-100 pt-2 space-y-1 text-2xs">
                    <div><strong className="text-slate-700">Admin:</strong> {log.username}</div>
                    <div><strong className="text-slate-700">Waktu:</strong> {log.timestamp}</div>
                    <div><strong className="text-slate-700">Target:</strong> {log.target || "-"}</div>
                    <div><strong className="text-slate-700">Detail:</strong> {log.details || "-"}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Action Bar: Pencarian & Filter Status */}
          <div className="flex flex-col gap-2 sm:gap-3 bg-white p-3 sm:p-4 rounded-lg sm:rounded-xl border border-slate-100 shadow-3xs">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Cari NIM, Nama, atau Jurusan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg sm:rounded-xl border border-slate-200 pl-8 sm:pl-9 pr-3 py-2 text-2xs sm:text-xs font-semibold text-slate-700 outline-none transition focus:border-teal-500"
              />
              <Search className="absolute left-3 top-2.5 h-3 sm:h-3.5 w-3 sm:w-3.5 text-slate-400" />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Filter:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg sm:rounded-xl border border-slate-200 px-2 sm:px-3 py-1.5 sm:py-2 text-2xs sm:text-xs font-bold text-slate-700 bg-white outline-none cursor-pointer flex-1 sm:flex-none"
              >
                <option value="All">Semua Pendaftar</option>
                <option value="Pending">Menunggu Verifikasi</option>
                <option value="Lolos">Lolos Seleksi</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>
          </div>

          {/* Data Display - Tabel untuk Desktop, Cards untuk Mobile */}
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto bg-white rounded-xl border border-slate-100 shadow-sm">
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
                      {/* NIM */}
                      <td className="p-4 font-mono font-bold text-slate-900">{item.nim}</td>
                      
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
                          onClick={() => setSelectedKtm({ nim: item.nim, nama: item.nama, payload: item.berkas_ktm })}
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

          {/* Mobile Cards View */}
          <div className="md:hidden flex flex-col gap-2 sm:gap-3">
            {filteredList.length === 0 ? (
              <div className="p-6 sm:p-8 text-center text-slate-400 font-medium text-sm">
                Tidak ada data pendaftar yang cocok dengan pencarian Anda.
              </div>
            ) : (
              filteredList.map((item) => (
                <div key={item.id_pendaftaran} className="bg-white rounded-lg border border-slate-100 shadow-sm overflow-hidden">
                  {/* Card Header - NIM & Nama */}
                  <div className="bg-slate-50/50 p-3 sm:p-4 border-b border-slate-100">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex-1">
                        <p className="font-mono text-2xs text-slate-500 font-bold">NIM: {item.nim}</p>
                        <h3 className="font-bold text-sm sm:text-base text-slate-800 mt-1">{item.nama}</h3>
                      </div>
                      <button
                        onClick={() => setSelectedKtm({ nim: item.nim, nama: item.nama, payload: item.berkas_ktm })}
                        className="flex-shrink-0 inline-flex items-center gap-1 rounded-lg border border-teal-500/20 bg-teal-50/40 px-2 py-1 text-2xs font-semibold text-teal-700 hover:bg-teal-50"
                      >
                        <Eye className="h-3 w-3" />
                        <span>KTM</span>
                      </button>
                    </div>
                    <p className="text-2xs text-slate-400">
                      Daftar: {new Date(item.created_at).toLocaleDateString("id-ID")}
                    </p>
                  </div>

                  {/* Card Body - Detail */}
                  <div className="p-3 sm:p-4 space-y-2.5">
                    <div>
                      <p className="text-2xs text-slate-500 font-semibold uppercase">Program Studi</p>
                      <p className="text-2xs sm:text-xs text-slate-700 font-semibold mt-0.5">🎓 {item.jurusan}</p>
                    </div>

                    <div>
                      <p className="text-2xs text-slate-500 font-semibold uppercase">Email</p>
                      <p className="text-2xs sm:text-xs text-slate-700 font-semibold mt-0.5 break-all">✉️ {item.email}</p>
                    </div>

                    <div>
                      <p className="text-2xs text-slate-500 font-semibold uppercase">Alasan Bergabung</p>
                      <p className="text-2xs sm:text-xs text-slate-600 mt-0.5 leading-relaxed line-clamp-3">{item.alasan}</p>
                    </div>
                  </div>

                  {/* Card Footer - Status */}
                  <div className="bg-slate-50/50 p-3 sm:p-4 border-t border-slate-100 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <label className="text-2xs text-slate-500 font-semibold uppercase flex-shrink-0">Status:</label>
                      <select
                        value={item.status_seleksi}
                        onChange={(e) => handleUpdateStatus(item.id_pendaftaran, e.target.value as StatusSeleksi)}
                        className={`flex-1 rounded-lg border px-2.5 py-1.5 text-2xs font-extrabold outline-none cursor-pointer transition ${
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
                        className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer flex-shrink-0"
                        title="Hapus pendaftar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-3xs text-slate-400 font-semibold">⚡ AJAX Real-time</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Modal Tinjau Berkas KTM (Komponen Dalam) */}
      {selectedKtm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-3xs animate-fade-in">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-slate-100 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 p-4 sm:p-6 sticky top-0 bg-white">
              <div className="flex-1">
                <h3 className="text-sm sm:text-base font-bold text-slate-800">Pratinjau Kartu Tanda Mahasiswa</h3>
                <p className="text-2xs sm:text-xs text-slate-500 mt-0.5">NIM: {selectedKtm.nim} • Nama: {selectedKtm.nama}</p>
              </div>
              <button
                onClick={() => setSelectedKtm(null)}
                className="font-bold text-slate-400 hover:text-slate-600 px-2 sm:px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer flex-shrink-0"
              >
                Tutup [X]
              </button>
            </div>

            {/* Display berkas Base64 */}
            <div className="h-64 sm:h-96 w-full rounded-lg bg-slate-100 border border-slate-200 overflow-auto flex items-center justify-center mx-4 sm:mx-6 mb-4 sm:mb-6">
              {(() => {
                const mimeType = selectedKtm.payload.match(/data:([^;]+);base64,/)?.[1];
                if (mimeType === "application/pdf") {
                  return (
                    <object
                      data={selectedKtm.payload}
                      type="application/pdf"
                      className="w-full h-full"
                    >
                      <div className="p-4 sm:p-6 text-center">
                        <p className="text-xs sm:text-sm font-semibold text-slate-600 mb-2">Browser Anda tidak mendukung pratinjau PDF langsung.</p>
                        <a
                          href={selectedKtm.payload}
                          download={`KTM_${selectedKtm.nim}.pdf`}
                          className="px-3 sm:px-4 py-1.5 sm:py-2 bg-teal-500 rounded-xl text-slate-950 font-bold text-2xs sm:text-xs inline-block shadow-sm hover:bg-teal-400"
                        >
                          Klik untuk Mengunduh PDF KTM
                        </a>
                      </div>
                    </object>
                  );
                } else {
                  return (
                    <img
                      src={selectedKtm.payload}
                      alt={`KTM ${selectedKtm.nama}`}
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  );
                }
              })()}
            </div>

            <div className="text-center pb-4 sm:pb-6 px-4 sm:px-6">
              <a
                href={selectedKtm.payload}
                download={`KTM_${selectedKtm.nim}.${selectedKtm.payload.includes("application/pdf") ? "pdf" : "png"}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 sm:px-5 py-2 sm:py-2.5 text-2xs sm:text-xs font-bold text-white hover:bg-slate-800 shadow"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Berkas Asli</span>
              </a>
            </div>

          </div>
        </div>
      )}

      </div>
    </div>
  );
}
