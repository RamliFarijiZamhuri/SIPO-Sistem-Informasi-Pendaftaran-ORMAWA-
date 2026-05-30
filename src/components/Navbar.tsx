import React, { useState } from "react";
import { GraduationCap, ShieldCheck, ClipboardCheck, PencilLine, Menu, X } from "lucide-react";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isAdminLoggedIn: boolean;
  onLogout: () => void;
}

export default function Navbar({ activeTab, setActiveTab, isAdminLoggedIn, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false); // Tutup menu mobile setelah klik
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900 border-b border-slate-800 text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo & Judul Sistem */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500 text-slate-950">
            <GraduationCap className="h-6 w-6 font-bold" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
              ORMAWA <span className="text-teal-400">Pendaftaran</span>
            </h1>
            <p className="text-2xs text-slate-400 leading-none">
              Sistem Informasi Pendaftaran Online • v1.0
            </p>
          </div>
          <div className="sm:hidden">
            <h1 className="text-sm font-bold tracking-tight text-slate-100">
              ORMAWA
            </h1>
          </div>
        </div>

        {/* Menu Navigasi Tabs - Desktop */}
        <nav className="hidden md:flex space-x-1 rounded-xl bg-slate-950/60 p-1 border border-slate-800/80">
          <button
            onClick={() => handleTabClick("daftar")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "daftar"
                ? "bg-teal-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" />
            <span>Daftar Baru</span>
          </button>
          
          <button
            onClick={() => handleTabClick("cek-status")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "cek-status"
                ? "bg-teal-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Cek Status</span>
          </button>

          <button
            onClick={() => handleTabClick("admin")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "admin"
                ? "bg-teal-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin {isAdminLoggedIn && "✓"}</span>
          </button>
        </nav>

        {/* Tombol Logout Desktop */}
        {isAdminLoggedIn && activeTab === "admin" && (
          <button
            onClick={onLogout}
            className="hidden md:block rounded-lg border border-red-500/30 bg-red-950/20 px-3 py-1.5 text-xs font-semibold text-red-400 transition-all hover:bg-red-950/40 hover:text-red-300"
          >
            Keluar Admin
          </button>
        )}

        {/* Hamburger Menu Button - Mobile */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg hover:bg-slate-800 transition"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Menu - Slide Down */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950/95 animate-in fade-in slide-in-from-top-2">
          <nav className="flex flex-col p-4 space-y-2">
            <button
              onClick={() => handleTabClick("daftar")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-3 text-sm font-semibold transition-all w-full text-left ${
                activeTab === "daftar"
                  ? "bg-teal-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <PencilLine className="h-4 w-4" />
              <span>Daftar Baru</span>
            </button>
            
            <button
              onClick={() => handleTabClick("cek-status")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-3 text-sm font-semibold transition-all w-full text-left ${
                activeTab === "cek-status"
                  ? "bg-teal-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Cek Status</span>
            </button>

            <button
              onClick={() => handleTabClick("admin")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-3 text-sm font-semibold transition-all w-full text-left ${
                activeTab === "admin"
                  ? "bg-teal-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin {isAdminLoggedIn && "✓"}</span>
            </button>

            {isAdminLoggedIn && activeTab === "admin" && (
              <>
                <div className="border-t border-slate-800 my-2"></div>
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded-lg px-4 py-3 text-sm font-semibold text-red-400 hover:bg-red-950/40 transition-all w-full text-left border border-red-500/30 bg-red-950/20"
                >
                  <span>Keluar Admin</span>
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
