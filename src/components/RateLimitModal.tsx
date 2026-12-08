import React, { useEffect, useRef } from "react";
import { ShieldAlert, Clock, X } from "lucide-react";

interface RateLimitModalProps {
  open: boolean;
  message: string;
  onClose: () => void;
}

export default function RateLimitModal({ open, message, onClose }: RateLimitModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rate-limit-modal-title"
        aria-describedby="rate-limit-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-lg bg-surface border border-border shadow-modal p-6 flex flex-col gap-5"
      >
        {/* Tombol Tutup Pojok Kanan */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup peringatan batas percobaan"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-sm text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Ikon & Judul */}
        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-warning-bg border border-warning-border text-warning-text">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 id="rate-limit-modal-title" className="text-lg font-extrabold text-text-primary">
            Batas Percobaan Tercapai
          </h3>
          <p id="rate-limit-modal-desc" className="text-sm text-text-secondary leading-relaxed">
            {message ||
              "Terlalu banyak percobaan login atau pengecekan status. Silakan tunggu 15 menit sebelum mencoba lagi."}
          </p>
        </div>

        {/* Info Keamanan Singkat */}
        <div className="rounded-md bg-warning-bg border border-warning-border px-4 py-3 flex items-start gap-2.5 text-xs text-warning-text">
          <Clock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            Pembatasan sementara ini diterapkan otomatis oleh sistem keamanan SIPO UNPAM untuk melindungi akun dan privasi data pendaftar.
          </p>
        </div>

        {/* Tombol Aksi */}
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}
