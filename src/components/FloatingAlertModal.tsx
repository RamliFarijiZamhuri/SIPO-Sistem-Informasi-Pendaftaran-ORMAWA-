import React, { useEffect, useId, useRef, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Info,
  X,
  RefreshCw,
  Copy,
  Check
} from "lucide-react";

export type FloatingAlertVariant = "success" | "error" | "warning" | "info";

export interface FloatingAlertState {
  variant: FloatingAlertVariant;
  title: string;
  message: string;
  note?: string;
  highlightLabel?: string;
  highlightCode?: string;
  confirmLabel?: string;
  confirmTone?: "primary" | "danger";
  cancelLabel?: string;
  onConfirm?: () => void;
  retryLabel?: string;
  onRetry?: () => void;
}

interface FloatingAlertModalProps {
  open: boolean;
  variant: FloatingAlertVariant;
  title: string;
  message: string;
  note?: string;
  highlightLabel?: string;
  highlightCode?: string;
  confirmLabel?: string;
  confirmTone?: "primary" | "danger";
  cancelLabel?: string;
  onConfirm?: () => void;
  retryLabel?: string;
  onRetry?: () => void;
  onClose: () => void;
}

const VARIANT_STYLES: Record<
  FloatingAlertVariant,
  {
    iconBg: string;
    noteBox: string;
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }
> = {
  success: {
    iconBg: "bg-success-bg border-success-border text-success-text",
    noteBox: "bg-success-bg border-success-border text-success-text",
    Icon: CheckCircle2
  },
  error: {
    iconBg: "bg-danger-bg border-danger-border text-danger-text",
    noteBox: "bg-danger-bg border-danger-border text-danger-text",
    Icon: AlertCircle
  },
  warning: {
    iconBg: "bg-warning-bg border-warning-border text-warning-text",
    noteBox: "bg-warning-bg border-warning-border text-warning-text",
    Icon: ShieldAlert
  },
  info: {
    iconBg: "bg-info-bg border-info-border text-info-text",
    noteBox: "bg-info-bg border-info-border text-info-text",
    Icon: Info
  }
};

export default function FloatingAlertModal({
  open,
  variant,
  title,
  message,
  note,
  highlightLabel,
  highlightCode,
  confirmLabel = "Mengerti",
  confirmTone = "primary",
  cancelLabel,
  onConfirm,
  retryLabel = "Coba Lagi",
  onRetry,
  onClose
}: FloatingAlertModalProps) {
  const titleId = useId();
  const descId = useId();
  const primaryBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;

    setCopied(false);
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    primaryBtnRef.current?.focus();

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

  const { iconBg, noteBox, Icon } = VARIANT_STYLES[variant];

  const handlePrimaryClick = () => {
    if (onConfirm) {
      const confirmCallback = onConfirm;
      onClose();
      confirmCallback();
      return;
    }
    onClose();
  };

  const handleRetryClick = () => {
    if (!onRetry) return;
    const retryCallback = onRetry;
    onClose();
    retryCallback();
  };

  const handleCopyCode = () => {
    if (!highlightCode) return;
    navigator.clipboard?.writeText(highlightCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const primaryButtonClass =
    confirmTone === "danger"
      ? "bg-danger hover:opacity-90 active:opacity-80 text-danger-foreground"
      : "bg-primary hover:bg-primary-hover active:bg-primary-active text-primary-foreground";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-lg bg-surface border border-border shadow-modal p-6 flex flex-col gap-5"
      >
        {/* Tombol Tutup Pojok Kanan */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela notifikasi"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-sm text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Ikon, Judul, & Pesan Utama */}
        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <div className={`flex h-14 w-14 items-center justify-center rounded-full border ${iconBg}`}>
            <Icon className="h-7 w-7" aria-hidden={true} />
          </div>
          <h3 id={titleId} className="text-lg font-extrabold text-text-primary leading-snug px-4">
            {title}
          </h3>
          <p id={descId} className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>

        {/* Highlight Kode (Opsional, misal Kode Registrasi Unik) */}
        {highlightCode && (
          <div className="rounded-md bg-primary-subtle border-2 border-dashed border-primary-border p-4 flex flex-col items-center gap-2 text-center">
            {highlightLabel && (
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                {highlightLabel}
              </span>
            )}
            <span className="font-mono text-2xl font-extrabold text-text-primary tracking-wider tabular-nums">
              {highlightCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="mt-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md border border-primary-border bg-surface px-3.5 py-1.5 text-xs font-bold text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kode Berhasil Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Catatan Tambahan (Opsional) */}
        {note && (
          <div className={`rounded-md border px-4 py-3 flex items-start gap-2.5 text-xs ${noteBox}`}>
            <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{note}</p>
          </div>
        )}

        {/* Tombol Aksi */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
          {cancelLabel && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-md border border-border-strong bg-surface hover:bg-surface-subtle px-4 py-2.5 text-sm font-bold text-text-primary transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {cancelLabel}
            </button>
          )}

          {onRetry && (
            <button
              type="button"
              onClick={handleRetryClick}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md border border-primary-border bg-primary-subtle hover:bg-surface-subtle px-4 py-2.5 text-sm font-bold text-primary transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{retryLabel}</span>
            </button>
          )}

          <button
            ref={primaryBtnRef}
            type="button"
            onClick={handlePrimaryClick}
            className={`flex-1 min-h-[44px] rounded-md px-5 py-2.5 text-sm font-bold shadow-card transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${primaryButtonClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
