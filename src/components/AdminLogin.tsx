import React, { useState } from "react";
import { Lock, User, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";

interface AdminLoginProps {
  onLoginSuccess: (token: string, username: string, id_ormawa: number, nama_ormawa: string) => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  //state untuk toggle visibilitas password
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!username.trim() || !password) {
      setErrorMessage("Username dan password harus diisi.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: username.trim(),
          password
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal masuk sebagai admin.");
      }

      // Berhasil, berikan token + informasi isolasi ORMAWA ke aplikasi induk
      onLoginSuccess(
        result.token,
        result.admin.username,
        result.admin.id_ormawa,
        result.admin.nama_ormawa
      );

    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Gagal terhubung ke server autentikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-6 animate-fade-in">

      {/* Header Utama Login */}
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-teal-400 shadow-inner">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-800 mt-3 font-sans leading-snug">Autentikasi Staf / ORMAWA</h2>
        <p className="text-2xs text-slate-400 mt-1">
          Pintu masuk terisolasi khusus penyeleksi administrasi ORMAWA masing-masing.
        </p>
      </div>

      {/* Tampilan Pesan Error */}
      {errorMessage && (
        <div className="flex gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-red-800 text-2xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Formulir Login */}
      <form onSubmit={handleLogin} className="flex flex-col gap-4">

        {/* Kolom Username */}
        <div className="flex flex-col gap-1.5">
          <label className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
            Username Staff
          </label>
          <div className="relative">
            <input
              type="text"
              required
              placeholder="Masukkan username admin..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
            />
            <User className="absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Kolom Password */}
        <div className="flex flex-col gap-1.5">
          <label className="text-2xs font-bold text-slate-600 uppercase tracking-wide">
            Password / Sandi
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="Masukkan sandi..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-teal-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              title={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <Lock className="absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Info Cepat Akun Default Multi-Tenant */}
        <div className="rounded-xl bg-slate-50 p-3.5 text-3xs text-slate-500 border border-slate-100 leading-normal flex flex-col gap-1.5 magnet-scroll">
          <span className="font-bold text-slate-700">🔐 Kredensial Pengujian Multi-Tenant:</span>
          <div>
            <strong>1. BEM Universitas Admin:</strong> <br />
            • Username: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">admin_bem</code> • Sandi: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">bem123</code>
          </div>
          <div>
            <strong>2. HMTI (Informatika) Admin:</strong> <br />
            • Username: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">admin_hmti</code> • Sandi: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">hmti123</code>
          </div>
          <div>
            <strong>3. MAPALA (Pecinta Alam) Admin:</strong> <br />
            • Username: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">admin_mapala</code> • Sandi: <code className="font-mono bg-slate-200 px-1 rounded text-slate-850 font-bold">mapala123</code>
          </div>
          <div className="border-t border-slate-200/60 pt-1.5 mt-0.5">
            <strong className="text-teal-700">✨ 4. Super Admin (Manage ORMAWA):</strong> <br />
            • Username: <code className="font-mono bg-emerald-100 px-1 rounded text-emerald-850 font-bold">superadmin</code> • Sandi: <code className="font-mono bg-emerald-100 px-1 rounded text-emerald-850 font-bold font-mono">superadmin123</code>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-teal-400 shadow transition hover:bg-slate-800 active:translate-y-[1px] disabled:bg-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span className="text-white font-medium">Memverifikasi masuk...</span>
            </>
          ) : (
            <span>Masuk Dashboard</span>
          )}
        </button>
      </form>
    </div>
  );
}
