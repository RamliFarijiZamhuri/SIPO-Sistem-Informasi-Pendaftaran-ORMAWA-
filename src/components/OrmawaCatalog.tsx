import React, { useState, useEffect } from "react";
import {
  Building2,
  Calendar,
  Users,
  Target,
  ClipboardList,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Lock,
  RefreshCw
} from "lucide-react";
import { Ormawa } from "../types.js";
import FloatingAlertModal, { FloatingAlertState } from "./FloatingAlertModal.js";

interface OrmawaCatalogProps {
  onSelectOrmawaToRegister: (idOrmawa: number) => void;
}

function formatDateID(dateStr: string): string {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export default function OrmawaCatalog({ onSelectOrmawaToRegister }: OrmawaCatalogProps) {
  const [ormawaList, setOrmawaList] = useState<Ormawa[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [alertModal, setAlertModal] = useState<FloatingAlertState | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchOrmawas = async () => {
    setLoading(true);
    setHasError(false);
    try {
      const response = await fetch("/api/ormawa", { credentials: "include" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat katalog ORMAWA.");
      }
      setOrmawaList(result.data || []);
    } catch (err: any) {
      console.error("Gagal memuat katalog ORMAWA:", err);
      const errMsg = err.message || "Tidak dapat terhubung ke server.";
      setHasError(true);
      setAlertModal({
        variant: "error",
        title: "Gagal Memuat Katalog ORMAWA",
        message: errMsg,
        retryLabel: "Coba Lagi",
        onRetry: fetchOrmawas,
        confirmLabel: "Tutup"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrmawas();
  }, []);

  const getStatusBadge = (orm: Ormawa) => {
    switch (orm.status_pendaftaran) {
      case "Dibuka":
        return "bg-success-bg text-success-text border-success-border";
      case "Kuota Penuh":
        return "bg-danger-bg text-danger-text border-danger-border";
      case "Belum Dibuka":
        return "bg-info-bg text-info-text border-info-border";
      case "Sudah Berakhir":
        return "bg-surface-subtle text-text-secondary border-border-strong";
      default:
        return "bg-warning-bg text-warning-text border-warning-border";
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header Katalog */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-surface p-6 rounded-lg border border-border shadow-card">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-extrabold text-text-primary">Katalog &amp; Profil ORMAWA UNPAM</h2>
          </div>
          <p className="text-sm text-text-secondary mt-1 leading-relaxed">
            Pelajari visi &amp; misi, syarat pendaftaran, jadwal rekrutmen, serta sisa kuota masing-masing organisasi mahasiswa sebelum mendaftar.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrmawas}
          disabled={loading}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-text-primary hover:bg-surface-subtle transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>Segarkan Katalog</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 bg-surface rounded-lg border border-border gap-3 text-text-secondary">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          <span className="text-sm font-semibold">Memuat profil seluruh ORMAWA...</span>
        </div>
      ) : hasError ? (
        <div className="p-10 text-center bg-surface rounded-lg border border-border shadow-card flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle border border-border text-text-muted">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-text-secondary">
            Daftar ORMAWA belum berhasil dimuat. Silakan coba muat ulang katalog.
          </p>
          <button
            type="button"
            onClick={fetchOrmawas}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-primary-foreground shadow-card transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang Katalog</span>
          </button>
        </div>
      ) : ormawaList.length === 0 ? (
        <div className="p-12 text-center bg-surface rounded-lg border border-border text-text-muted text-sm font-medium">
          Belum ada organisasi kemahasiswaan yang terdaftar saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ormawaList.map((orm) => {
            const kuotaPct = Math.min(100, Math.round((orm.jumlah_pendaftar / Math.max(1, orm.kuota_pendaftar)) * 100));
            const isExpanded = expandedId === orm.id_ormawa;

            return (
              <article
                key={orm.id_ormawa}
                className="flex flex-col justify-between bg-surface rounded-lg border border-border shadow-card hover:border-primary-border transition overflow-hidden"
              >
                <div className="p-6 flex flex-col gap-4">
                  {/* Top Bar: Nama & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-text-primary leading-snug">
                      {orm.nama_ormawa}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold shrink-0 ${getStatusBadge(orm)}`}
                    >
                      {orm.bisa_daftar ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{orm.status_pendaftaran}</span>
                    </span>
                  </div>

                  {/* Deskripsi */}
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {orm.deskripsi || "Belum ada deskripsi organisasi."}
                  </p>

                  {/* Info Periode & Kuota */}
                  <div className="rounded-md bg-surface-subtle border border-border p-3.5 flex flex-col gap-2.5 text-xs">
                    <div className="flex items-center justify-between text-text-secondary">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        Periode
                      </span>
                      <span className="tabular-nums font-bold text-text-primary">
                        {formatDateID(orm.tgl_buka)} – {formatDateID(orm.tgl_tutup)}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-text-secondary">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          Sisa Kuota
                        </span>
                        <span className="tabular-nums font-bold text-text-primary">
                          {orm.sisa_kuota} / {orm.kuota_pendaftar} kursi
                        </span>
                      </div>
                      <div className="w-full h-2 bg-border rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            kuotaPct >= 100
                              ? "bg-danger"
                              : kuotaPct >= 80
                                ? "bg-warning"
                                : "bg-primary"
                          }`}
                          style={{ width: `${kuotaPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Detail Visi Misi & Syarat */}
                  <div className="flex flex-col gap-3 border-t border-border pt-3.5">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                        <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>Visi &amp; Misi</span>
                      </div>
                      <p className={`text-xs text-text-secondary leading-relaxed whitespace-pre-line ${isExpanded ? "" : "line-clamp-3"}`}>
                        {orm.visi_misi || "Informasi visi & misi belum ditambahkan."}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                        <ClipboardList className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>Syarat Pendaftaran</span>
                      </div>
                      <p className={`text-xs text-text-secondary leading-relaxed whitespace-pre-line ${isExpanded ? "" : "line-clamp-3"}`}>
                        {orm.syarat_pendaftaran || "Mahasiswa aktif dengan KTM valid."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : orm.id_ormawa)}
                      className="text-left text-xs font-bold text-primary hover:text-primary-hover cursor-pointer w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {isExpanded ? "Sembunyikan rincian" : "Lihat rincian lengkap"}
                    </button>
                  </div>
                </div>

                {/* Footer CTA */}
                <div className="px-6 py-4 bg-surface-subtle border-t border-border">
                  <button
                    type="button"
                    disabled={!orm.bisa_daftar}
                    onClick={() => onSelectOrmawaToRegister(orm.id_ormawa)}
                    className={`w-full min-h-[44px] flex items-center justify-center gap-1.5 rounded-md py-2.5 px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      orm.bisa_daftar
                        ? "bg-primary hover:bg-primary-hover active:bg-primary-active text-primary-foreground shadow-card cursor-pointer"
                        : "bg-border text-text-secondary cursor-not-allowed"
                    }`}
                  >
                    {orm.bisa_daftar ? (
                      <>
                        <span>Daftar ke ORMAWA Ini</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    ) : (
                      <span>Pendaftaran {orm.status_pendaftaran}</span>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Notifikasi Mengambang */}
      <FloatingAlertModal
        open={Boolean(alertModal)}
        variant={alertModal?.variant ?? "info"}
        title={alertModal?.title ?? ""}
        message={alertModal?.message ?? ""}
        retryLabel={alertModal?.retryLabel}
        onRetry={alertModal?.onRetry}
        confirmLabel={alertModal?.confirmLabel}
        onClose={() => setAlertModal(null)}
      />
    </div>
  );
}
