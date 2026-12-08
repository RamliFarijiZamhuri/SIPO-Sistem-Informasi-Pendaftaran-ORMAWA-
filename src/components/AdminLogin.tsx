import React, { useState } from "react";
import {
  Lock,
  User,
  Loader2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  Building2,
  Award,
  KeyRound
} from "lucide-react";
import { Admin } from "../types.js";
import FloatingAlertModal, { FloatingAlertState } from "./FloatingAlertModal.js";

interface AdminLoginProps {
  onLoginSuccess: (admin: Admin) => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [alertModal, setAlertModal] = useState<FloatingAlertState | null>(null);

  // State untuk toggle visibilitas password
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertModal(null);

    if (!username.trim() || !password) {
      setAlertModal({
        variant: "warning",
        title: "Data Login Belum Lengkap",
        message: "Username dan password harus diisi terlebih dahulu sebelum masuk ke dashboard.",
        confirmLabel: "Mengerti"
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: username.trim(),
          password
        })
      });

      const result = await response.json();

      if (response.status === 429) {
        setAlertModal({
          variant: "warning",
          title: "Batas Percobaan Tercapai",
          message:
            result.message ||
            "Terlalu banyak percobaan login atau pengecekan status. Silakan tunggu 15 menit sebelum mencoba lagi.",
          note: "Pembatasan sementara ini diterapkan otomatis oleh sistem keamanan SIPO UNPAM untuk melindungi akun dan privasi data pendaftar.",
          confirmLabel: "Mengerti"
        });
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal masuk sebagai admin.");
      }

      // Berhasil, sesi tersimpan aman pada HttpOnly Cookie di browser; kirim profil admin ke App
      onLoginSuccess(result.admin);
    } catch (err: any) {
      console.error(err);
      setAlertModal({
        variant: "error",
        title: "Autentikasi Gagal",
        message: err.message || "Gagal terhubung ke server autentikasi.",
        confirmLabel: "Tutup"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="heading-admin-login"
      className="mx-auto max-w-5xl rounded-lg bg-surface border border-border shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12"
    >
      {/* SISI KIRI: Panel Identitas & Deskripsi Universitas Pamulang (UNPAM) */}
      <aside className="lg:col-span-5 bg-surface-inverse text-text-inverse p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-border-inverse">
        <div className="flex flex-col gap-5">
          {/* Emblem & Identitas UNPAM */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-surface-inverse-hover border border-border-inverse text-accent-gold">
              <GraduationCap className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-accent-gold">
                Universitas Pamulang
              </span>
              <p className="text-xs text-text-inverse-muted font-medium">
                Yayasan Sasmita Jaya • Berbagi untuk Negeri
              </p>
            </div>
          </div>

          {/* Judul & Deskripsi Tentang UNPAM */}
          <div className="flex flex-col gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-text-inverse leading-snug">
              Portal Kemahasiswaan &amp; Seleksi ORMAWA UNPAM
            </h2>
            <p className="text-sm text-text-inverse-muted leading-relaxed">
              <strong className="text-text-inverse font-semibold">Universitas Pamulang (UNPAM)</strong> merupakan
              perguruan tinggi swasta terkemuka di Tangerang Selatan, Banten, yang berkomitmen menghadirkan pendidikan
              tinggi berkualitas, humanis, religius, dan terjangkau bagi seluruh lapisan masyarakat.
            </p>
            <p className="text-sm text-text-inverse-muted leading-relaxed">
              Melalui ekosistem digital <strong>SIPO Multi-Tenant</strong>, UNPAM mendukung pengelolaan rekrutmen
              Organisasi Kemahasiswaan (BEM, Himpunan Mahasiswa, dan UKM) secara transparan, modern, dan terisolasi
              aman bagi setiap pengurus.
            </p>
          </div>
        </div>

        {/* Highlight Pilar Kemahasiswaan */}
        <ul className="flex flex-col gap-3 border-t border-border-inverse pt-6 text-xs text-text-inverse-muted">
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent-gold mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-text-inverse">Isolasi Multi-Tenant Ketat:</strong> Data pendaftar dan KTM tiap
              ORMAWA terlindungi eksklusif per organisasi.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Building2 className="h-4 w-4 shrink-0 text-accent-gold mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-text-inverse">Manajemen Periode &amp; Kuota:</strong> Pengurus dapat mengatur
              profil, jadwal buka/tutup, serta kuota anggota secara mandiri.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Award className="h-4 w-4 shrink-0 text-accent-gold mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-text-inverse">Akuntabilitas &amp; Audit Log:</strong> Setiap keputusan seleksi
              tercatat otomatis demi tata kelola kemahasiswaan UNPAM yang unggul.
            </span>
          </li>
        </ul>
      </aside>

      {/* SISI KANAN: Panel Form Autentikasi Staf / ORMAWA */}
      <div className="lg:col-span-7 bg-surface p-6 sm:p-8 lg:p-10 flex flex-col justify-center gap-6">
        {/* Header Form */}
        <div className="flex items-start gap-3.5 border-b border-border pb-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-subtle border border-primary-border text-primary">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="heading-admin-login" className="text-xl font-bold text-text-primary leading-snug">
              Autentikasi Staf / ORMAWA
            </h2>
            <p className="text-sm text-text-secondary mt-1">
              Masuk menggunakan akun pengurus ORMAWA atau Super Admin Rektorat UNPAM untuk mengelola seleksi anggota.
            </p>
          </div>
        </div>

        {/* Formulir Login */}
        <form onSubmit={handleLogin} noValidate className="flex flex-col gap-4">
          {/* Kolom Username */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-login-username" className="text-sm font-semibold text-text-primary">
              Username Staff
            </label>
            <div className="relative">
              <input
                id="admin-login-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                placeholder="Contoh: admin_bem"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface pl-10 pr-4 py-2.5 text-sm font-medium text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus:border-primary"
              />
              <User
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Kolom Password */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-login-password" className="text-sm font-semibold text-text-primary">
              Password / Sandi
            </label>
            <div className="relative">
              <input
                id="admin-login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Masukkan kata sandi akun Anda"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface pl-10 pr-12 py-2.5 text-sm font-medium text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus:border-primary"
              />
              <Lock
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-sm text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="w-full min-h-[48px] mt-1 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active py-3 px-5 text-sm font-bold text-primary-foreground shadow-card transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memverifikasi masuk...</span>
              </>
            ) : (
              <span>Masuk ke Dashboard</span>
            )}
          </button>
        </form>

        {/* Info Cepat Akun Default Multi-Tenant */}
        <div className="rounded-md bg-surface-subtle p-4 border border-border flex flex-col gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
            <KeyRound className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>Kredensial Pengujian Multi-Tenant</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-text-secondary">
            <div className="rounded-sm bg-surface border border-border p-2.5">
              <strong className="text-text-primary block">1. BEM Universitas</strong>
              <span className="block mt-1 tabular-nums">
                User: <code className="font-mono font-bold text-primary">admin_bem</code> • Pass:{" "}
                <code className="font-mono font-bold text-text-primary">bem123</code>
              </span>
            </div>
            <div className="rounded-sm bg-surface border border-border p-2.5">
              <strong className="text-text-primary block">2. HIMTIF (Informatika)</strong>
              <span className="block mt-1 tabular-nums">
                User: <code className="font-mono font-bold text-primary">admin_himtif</code> • Pass:{" "}
                <code className="font-mono font-bold text-text-primary">himtif123</code>
              </span>
            </div>
            <div className="rounded-sm bg-surface border border-border p-2.5">
              <strong className="text-text-primary block">3. MAPALA (Pecinta Alam)</strong>
              <span className="block mt-1 tabular-nums">
                User: <code className="font-mono font-bold text-primary">admin_mapala</code> • Pass:{" "}
                <code className="font-mono font-bold text-text-primary">mapala123</code>
              </span>
            </div>
            <div className="rounded-sm bg-primary-subtle border border-primary-border p-2.5">
              <strong className="text-primary block">4. Super Admin (Rektorat)</strong>
              <span className="block mt-1 tabular-nums">
                User: <code className="font-mono font-bold text-primary">superadmin</code> • Pass:{" "}
                <code className="font-mono font-bold text-text-primary">superadmin123</code>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Notifikasi Mengambang */}
      <FloatingAlertModal
        open={Boolean(alertModal)}
        variant={alertModal?.variant ?? "info"}
        title={alertModal?.title ?? ""}
        message={alertModal?.message ?? ""}
        note={alertModal?.note}
        confirmLabel={alertModal?.confirmLabel}
        onClose={() => setAlertModal(null)}
      />
    </section>
  );
}
