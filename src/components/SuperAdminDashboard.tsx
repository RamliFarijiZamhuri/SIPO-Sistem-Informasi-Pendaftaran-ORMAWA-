import React, { useState, useEffect } from "react";
import { Plus, Trash2, Layers, Shield, Send, Loader2, CheckCircle, AlertCircle, RefreshCw, KeyRound, Settings, X, Eye, EyeOff, LogOut } from "lucide-react";
import Swal from "sweetalert2";

interface SuperAdminDashboardProps {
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

export default function SuperAdminDashboard({ adminUsername, onLogout }: SuperAdminDashboardProps) {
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
  const [showAdminPasswordInput, setShowAdminPasswordInput] = useState(false);

  // States Ganti Password Mandiri
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [passwordCurrent, setPasswordCurrent] = useState("");
  const [passwordNew, setPasswordNew] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPasswordCurrent, setShowPasswordCurrent] = useState(false);
  const [showPasswordNew, setShowPasswordNew] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState("");

  // States Reset Password UKM (Oleh Kampus)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetAdminId, setResetAdminId] = useState<number | null>(null);
  const [resetNamaOrmawa, setResetNamaOrmawa] = useState("");
  const [resetUsernameAdmin, setResetUsernameAdmin] = useState("");
  const [resetPasswordNew, setResetPasswordNew] = useState("");
  const [showResetPasswordNew, setShowResetPasswordNew] = useState(false);
  const [resetLoadingState, setResetLoadingState] = useState(false);
  const [resetErrorMsg, setResetErrorMsg] = useState("");

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError("");

    if (!passwordCurrent || !passwordNew || !passwordConfirm) {
      setSettingsError("Semua input password wajib diisi.");
      return;
    }

    if (passwordNew !== passwordConfirm) {
      setSettingsError("Sandi baru dan konfirmasi sandi baru tidak cocok.");
      return;
    }

    try {
      setSettingsLoading(true);
      const response = await fetch("/api/admin/change-password", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ passwordCurrent, passwordNew, passwordConfirm })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const responseText = await response.text();
      let result: any = {};
      try {
        result = JSON.parse(responseText);
      } catch (parseErr) {
        // Fallback
      }
      setSettingsLoading(false);

      if (!response.ok) {
        throw new Error(result.message || `Gagal memperbarui sandi (Status: ${response.status}).`);
      }

      // Tutup modal & Reset input state
      setIsSettingsOpen(false);
      setPasswordCurrent("");
      setPasswordNew("");
      setPasswordConfirm("");
      setShowPasswordCurrent(false);
      setShowPasswordNew(false);
      setShowPasswordConfirm(false);

      // Munculkan SweetAlert sukses sesuai instruksi user
      Swal.fire({
        title: "Password Anda berhasil diperbarui!",
        text: "Kredensial baru Anda telah disimpan secara aman di basis data.",
        icon: "success",
        confirmButtonColor: "#14b8a6",
        timer: 4500
      });

    } catch (err: any) {
      console.error(err);
      setSettingsLoading(false);
      setSettingsError(err.message || "Terjadi galat interaksi server.");
    }
  };

  // Fetch Ormawa & Admin list
  const fetchOrmawasAndAdmins = async () => {
    setLoading(true);
    setFeedback({ status: "idle", message: "" });
    try {
      const response = await fetch("/api/super/ormawa", {
        credentials: "include"
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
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
  }, [adminUsername]);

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
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nama_ormawa: namaOrmawaInput.trim(),
          deskripsi: deskripsiInput.trim(),
          admin_username: adminUsernameInput.trim(),
          admin_password: adminPasswordInput
        })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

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
      setShowAdminPasswordInput(false);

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
            credentials: "include"
          });

          if (response.status === 401) {
            onLogout();
            return;
          }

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

  // Reset Password UKM / administrator ORMAWA oleh Otoritas Kampus
  const handleResetPassword = (idAdmin: number, namaOrmawa: string, usernameAdmin: string) => {
    setResetAdminId(idAdmin);
    setResetNamaOrmawa(namaOrmawa);
    setResetUsernameAdmin(usernameAdmin);
    setResetPasswordNew("");
    setShowResetPasswordNew(false);
    setResetErrorMsg("");
    setResetLoadingState(false);
    setIsResetModalOpen(true);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErrorMsg("");

    if (!resetPasswordNew || resetPasswordNew.trim().length === 0) {
      setResetErrorMsg("Password baru tidak boleh kosong.");
      return;
    }

    // Tanyakan konfirmasi terlebih dahulu dengan alert estetik
    const confirmResult = await Swal.fire({
      title: "Apakah Anda yakin?",
      text: `Apakah Anda yakin ingin mereset password untuk ORMAWA "${resetNamaOrmawa}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0f172a",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Reset!",
      cancelButtonText: "Batal",
      reverseButtons: true
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setResetLoadingState(true);
      const response = await fetch("/api/super/reset-password", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ id_admin: resetAdminId, passwordNew: resetPasswordNew })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const responseText = await response.text();
      let resData: any = {};
      try {
        resData = JSON.parse(responseText);
      } catch (parseErr) {
        // Fallback
      }
      setResetLoadingState(false);

      if (!response.ok) {
        throw new Error(resData.message || `Gagal mereset kata sandi (Status: ${response.status}).`);
      }

      // Berhasil
      setIsResetModalOpen(false);
      Swal.fire({
        title: "Kata Sandi Berhasil Di-reset!",
        text: resData.message || `Password untuk ORMAWA "${resetNamaOrmawa}" berhasil diperbarui.`,
        icon: "success",
        confirmButtonColor: "#14b8a6"
      });

      // Refresh list ormawa
      fetchOrmawasAndAdmins();

    } catch (err: any) {
      console.error(err);
      setResetLoadingState(false);
      setResetErrorMsg(err.message || "Terjadi galat pada server.");
    }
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
        <div className="flex flex-wrap gap-2 sm:shrink-0">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-700 shadow-3xs transition hover:bg-teal-100 cursor-pointer"
            title="Pengaturan Kredensial Akun Kampus"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Pengaturan Akun</span>
          </button>

          <button
            onClick={fetchOrmawasAndAdmins}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-3xs transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading && "animate-spin"}`} />
            <span>Segarkan List</span>
          </button>
        </div>
      </div>

      {/* Box Feedback */}
      {feedback.status !== "idle" && (
        <div
          className={`flex items-start gap-3 p-4 rounded-xl text-xs border ${feedback.status === "success"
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

                    <div className="flex flex-wrap sm:flex-nowrap justify-end items-center shrink-0 gap-2">
                      {orm.id_admin && (
                        <button
                          onClick={() => handleResetPassword(orm.id_admin!, orm.nama_ormawa, orm.username || "")}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-250 bg-white text-slate-700 hover:bg-slate-50 transition hover:shadow-4xs cursor-pointer font-bold uppercase tracking-widest text-3xs"
                          title="Reset sandi administrator ORMAWA ini"
                        >
                          <KeyRound className="h-3 w-3 text-slate-500" />
                          <span>Reset Password</span>
                        </button>
                      )}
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
                <div className="relative">
                  <input
                    id="sup-pwd"
                    type={showAdminPasswordInput ? "text" : "password"}
                    required
                    placeholder="Masukkan sandi kuat baru..."
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPasswordInput(!showAdminPasswordInput)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showAdminPasswordInput ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showAdminPasswordInput ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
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

      {/* Panel Sesi & Tombol Keluar Super Admin (ditempatkan di bagian bawah, bukan kanan atas) */}
      <div className="rounded-lg bg-surface border border-border shadow-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-subtle border border-primary-border text-primary">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-text-primary">
              Sesi Aktif: <span className="text-primary">{adminUsername}</span> (Super Admin)
            </p>
            <p className="text-xs text-text-secondary">
              Otoritas Kampus Rektorat • Keluar sesi akan mencabut token autentikasi Anda secara permanen.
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

      {/* Modal Pengaturan Akun - Ganti Password Mandiri */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 flex flex-col gap-4 animate-scale-in">

            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-teal-600">
                <Settings className="h-4.5 w-4.5" />
                <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-widest">Pengaturan Akun Kampus</h3>
              </div>
              <button
                onClick={() => {
                  setIsSettingsOpen(false);
                  setSettingsError("");
                  setPasswordCurrent("");
                  setPasswordNew("");
                  setPasswordConfirm("");
                  setShowPasswordCurrent(false);
                  setShowPasswordNew(false);
                  setShowPasswordConfirm(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {settingsError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-850 font-semibold text-2xs leading-relaxed">
                ⚠️ {settingsError}
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">

              {/* password_saat_ini */}
              <div className="flex flex-col gap-1">
                <label className="text-2xs font-extrabold text-slate-500 uppercase tracking-wide">
                  Kata Sandi Saat Ini <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswordCurrent ? "text" : "password"}
                    required
                    placeholder="Masukkan sandi saat ini..."
                    value={passwordCurrent}
                    onChange={(e) => setPasswordCurrent(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordCurrent(!showPasswordCurrent)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showPasswordCurrent ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showPasswordCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* password_baru */}
              <div className="flex flex-col gap-1">
                <label className="text-2xs font-extrabold text-slate-500 uppercase tracking-wide">
                  Kata Sandi Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswordNew ? "text" : "password"}
                    required
                    placeholder="Minimal 6 karakter..."
                    value={passwordNew}
                    onChange={(e) => setPasswordNew(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordNew(!showPasswordNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showPasswordNew ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showPasswordNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* konfirmasi_password_baru */}
              <div className="flex flex-col gap-1">
                <label className="text-2xs font-extrabold text-slate-500 uppercase tracking-wide">
                  Konfirmasi Kata Sandi Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPasswordConfirm ? "text" : "password"}
                    required
                    placeholder="Ulangi sandi baru di atas..."
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showPasswordConfirm ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showPasswordConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    setSettingsError("");
                    setPasswordCurrent("");
                    setPasswordNew("");
                    setPasswordConfirm("");
                    setShowPasswordCurrent(false);
                    setShowPasswordNew(false);
                    setShowPasswordConfirm(false);
                  }}
                  className="rounded-xl border border-slate-250 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={settingsLoading}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-teal-400 shadow transition hover:bg-slate-850 hover:translate-y-[-1px] active:translate-y-0 disabled:bg-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {settingsLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Perbarui Password</span>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal Reset Password UKM / ORMAWA */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 flex flex-col gap-4 animate-scale-in">

            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-800">
                <KeyRound className="h-4.5 w-4.5 text-teal-600" />
                <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Reset Sandi ORMAWA</h3>
              </div>
              <button
                onClick={() => {
                  setIsResetModalOpen(false);
                  setResetErrorMsg("");
                  setResetPasswordNew("");
                  setShowResetPasswordNew(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resetErrorMsg && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-850 font-semibold text-2xs leading-relaxed">
                ⚠️ {resetErrorMsg}
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit} className="flex flex-col gap-4">

              {/* Target_Info */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 flex flex-col gap-1 text-2xs font-semibold text-slate-600">
                <div>Nama ORMAWA: <strong className="text-slate-800">{resetNamaOrmawa}</strong></div>
                <div>Username Admin: <strong className="text-slate-800 font-mono">{resetUsernameAdmin}</strong></div>
              </div>

              {/* password_baru */}
              <div className="flex flex-col gap-1">
                <label className="text-2xs font-extrabold text-slate-500 uppercase tracking-wide">
                  Kata Sandi Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showResetPasswordNew ? "text" : "password"}
                    required
                    placeholder="Masukkan sandi baru..."
                    value={resetPasswordNew}
                    onChange={(e) => setResetPasswordNew(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordNew(!showResetPasswordNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showResetPasswordNew ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  >
                    {showResetPasswordNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsResetModalOpen(false);
                    setResetErrorMsg("");
                    setResetPasswordNew("");
                    setShowResetPasswordNew(false);
                  }}
                  className="rounded-xl border border-slate-250 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetLoadingState}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-teal-400 shadow transition hover:bg-slate-850 hover:translate-y-[-1px] active:translate-y-0 disabled:bg-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {resetLoadingState ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Simpan Sandi Baru</span>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
