import React, { useState, useEffect } from "react";
import { Plus, Trash2, Layers, Shield, Send, Loader2, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import Swal from "sweetalert2";

interface SuperAdminDashboardProps {
  adminToken: string;
  adminUsername: string;
  onLogout: () => void;
}

interface SuperOrmawaAdmin {
  id_ormawa: number;
  nama_ormawa: string;
  deskripsi: string;
  id_admin: number | null;
  username: string | null;
}

export default function SuperAdminDashboard({ adminToken, adminUsername, onLogout }: SuperAdminDashboardProps) {
  const [ormawas, setOrmawas] = useState<SuperOrmawaAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [btnLoading, setBtnLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ status: "idle" | "success" | "error"; message: string }>({
    status: "idle",
    message: ""
  });

  // State Input Form Tambah Ormawa Baru
  const [namaOrmawaInput, setNamaOrmawaInput] = useState("");
  const [deskripsiInput, setDeskripsiInput] = useState("");
  const [adminUsernameInput, setAdminUsernameInput] = useState("");
  const [adminPasswordInput, setAdminPasswordInput] = useState("");

  // Fetch Ormawa & Admin list
  const fetchOrmawasAndAdmins = async () => {
    setLoading(true);
    setFeedback({ status: "idle", message: "" });
    try {
      const response = await fetch("/api/super/ormawa", {
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Gagal mendapatkan data ormawa.");
      }
      setOrmawas(result.data || []);
    } catch (err: any) {
      console.error(err);
      setFeedback({
        status: "error",
        message: err.message || "Gagal menyegarkan list ormawa kampus dari database."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrmawasAndAdmins();
  }, [adminToken]);

  // Submit Handler Tambah Ormawa Baru
  const handleAddOrmawa = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback({ status: "idle", message: "" });

    if (!namaOrmawaInput.trim() || !adminUsernameInput.trim() || !adminPasswordInput) {
      setFeedback({
        status: "error",
        message: "Nama Ormawa, Username Admin, dan Password wajib diisi dengan lengkap."
      });
      return;
    }

    setBtnLoading(true);

    try {
      const response = await fetch("/api/super/ormawa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          nama_ormawa: namaOrmawaInput.trim(),
          deskripsi: deskripsiInput.trim(),
          admin_username: adminUsernameInput.trim(),
          admin_password: adminPasswordInput
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan Ormawa.");
      }

      // Pemicu SweetAlert2 Toast
      const Toast = Swal.mixin({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
          toast.addEventListener("mouseenter", Swal.stopTimer);
          toast.addEventListener("mouseleave", Swal.resumeTimer);
        }
      });
      Toast.fire({
        icon: "success",
        title: `ORMAWA "${namaOrmawaInput.trim()}" Berhasil Ditambahkan!`
      });

      setFeedback({
        status: "success",
        message: result.message || "Berhasil mendaftarkan ORMAWA baru!"
      });

      // Clear input form
      setNamaOrmawaInput("");
      setDeskripsiInput("");
      setAdminUsernameInput("");
      setAdminPasswordInput("");

      // Segarkan list Ormawa
      fetchOrmawasAndAdmins();

    } catch (err: any) {
      console.error(err);
      Swal.fire({
        title: "Gagal Menyimpan",
        text: err.message || "Gagal menyimpan Ormawa.",
        icon: "error",
        confirmButtonColor: "#ef4444"
      });
      setFeedback({
        status: "error",
        message: err.message || "Koneksi ke sistem bermasalah."
      });
    } finally {
      setBtnLoading(false);
    }
  };

  // Delete Handler Hapus Ormawa Cascaded
  const handleDeleteOrmawa = async (idOrmawa: number, namaOrmawa: string) => {
    Swal.fire({
      title: "Apakah Anda Yakin?",
      text: `ORMAWA "${namaOrmawa}" dan seluruh data pendaftaran di dalamnya akan dihapus secara permanen dari sistem!`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444", // Merah kontras (Bahaya)
      cancelButtonColor: "#64748b", // Abu-abu slate (Aman)
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true
    }).then(async (swalResult) => {
      if (swalResult.isConfirmed) {
        setLoading(true);
        try {
          const response = await fetch(`/api/super/ormawa/${idOrmawa}`, {
            method: "DELETE",
            headers: {
              "Authorization": `Bearer ${adminToken}`
            }
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.message || "Gagal menghapus Ormawa.");
          }

          // Munculkan pop-up sukses penutup
          Swal.fire({
            title: "Terhapus!",
            text: `ORMAWA "${namaOrmawa}" telah berhasil dihapus dari sistem beserta seluruh anggotanya.`,
            icon: "success",
            confirmButtonColor: "#14b8a6"
          });

          setFeedback({
            status: "success",
            message: result.message || `ORMAWA "${namaOrmawa}" beserta seluruh datanya berhasil dihapus.`
          });

          // Segarkan list Ormawa dinamis via AJAX
          fetchOrmawasAndAdmins();

        } catch (err: any) {
          console.error(err);
          Swal.fire({
            title: "Gagal Menghapus",
            text: err.message || "Terjadi kesalahan saat menghapus ORMAWA.",
            icon: "error",
            confirmButtonColor: "#ef4444"
          });
          setFeedback({
            status: "error",
            message: err.message || "Terjadi kesalahan saat menghapus ORMAWA."
          });
          setLoading(false);
        }
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto text-xs animate-fade-in">
      
      {/* Header Utama Super Dashboard */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-extrabold text-slate-800">
              Dashboard Super-Admin / <span className="text-teal-600">Kampus Rektorat</span>
            </h2>
          </div>
          <p className="text-2xs text-slate-500 mt-1">
            Sesi aktif: <strong className="text-slate-800">{adminUsername}</strong> (Super-user) • Anda memiliki wewenang eksekutif untuk mendaftarkan dan melikuidasi Lembaga Kemahasiswaan di kampus secara terpusat.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={fetchOrmawasAndAdmins}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading && "animate-spin"}`} />
            <span>Segarkan List</span>
          </button>
          
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-lg bg-red-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-400 cursor-pointer animate-pulse"
          >
            Keluar Sesi
          </button>
        </div>
      </div>

      {/* Box Feedback */}
      {feedback.status !== "idle" && (
        <div 
          className={`flex items-start gap-3 p-4 rounded-xl text-xs border ${
            feedback.status === "success" 
              ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          {feedback.status === "success" ? (
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          )}
          <div>
            <span className="font-semibold block">
              {feedback.status === "success" ? "Berhasil!" : "Kesalahan Operasional"}
            </span>
            <p className="mt-0.5">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* layout Grid: List Ormawa & Form Tambah */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Live List ORMAWA */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Lembaga Kemahasiswaan Aktif ({ormawas.length})</h3>
              </div>
              <span className="text-3xs text-slate-400 font-semibold font-mono">ID AUTOINCREMENT REGISTERED</span>
            </div>

            {loading && ormawas.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 gap-2">
                <Loader2 className="h-7 w-7 text-teal-500 animate-spin" />
                <span className="text-slate-500 font-semibold">Menghubungkan ke server...</span>
              </div>
            ) : ormawas.length === 0 ? (
              <div className="text-center p-12 text-slate-400 font-medium bg-slate-50/55 rounded-xl border border-dashed border-slate-200">
                Belum terdapat Lembaga Kemahasiswaan (ORMAWA) yang terdaftar di database. Silakan tambahkan menggunakan panel di sebelah kanan.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {ormawas.map((orm) => (
                  <div 
                    key={orm.id_ormawa}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-slate-100 bg-white p-4 transition-all hover:bg-slate-50 hover:shadow-3xs gap-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-teal-50 text-teal-700 font-extrabold font-mono text-3xs border border-teal-100">
                          {orm.id_ormawa}
                        </span>
                        <h4 className="text-sm font-bold text-slate-800">{orm.nama_ormawa}</h4>
                      </div>
                      <p className="text-2xs text-slate-500 mt-1 lines-clamp-2 max-w-xl font-normal leading-relaxed">
                        {orm.deskripsi || "Tidak ada deskripsi organisasi yang terlampir."}
                      </p>
                      <div className="mt-2.5 flex items-center gap-1.5 text-2xs font-semibold text-slate-500">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                          👮 Administrator: <strong className="text-teal-700 font-bold">{orm.username || "admin_belum_terkait"}</strong>
                        </span>
                        <span className="text-slate-350">•</span>
                        <span className="text-teal-600 font-bold">Sub-tenant Aktif ✓</span>
                      </div>
                    </div>

                    <div className="flex justify-end shrink-0">
                      <button
                        onClick={() => handleDeleteOrmawa(orm.id_ormawa, orm.nama_ormawa)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-150 transition cursor-pointer font-bold uppercase tracking-wider text-3xs"
                        title="Likuidasi organisi & hapus semua datanya"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Form Tambah ORMAWA + Admin Baru */}
        <div className="flex flex-col gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4">
            <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
              <Plus className="h-4.5 w-4.5 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Tambah Ormawa &amp; Admin</h3>
            </div>

            <form onSubmit={handleAddOrmawa} className="flex flex-col gap-4">
              
              {/* input nama ormawa */}
              <div className="flex flex-col gap-1">
                <label htmlFor="sup-nama" className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
                  Nama Lembaga (ORMAWA) <span className="text-red-500">*</span>
                </label>
                <input
                  id="sup-nama"
                  type="text"
                  required
                  placeholder="Contoh: UKM Teater"
                  value={namaOrmawaInput}
                  onChange={(e) => setNamaOrmawaInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                />
              </div>

              {/* textarea deskripsi */}
              <div className="flex flex-col gap-1">
                <label htmlFor="sup-desk" className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
                  Deskripsi Singkat ORMAWA
                </label>
                <textarea
                  id="sup-desk"
                  rows={3}
                  placeholder="Deskripsikan secara garis besar organisasi baru ini..."
                  value={deskripsiInput}
                  onChange={(e) => setDeskripsiInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500 resize-none"
                />
              </div>

              <div className="border-t border-dashed border-slate-100 my-1 pt-3 flex items-center gap-1 text-teal-600">
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span className="font-bold uppercase text-3xs tracking-wider">Kredensial Sesi Admin Tenant</span>
              </div>

              {/* input admin username */}
              <div className="flex flex-col gap-1">
                <label htmlFor="sup-user" className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
                  Username Administrator <span className="text-red-500">*</span>
                </label>
                <input
                  id="sup-user"
                  type="text"
                  required
                  placeholder="Contoh: admin_teater"
                  value={adminUsernameInput}
                  onChange={(e) => setAdminUsernameInput(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500 font-mono"
                />
                <span className="text-3xs text-slate-400 mt-0.5">
                  * Harus unik, tanpa spasi, menggunakan huruf kecil.
                </span>
              </div>

              {/* input admin password */}
              <div className="flex flex-col gap-1">
                <label htmlFor="sup-pwd" className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
                  Kata Sandi Sementara <span className="text-red-500">*</span>
                </label>
                <input
                  id="sup-pwd"
                  type="password"
                  required
                  placeholder="Masukkan sandi kuat baru..."
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                />
              </div>

              {/* button submit */}
              <button
                type="submit"
                disabled={btnLoading || loading}
                className="w-full mt-2 rounded-xl bg-slate-900 py-3 text-xs font-extrabold text-teal-400 font-sans shadow transition hover:bg-slate-850 hover:translate-y-[-1px] active:translate-y-0 disabled:bg-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {btnLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sedang Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3" />
                    <span>Simpan & Mendaftarkan</span>
                  </>
                )}
              </button>

            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
