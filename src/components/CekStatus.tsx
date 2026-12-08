import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Loader2,
  Hourglass,
  CheckCircle2,
  XCircle,
  AlertCircle,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  Check,
  GraduationCap,
  FileSearch
} from "lucide-react";
import { StatusSeleksi, Ormawa } from "../types.js";
import RateLimitModal from "./RateLimitModal.js";

interface StatusData {
  nim: string;
  nama: string;
  jurusan: string;
  status_seleksi: StatusSeleksi;
  kode_registrasi?: string;
  created_at: string;
  nama_ormawa: string;
}

export interface CekStatusPrefill {
  nim?: string;
  idOrmawa?: string;
  kodeRegistrasi?: string;
}

interface CekStatusProps {
  initialSearch?: CekStatusPrefill | null;
}

type SearchField = "selectedOrmawa" | "nimInput" | "kodeInput";

const NIM_REGEX = /^[0-9]{10}$/;

export default function CekStatus({ initialSearch }: CekStatusProps) {
  const [ormawaList, setOrmawaList] = useState<Ormawa[]>([]);
  const [loadingOrmawas, setLoadingOrmawas] = useState(true);
  const [showOrmawaSkeleton, setShowOrmawaSkeleton] = useState(false);
  const [ormawaError, setOrmawaError] = useState("");

  const [selectedOrmawa, setSelectedOrmawa] = useState(initialSearch?.idOrmawa || "");
  const [nimInput, setNimInput] = useState(initialSearch?.nim || "");
  const [kodeInput, setKodeInput] = useState(initialSearch?.kodeRegistrasi || "");

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SearchField, string>>>({});
  const [loading, setLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<StatusData | null>(null);
  const [errorState, setErrorState] = useState<{ type: "not_found" | "network"; message: string } | null>(null);
  const [rateLimitMessage, setRateLimitMessage] = useState("");

  const ormawaRef = useRef<HTMLSelectElement>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const kodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearch) {
      if (initialSearch.idOrmawa) setSelectedOrmawa(initialSearch.idOrmawa);
      if (initialSearch.nim) setNimInput(initialSearch.nim);
      if (initialSearch.kodeRegistrasi) setKodeInput(initialSearch.kodeRegistrasi.toUpperCase());
      setFieldErrors({});
      setErrorState(null);
    }
  }, [initialSearch]);

  const fetchOrmawa = async () => {
    setLoadingOrmawas(true);
    setOrmawaError("");
    const timer = window.setTimeout(() => setShowOrmawaSkeleton(true), 350);

    try {
      const response = await fetch("/api/ormawa", { credentials: "include" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat daftar organisasi.");
      }
      setOrmawaList(result.data || []);
    } catch (err: any) {
      console.error("Gagal memuat list ormawa:", err);
      setOrmawaError(err.message || "Gagal memuat daftar organisasi dari server.");
    } finally {
      window.clearTimeout(timer);
      setShowOrmawaSkeleton(false);
      setLoadingOrmawas(false);
    }
  };

  useEffect(() => {
    fetchOrmawa();
  }, []);

  const validateField = (
    field: SearchField,
    overrides?: { selectedOrmawa?: string; nimInput?: string; kodeInput?: string }
  ): string | undefined => {
    const valOrmawa = overrides?.selectedOrmawa ?? selectedOrmawa;
    const valNim = (overrides?.nimInput ?? nimInput).trim();
    const valKode = (overrides?.kodeInput ?? kodeInput).trim().toUpperCase();

    switch (field) {
      case "selectedOrmawa":
        if (!valOrmawa) return "Pilih organisasi (ORMAWA) yang Anda daftarkan.";
        return undefined;
      case "nimInput":
        if (!valNim) return "NIM wajib diisi.";
        if (!NIM_REGEX.test(valNim)) return "NIM harus terdiri dari tepat 10 digit angka.";
        return undefined;
      case "kodeInput":
        if (!valKode) return "Kode Registrasi wajib diisi (contoh: SIPO-A1B2C3).";
        return undefined;
    }
  };

  const setFieldErrorValue = (field: SearchField, message?: string) => {
    setFieldErrors((prev) => {
      if (!message) {
        if (!(field in prev)) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      return { ...prev, [field]: message };
    });
  };

  const handleFieldBlur = (field: SearchField, currentVal: string) => {
    if (currentVal.trim().length === 0 && !fieldErrors[field]) return;
    setFieldErrorValue(field, validateField(field));
  };

  const handleFieldChange = (
    field: SearchField,
    nextVal: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(nextVal);
    if (fieldErrors[field]) {
      setFieldErrorValue(field, validateField(field, { [field]: nextVal }));
    }
  };

  const executeLookup = async () => {
    const cleanNim = nimInput.trim();
    const cleanKode = kodeInput.trim().toUpperCase();

    setLoading(true);
    setErrorState(null);
    setSearchResult(null);

    try {
      const response = await fetch(
        `/api/pendaftaran/status/${cleanNim}?id_ormawa=${encodeURIComponent(selectedOrmawa)}&kode_registrasi=${encodeURIComponent(cleanKode)}`,
        { credentials: "include" }
      );
      const result = await response.json();

      if (response.status === 429) {
        setRateLimitMessage(
          result.message ||
            "Terlalu banyak percobaan login atau pengecekan status. Silakan tunggu 15 menit sebelum mencoba lagi."
        );
        return;
      }

      if (!response.ok) {
        const isNotFoundOrInput = response.status === 404 || response.status === 400;
        setErrorState({
          type: isNotFoundOrInput ? "not_found" : "network",
          message:
            result.message ||
            "Data pendaftaran tidak ditemukan untuk kombinasi ORMAWA, NIM, dan Kode Registrasi tersebut."
        });
        return;
      }

      setSearchResult(result.data);
    } catch (err: any) {
      console.error(err);
      setErrorState({
        type: "network",
        message: "Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi."
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const ordered: SearchField[] = ["selectedOrmawa", "nimInput", "kodeInput"];
    const nextErrors: Partial<Record<SearchField, string>> = {};
    for (const f of ordered) {
      const err = validateField(f);
      if (err) nextErrors[f] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const firstErr = ordered.find((f) => Boolean(nextErrors[f]));
      if (firstErr === "selectedOrmawa") ormawaRef.current?.focus();
      if (firstErr === "nimInput") nimRef.current?.focus();
      if (firstErr === "kodeInput") kodeRef.current?.focus();
      return;
    }

    await executeLookup();
  };

  const renderProgressStepper = (status: StatusSeleksi) => {
    const isFinal = status === "Lolos" || status === "Ditolak";
    const steps: Array<{
      id: number;
      title: string;
      caption: string;
      state: "completed" | "current" | "upcoming" | "rejected";
    }> = [
      {
        id: 1,
        title: "Pendaftaran Terkirim",
        caption: "Berkas & biodata tercatat",
        state: "completed"
      },
      {
        id: 2,
        title: "Verifikasi Berkas",
        caption: isFinal ? "Peninjauan selesai" : "Sedang ditinjau panitia",
        state: isFinal ? "completed" : "current"
      },
      {
        id: 3,
        title: "Hasil Seleksi",
        caption:
          status === "Lolos"
            ? "Dinyatakan Lolos"
            : status === "Ditolak"
              ? "Belum Lolos"
              : "Menunggu keputusan",
        state:
          status === "Lolos"
            ? "current"
            : status === "Ditolak"
              ? "rejected"
              : "upcoming"
      }
    ];

    return (
      <nav
        aria-label="Tahapan Seleksi Pendaftaran"
        className="rounded-md border border-border bg-surface-subtle p-4 sm:p-5"
      >
        <ol className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-2">
          {steps.map((step, idx) => {
            const isActiveStep = step.state === "current" || step.state === "rejected";
            const isCompleted = step.state === "completed";
            const isLast = idx === steps.length - 1;

            const circleClass =
              step.state === "completed"
                ? "bg-success text-success-foreground border-success"
                : step.state === "rejected"
                  ? "bg-danger text-danger-foreground border-danger"
                  : step.state === "current"
                    ? status === "Lolos"
                      ? "bg-success text-success-foreground border-success"
                      : "bg-warning text-warning-foreground border-warning"
                    : "bg-surface text-text-muted border-border-strong";

            return (
              <li
                key={step.id}
                aria-current={isActiveStep ? "step" : undefined}
                className="relative flex sm:flex-col items-start sm:items-center gap-3 sm:gap-2 flex-1 sm:text-center"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`hidden sm:block absolute top-4 left-[calc(50%+18px)] right-[calc(-50%+18px)] h-0.5 ${
                      isCompleted ? "bg-success" : "bg-border"
                    }`}
                  />
                )}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`sm:hidden absolute left-4 top-8 bottom-[-16px] w-0.5 ${
                      isCompleted ? "bg-success" : "bg-border"
                    }`}
                  />
                )}

                <span
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold tabular-nums ${circleClass}`}
                >
                  {step.state === "completed" || (step.id === 3 && status === "Lolos") ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : step.state === "rejected" ? (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </span>

                <div className="min-w-0">
                  <span
                    className={`block text-xs font-bold ${
                      step.state === "upcoming" ? "text-text-muted" : "text-text-primary"
                    }`}
                  >
                    {step.title}
                  </span>
                  <span className="block text-xs text-text-secondary mt-0.5">{step.caption}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>
    );
  };

  const renderStatusCard = (data: StatusData) => {
    switch (data.status_seleksi) {
      case "Pending":
        return (
          <div className="flex flex-col gap-4 rounded-md border border-warning-border bg-warning-bg p-5 text-warning-text">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-surface border border-warning-border text-warning-text shrink-0">
                <Hourglass className="h-6 w-6 motion-safe:animate-pulse" aria-hidden="true" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  Tujuan: {data.nama_ormawa}
                </span>
                <h3 className="text-base font-extrabold">Menunggu Verifikasi (Pending)</h3>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-text-primary">
              Halo <strong>{data.nama}</strong> (<span className="tabular-nums font-semibold">{data.nim}</span>),
              berkas Anda di <strong className="text-primary">{data.nama_ormawa}</strong> sedang diperiksa oleh
              pengurus penilai. Silakan periksa kembali secara berkala.
            </p>
            <div className="border-t border-warning-border/40 pt-3 text-xs flex flex-wrap gap-x-6 gap-y-1">
              <span>
                Program Studi: <strong>{data.jurusan}</strong>
              </span>
              <span className="tabular-nums">
                Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong>
              </span>
            </div>
          </div>
        );

      case "Lolos":
        return (
          <div className="flex flex-col gap-4 rounded-md border border-success-border bg-success-bg p-5 text-success-text">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-surface border border-success-border text-success-text shrink-0">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  Tujuan: {data.nama_ormawa}
                </span>
                <h3 className="text-base font-extrabold">Dinyatakan LOLOS SELEKSI</h3>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-text-primary">
              Selamat <strong>{data.nama}</strong> (<span className="tabular-nums font-semibold">{data.nim}</span>)!
              Anda dinyatakan <strong className="text-success-text">Lolos Seleksi Administrasi</strong> pada organisasi{" "}
              <strong className="text-primary">{data.nama_ormawa}</strong>. Instruksi tahapan berikutnya akan
              disampaikan panitia melalui alamat email Anda.
            </p>
            <div className="border-t border-success-border/40 pt-3 text-xs flex flex-wrap gap-x-6 gap-y-1">
              <span>
                Program Studi: <strong>{data.jurusan}</strong>
              </span>
              <span className="tabular-nums">
                Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong>
              </span>
            </div>
          </div>
        );

      case "Ditolak":
        return (
          <div className="flex flex-col gap-4 rounded-md border border-danger-border bg-danger-bg p-5 text-danger-text">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-surface border border-danger-border text-danger-text shrink-0">
                <XCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  Tujuan: {data.nama_ormawa}
                </span>
                <h3 className="text-base font-extrabold">BELUM LOLOS SELEKSI</h3>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-text-primary">
              Terima kasih atas partisipasi Anda, <strong>{data.nama}</strong> (
              <span className="tabular-nums font-semibold">{data.nim}</span>). Hasil seleksi pendaftaran Anda pada{" "}
              <strong>{data.nama_ormawa}</strong> saat ini <strong className="text-danger-text">Belum Lolos</strong>.
              Tetap semangat mengasah minat dan bakat pada kesempatan berikutnya.
            </p>
            <div className="border-t border-danger-border/40 pt-3 text-xs flex flex-wrap gap-x-6 gap-y-1">
              <span>
                Program Studi: <strong>{data.jurusan}</strong>
              </span>
              <span className="tabular-nums">
                Diajukan pada: <strong>{new Date(data.created_at).toLocaleString("id-ID")}</strong>
              </span>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* SISI KIRI: Panel Pencarian Status */}
      <section
        aria-labelledby="heading-cek-status"
        className="lg:col-span-5 bg-surface rounded-lg shadow-card border border-border flex flex-col gap-6 p-6 sm:p-8"
      >
        <div className="border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-primary-subtle border border-primary-border text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="heading-cek-status" className="text-lg font-extrabold text-text-primary leading-tight">
                Cek Status Seleksi
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Masukkan ORMAWA, NIM, dan Kode Registrasi Anda.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSearch} noValidate className="flex flex-col gap-4">
          {/* Dropdown ORMAWA */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="select-ormawa-check" className="text-sm font-semibold text-text-primary">
              Organisasi (ORMAWA) Tujuan <span className="text-danger-text" aria-hidden="true">*</span>
            </label>

            {ormawaError ? (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-md border border-danger-border bg-danger-bg p-3 text-xs text-danger-text"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{ormawaError}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchOrmawa}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-sm border border-danger-border bg-surface px-3 py-1.5 text-xs font-bold text-danger-text hover:bg-surface-subtle transition cursor-pointer shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            ) : loadingOrmawas && showOrmawaSkeleton ? (
              <div
                aria-busy="true"
                aria-label="Memuat daftar organisasi"
                className="w-full h-11 rounded-md bg-surface-subtle animate-pulse border border-border"
              />
            ) : (
              <select
                ref={ormawaRef}
                id="select-ormawa-check"
                value={selectedOrmawa}
                disabled={loadingOrmawas}
                onChange={(e) => handleFieldChange("selectedOrmawa", e.target.value, setSelectedOrmawa)}
                onBlur={() => handleFieldBlur("selectedOrmawa", selectedOrmawa)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.selectedOrmawa)}
                aria-describedby={fieldErrors.selectedOrmawa ? "error-status-ormawa" : undefined}
                className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm font-semibold text-text-primary transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  fieldErrors.selectedOrmawa
                    ? "border-danger-border bg-danger-bg/40"
                    : "border-border-strong focus:border-primary"
                }`}
              >
                <option value="">
                  {loadingOrmawas ? "Memuat daftar ORMAWA..." : "-- Pilih Organisasi yang Didaftar --"}
                </option>
                {ormawaList.map((orm) => (
                  <option key={orm.id_ormawa} value={orm.id_ormawa}>
                    {orm.nama_ormawa}
                  </option>
                ))}
              </select>
            )}

            {fieldErrors.selectedOrmawa && (
              <p id="error-status-ormawa" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.selectedOrmawa}</span>
              </p>
            )}
          </div>

          {/* Input NIM */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-nim-check" className="text-sm font-semibold text-text-primary">
              Nomor Induk Mahasiswa (NIM) <span className="text-danger-text" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                ref={nimRef}
                id="input-nim-check"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder="Contoh: 1215011234"
                value={nimInput}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                  handleFieldChange("nimInput", digitsOnly, setNimInput);
                }}
                onBlur={() => handleFieldBlur("nimInput", nimInput)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.nimInput)}
                aria-describedby={fieldErrors.nimInput ? "error-status-nim" : undefined}
                className={`w-full min-h-[44px] rounded-md border bg-surface pl-10 pr-4 py-2.5 text-sm font-semibold tabular-nums text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  fieldErrors.nimInput
                    ? "border-danger-border bg-danger-bg/40"
                    : "border-border-strong focus:border-primary"
                }`}
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
            </div>
            {fieldErrors.nimInput && (
              <p id="error-status-nim" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.nimInput}</span>
              </p>
            )}
          </div>

          {/* Input Kode Registrasi Unik */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-kode-check" className="text-sm font-semibold text-text-primary">
              Kode Registrasi Unik <span className="text-danger-text" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                ref={kodeRef}
                id="input-kode-check"
                type="text"
                autoComplete="off"
                maxLength={15}
                placeholder="Contoh: SIPO-A1B2C3"
                value={kodeInput}
                onChange={(e) => {
                  const formatted = e.target.value.toUpperCase().replace(/\s+/g, "");
                  handleFieldChange("kodeInput", formatted, setKodeInput);
                }}
                onBlur={() => handleFieldBlur("kodeInput", kodeInput)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.kodeInput)}
                aria-describedby={fieldErrors.kodeInput ? "error-status-kode help-status-kode" : "help-status-kode"}
                className={`w-full min-h-[44px] rounded-md border bg-surface pl-10 pr-4 py-2.5 text-sm font-bold tabular-nums text-text-primary placeholder:text-text-muted transition uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  fieldErrors.kodeInput
                    ? "border-danger-border bg-danger-bg/40"
                    : "border-border-strong focus:border-primary"
                }`}
              />
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
            </div>
            <span id="help-status-kode" className="text-xs text-text-muted">
              Kode yang Anda terima saat formulir pendaftaran berhasil dikirim.
            </span>
            {fieldErrors.kodeInput && (
              <p id="error-status-kode" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.kodeInput}</span>
              </p>
            )}
          </div>

          {/* Tombol Cari Full-Width */}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="w-full min-h-[48px] mt-1 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active px-5 py-3 text-sm font-bold text-primary-foreground shadow-card transition disabled:opacity-55 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memeriksa status pendaftaran...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Periksa Status Seleksi</span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* SISI KANAN: Panel Hasil Seleksi, Progress Tracker & Panduan Status */}
      <section
        aria-live="polite"
        aria-label="Hasil Pengecekan Status Seleksi"
        className="lg:col-span-7 flex flex-col gap-5"
      >
        {errorState && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 rounded-lg bg-danger-bg text-danger-text border border-danger-border shadow-card text-sm"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-bold block">
                  {errorState.type === "not_found" ? "Data Pendaftaran Tidak Ditemukan" : "Gagal Menghubungi Server"}
                </span>
                <p className="mt-1 text-xs leading-relaxed">{errorState.message}</p>
              </div>
            </div>
            {errorState.type === "network" && (
              <button
                type="button"
                onClick={executeLookup}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md border border-danger-border bg-surface px-4 py-2 text-xs font-bold text-danger-text hover:bg-surface-subtle transition cursor-pointer shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
            )}
          </div>
        )}

        {searchResult ? (
          <div className="bg-surface rounded-lg border border-border shadow-card p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                  Hasil Pencarian Real-Time
                </span>
                <h3 className="text-lg font-extrabold text-text-primary mt-0.5">
                  Progres Seleksi Anda
                </h3>
              </div>
              {searchResult.kode_registrasi && (
                <span className="rounded-sm bg-primary-subtle border border-primary-border px-3 py-1 text-xs font-bold tabular-nums text-primary">
                  {searchResult.kode_registrasi}
                </span>
              )}
            </div>

            {renderProgressStepper(searchResult.status_seleksi)}
            {renderStatusCard(searchResult)}
          </div>
        ) : (
          /* Panel Informasi & Panduan Awal agar sisi kanan tetap informatif dan tidak kosong */
          <div className="flex flex-col gap-5">
            <div className="rounded-lg bg-surface-inverse text-text-inverse p-6 sm:p-8 shadow-card border border-border-inverse flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-inverse-hover border border-border-inverse text-accent-gold">
                  <GraduationCap className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-accent-gold block">
                    Transparansi Seleksi • UNPAM
                  </span>
                  <h3 className="text-lg font-extrabold text-text-inverse leading-snug">
                    Pantau Perkembangan Berkas Anda Secara Privat
                  </h3>
                </div>
              </div>
              <p className="text-sm text-text-inverse-muted leading-relaxed">
                Hasil peninjauan berkas oleh pengurus ORMAWA Universitas Pamulang diperbarui secara langsung. Gunakan formulir di sisi kiri untuk melihat tahapan seleksi Anda saat ini.
              </p>
              <div className="flex items-center gap-2 rounded-md bg-surface-inverse-hover border border-border-inverse px-4 py-3 text-xs text-text-inverse-muted">
                <FileSearch className="h-4 w-4 shrink-0 text-accent-gold" aria-hidden="true" />
                <span>
                  Verifikasi membutuhkan <strong className="text-text-inverse">Kode Registrasi Unik</strong> agar orang lain tidak dapat mengintip kelulusan hanya bermodalkan NIM.
                </span>
              </div>
            </div>

            {/* Keterangan Arti Status Seleksi */}
            <div className="rounded-lg bg-surface border border-border shadow-card p-6 flex flex-col gap-4">
              <h4 className="text-sm font-extrabold text-text-primary uppercase tracking-wider">
                Keterangan Status Seleksi
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-md bg-warning-bg border border-warning-border p-3.5 flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-warning-text">
                    <Hourglass className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Pending
                  </span>
                  <p className="text-text-secondary leading-relaxed">
                    Berkas pendaftaran dan KTM Anda sedang dalam proses verifikasi oleh pengurus ORMAWA.
                  </p>
                </div>
                <div className="rounded-md bg-success-bg border border-success-border p-3.5 flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-success-text">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Lolos
                  </span>
                  <p className="text-text-secondary leading-relaxed">
                    Anda lolos seleksi administrasi. Pantau email aktif Anda untuk jadwal tahapan selanjutnya.
                  </p>
                </div>
                <div className="rounded-md bg-danger-bg border border-danger-border p-3.5 flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-danger-text">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Belum Lolos
                  </span>
                  <p className="text-text-secondary leading-relaxed">
                    Berkas belum memenuhi kriteria atau kuota periode ini. Anda tetap dapat mencoba di periode/ORMAWA lain.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Modal Ngambang Batas Percobaan (HTTP 429) */}
      <RateLimitModal
        open={Boolean(rateLimitMessage)}
        message={rateLimitMessage}
        onClose={() => setRateLimitMessage("")}
      />
    </div>
  );
}
