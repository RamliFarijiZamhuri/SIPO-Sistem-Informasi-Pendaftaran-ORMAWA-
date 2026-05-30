import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar.js";
import PendaftaranForm from "./components/PendaftaranForm.js";
import CekStatus from "./components/CekStatus.js";
import AdminLogin from "./components/AdminLogin.js";
import AdminDashboard from "./components/AdminDashboard.js";
import SuperAdminDashboard from "./components/SuperAdminDashboard.js";
import { GraduationCap } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState("daftar");
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>("");
  const [adminNamaOrmawa, setAdminNamaOrmawa] = useState<string>("");

  // Membaca ulang sesi login Admin dari LocalStorage saat inisialisasi aplikasi
  useEffect(() => {
    const savedToken = localStorage.getItem("ormawa_admin_token");
    const savedUser = localStorage.getItem("ormawa_admin_user");
    const savedOrmawa = localStorage.getItem("ormawa_admin_nama_ormawa");
    if (savedToken && savedUser && savedOrmawa) {
      setAdminToken(savedToken);
      setAdminUsername(savedUser);
      setAdminNamaOrmawa(savedOrmawa);
    }
  }, []);

  // Handler Sukses Login Admin
  const handleLoginSuccess = (token: string, username: string, _id_ormawa: number, nama_ormawa: string) => {
    setAdminToken(token);
    setAdminUsername(username);
    setAdminNamaOrmawa(nama_ormawa);
    localStorage.setItem("ormawa_admin_token", token);
    localStorage.setItem("ormawa_admin_user", username);
    localStorage.setItem("ormawa_admin_nama_ormawa", nama_ormawa);
  };

  // Handler Logout / Keluar Sesi Admin
  const handleLogout = () => {
    setAdminToken(null);
    setAdminUsername("");
    setAdminNamaOrmawa("");
    localStorage.removeItem("ormawa_admin_token");
    localStorage.removeItem("ormawa_admin_user");
    localStorage.removeItem("ormawa_admin_nama_ormawa");
  };

  // Logika Render Konten Utama berdasarkan Tab yang Aktif
  const renderContent = () => {
    switch (activeTab) {
      case "daftar":
        return <PendaftaranForm />;
      
      case "cek-status":
        return <CekStatus />;
      
      case "admin":
        if (adminToken) {
          if (adminUsername === "superadmin") {
            return (
              <SuperAdminDashboard 
                adminToken={adminToken} 
                adminUsername={adminUsername} 
                onLogout={handleLogout}
              />
            );
          }
          return (
            <AdminDashboard 
              adminToken={adminToken} 
              adminUsername={adminUsername} 
              adminNamaOrmawa={adminNamaOrmawa}
            />
          );
        } else {
          return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
        }
      
      default:
        return <PendaftaranForm />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      
      {/* Header Navigation Bar */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isAdminLoggedIn={!!adminToken}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          
          {/* Banner Informasi Welcome */}
          {activeTab === "daftar" && (
            <div className="relative mb-8 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-850 p-6 shadow-sm border border-slate-800 text-white overflow-hidden">
              <div className="relative z-10 max-w-lg">
                <span className="rounded-full bg-teal-500/20 border border-teal-500/30 px-3 py-1 text-2xs font-extrabold uppercase tracking-wider text-teal-400">
                  OPEN REGISTRATION 2026/2027
                </span>
                <h2 className="text-xl font-extrabold tracking-tight text-white mt-2.5 sm:text-2xl font-sans">
                  Sistem Informasi Pendaftaran Online Ormawa (SIPO v1.1 Multi-Tenant)
                </h2>
                <p className="mt-2 text-2xs text-slate-350 leading-relaxed font-sans">
                  Mari bergabung bersama salah satu Organisasi Kemahasiswaan di kampus. Data pendaftaran Anda akan terkirim secara aman dan terenkripsi khusus untuk admin ormawa bersangkutan.
                </p>
              </div>
              
              {/* Desain Latar Belakang Geometris */}
              <div className="absolute top-1/2 right-10 -translate-y-1/2 opacity-10 hidden lg:block select-none">
                <GraduationCap className="h-44 w-44 text-white" />
              </div>
            </div>
          )}

          {/* Render Konten Tab yang Terpilih */}
          <div className="transition-all duration-300">
            {renderContent()}
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Sistem Pendaftaran Online Multi-Tenant ORMAWA. All rights reserved.</p>
          <div className="flex justify-center gap-4 text-2xs font-semibold text-slate-500">
            <span>Universitas Terakreditasi Unggul</span>
            <span>•</span>
            <span className="text-teal-600 font-bold">Secure Tenant Database ✓</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
