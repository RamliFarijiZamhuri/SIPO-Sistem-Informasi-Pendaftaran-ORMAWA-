import React, { useState } from "react";
import { GraduationCap, ShieldCheck, ClipboardCheck, PencilLine, Building2, Menu, X } from "lucide-react";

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
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-surface-inverse border-b border-border-inverse text-text-inverse shadow-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo & Judul Sistem */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-surface-inverse-hover border border-border-inverse text-accent-gold">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-base font-bold tracking-tight text-text-inverse sm:text-lg leading-tight">
              ORMAWA <span className="text-accent-gold">UNPAM</span>
            </h1>
            <p className="text-xs text-text-inverse-muted leading-none mt-0.5">
              Sistem Informasi Pendaftaran Online • v1.1
            </p>
          </div>
          <div className="sm:hidden">
            <h1 className="text-sm font-bold tracking-tight text-text-inverse">
              ORMAWA <span className="text-accent-gold">UNPAM</span>
            </h1>
          </div>
        </div>

        {/* Menu Navigasi Tabs - Desktop */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center space-x-1 rounded-md bg-surface-inverse-hover/80 p-1 border border-border-inverse"
        >
          <button
            type="button"
            onClick={() => handleTabClick("katalog")}
            className={`min-h-[38px] flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold ${
              activeTab === "katalog"
                ? "bg-surface text-primary shadow-card"
                : "text-text-inverse hover:bg-surface-inverse-hover"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Katalog ORMAWA</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("daftar")}
            className={`min-h-[38px] flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold ${
              activeTab === "daftar"
                ? "bg-surface text-primary shadow-card"
                : "text-text-inverse hover:bg-surface-inverse-hover"
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daftar Baru</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("cek-status")}
            className={`min-h-[38px] flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold ${
              activeTab === "cek-status"
                ? "bg-surface text-primary shadow-card"
                : "text-text-inverse hover:bg-surface-inverse-hover"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cek Status</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("admin")}
            className={`min-h-[38px] flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold ${
              activeTab === "admin"
                ? "bg-surface text-primary shadow-card"
                : "text-text-inverse hover:bg-surface-inverse-hover"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Portal Admin{isAdminLoggedIn ? " (Aktif)" : ""}</span>
          </button>
        </nav>

        {/* Tombol Logout Desktop */}
        {isAdminLoggedIn && activeTab === "admin" && (
          <button
            type="button"
            onClick={onLogout}
            className="hidden md:inline-flex min-h-[40px] items-center rounded-sm bg-danger hover:bg-danger-hover px-3.5 py-1.5 text-xs font-bold text-danger-foreground transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
          >
            Keluar Admin
          </button>
        )}

        {/* Hamburger Menu Button - Mobile */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-sm hover:bg-surface-inverse-hover transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
          aria-label="Buka atau tutup menu navigasi"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Menu - Slide Down */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border-inverse bg-surface-inverse-hover">
          <nav aria-label="Navigasi Mobile" className="flex flex-col p-4 space-y-2">
            <button
              type="button"
              onClick={() => handleTabClick("katalog")}
              className={`min-h-[44px] flex items-center gap-2 rounded-sm px-4 py-3 text-sm font-bold transition-all w-full text-left cursor-pointer ${
                activeTab === "katalog"
                  ? "bg-surface text-primary shadow-card"
                  : "text-text-inverse hover:bg-surface-inverse"
              }`}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Katalog ORMAWA</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("daftar")}
              className={`min-h-[44px] flex items-center gap-2 rounded-sm px-4 py-3 text-sm font-bold transition-all w-full text-left cursor-pointer ${
                activeTab === "daftar"
                  ? "bg-surface text-primary shadow-card"
                  : "text-text-inverse hover:bg-surface-inverse"
              }`}
            >
              <PencilLine className="h-4 w-4" aria-hidden="true" />
              <span>Daftar Baru</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("cek-status")}
              className={`min-h-[44px] flex items-center gap-2 rounded-sm px-4 py-3 text-sm font-bold transition-all w-full text-left cursor-pointer ${
                activeTab === "cek-status"
                  ? "bg-surface text-primary shadow-card"
                  : "text-text-inverse hover:bg-surface-inverse"
              }`}
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Cek Status</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("admin")}
              className={`min-h-[44px] flex items-center gap-2 rounded-sm px-4 py-3 text-sm font-bold transition-all w-full text-left cursor-pointer ${
                activeTab === "admin"
                  ? "bg-surface text-primary shadow-card"
                  : "text-text-inverse hover:bg-surface-inverse"
              }`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Portal Admin{isAdminLoggedIn ? " (Aktif)" : ""}</span>
            </button>

            {isAdminLoggedIn && activeTab === "admin" && (
              <>
                <div className="border-t border-border-inverse my-2" />
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] flex items-center gap-2 rounded-sm px-4 py-3 text-sm font-bold text-danger-foreground bg-danger hover:bg-danger-hover transition-all w-full text-left cursor-pointer"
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
