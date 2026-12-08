import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar.js";
import OrmawaCatalog from "./components/OrmawaCatalog.js";
import PendaftaranForm from "./components/PendaftaranForm.js";
import CekStatus, { CekStatusPrefill } from "./components/CekStatus.js";
import AdminLogin from "./components/AdminLogin.js";
import AdminDashboard from "./components/AdminDashboard.js";
import SuperAdminDashboard from "./components/SuperAdminDashboard.js";
import { Admin } from "./types.js";
import { GraduationCap, Loader2 } from "lucide-react";

const VALID_TABS = ["katalog", "daftar", "cek-status", "admin"] as const;

function getInitialTabFromHash(): string {
  if (typeof window === "undefined") return "katalog";
  const hash = window.location.hash.replace(/^#/, "").trim();
  return (VALID_TABS as readonly string[]).includes(hash) ? hash : "katalog";
}

export default function App() {
  const [activeTab, setActiveTabState] = useState<string>(getInitialTabFromHash);
  const [preselectedOrmawaId, setPreselectedOrmawaId] = useState<string>("");
  const [cekStatusPrefill, setCekStatusPrefill] = useState<CekStatusPrefill | null>(null);
  const [adminUser, setAdminUser] = useState<Admin | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const setActiveTab = (tab: string) => {
    const safeTab = (VALID_TABS as readonly string[]).includes(tab) ? tab : "katalog";
    setActiveTabState(safeTab);
    if (typeof window !== "undefined" && window.location.hash !== `#${safeTab}`) {
      window.history.replaceState(null, "", `#${safeTab}`);
    }
  };

  // Sinkronkan tab dengan URL hash agar refresh halaman / navigasi browser tidak melompat kembali ke katalog
  useEffect(() => {
    const onHashChange = () => {
      setActiveTabState(getInitialTabFromHash());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Memulihkan sesi login Admin langsung dari server menggunakan HttpOnly Cookie (tanpa localStorage)
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch("/api/admin/me", {
          method: "GET",
          credentials: "include"
        });
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.admin) {
            setAdminUser(result.admin);
          }
        }
      } catch (err) {
        console.error("Gagal memeriksa sesi admin:", err);
      } finally {
        setCheckingSession(false);
      }
    };
    checkSession();
  }, []);

  // Handler Sukses Login Admin
  const handleLoginSuccess = (admin: Admin) => {
    setAdminUser(admin);
    setActiveTab("admin");
  };

  // Handler Logout / Keluar Sesi Admin (mencabut token di server + menghapus HttpOnly Cookie)
  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include"
      });
    } catch (err) {
      console.error("Gagal menghubungi endpoint logout:", err);
    } finally {
      setAdminUser(null);
    }
  };

  const handleSelectOrmawaToRegister = (idOrmawa: number) => {
    setPreselectedOrmawaId(String(idOrmawa));
    setActiveTab("daftar");
  };

  const handleGoToCekStatus = (prefill: { nim: string; idOrmawa: string; kodeRegistrasi: string }) => {
    setCekStatusPrefill(prefill);
    setActiveTab("cek-status");
  };

  // Logika Render Konten Utama berdasarkan Tab yang Aktif
  const renderContent = () => {
    switch (activeTab) {
      case "katalog":
        return <OrmawaCatalog onSelectOrmawaToRegister={handleSelectOrmawaToRegister} />;

      case "daftar":
        return (
          <PendaftaranForm
            initialOrmawaId={preselectedOrmawaId}
            onGoToCekStatus={handleGoToCekStatus}
          />
        );
      
      case "cek-status":
        return <CekStatus initialSearch={cekStatusPrefill} />;
      
      case "admin":
        if (checkingSession) {
          return (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-teal-500" />
              <span className="text-xs font-semibold">Memeriksa sesi autentikasi...</span>
            </div>
          );
        }
        if (adminUser) {
          if (adminUser.username === "superadmin") {
            return (
              <SuperAdminDashboard 
                adminUsername={adminUser.username} 
                onLogout={handleLogout}
              />
            );
          }
          return (
            <AdminDashboard 
              adminUsername={adminUser.username} 
              adminNamaOrmawa={adminUser.nama_ormawa}
              onLogout={handleLogout}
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
    <div className="min-h-screen bg-bg flex flex-col text-text-primary">
      {/* Header Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdminLoggedIn={!!adminUser}
      />

      {/* Main Content Area */}
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {/* Banner Informasi Welcome (hanya pada tab Katalog agar Daftar & Cek Status langsung fokus pada 2-sisi) */}
          {activeTab === "katalog" && (
            <div className="relative mb-8 rounded-lg bg-surface-inverse p-6 sm:p-8 shadow-card border border-border-inverse text-text-inverse overflow-hidden">
              <div className="relative z-10 max-w-2xl">
                <span className="inline-block rounded-full bg-surface-inverse-hover border border-border-inverse px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-accent-gold">
                  Open Registration 2026/2027 • Universitas Pamulang
                </span>
                <h2 className="text-xl font-extrabold tracking-tight text-text-inverse mt-3 sm:text-2xl">
                  Sistem Informasi Pendaftaran Online ORMAWA (SIPO v1.1 Multi-Tenant)
                </h2>
                <p className="mt-2 text-sm text-text-inverse-muted leading-relaxed">
                  Temukan Organisasi Kemahasiswaan Universitas Pamulang yang sesuai dengan minat dan bakat Anda. Data pendaftaran terkirim aman dan terisolasi khusus bagi pengurus ORMAWA tujuan.
                </p>
              </div>

              {/* Desain Latar Belakang Geometris */}
              <div className="absolute top-1/2 right-10 -translate-y-1/2 opacity-15 hidden lg:block select-none" aria-hidden="true">
                <GraduationCap className="h-44 w-44 text-accent-gold" />
              </div>
            </div>
          )}

          {/* Render Konten Tab yang Terpilih */}
          <div>{renderContent()}</div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-surface border-t border-border py-6 text-center text-xs text-text-muted">
        <div className="mx-auto max-w-7xl px-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SIPO Multi-Tenant ORMAWA — Universitas Pamulang. All rights reserved.</p>
          <div className="flex justify-center gap-3 text-xs font-semibold text-text-secondary">
            <span>Yayasan Sasmita Jaya</span>
            <span aria-hidden="true">•</span>
            <span className="text-primary font-bold">Secure Tenant Database</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
