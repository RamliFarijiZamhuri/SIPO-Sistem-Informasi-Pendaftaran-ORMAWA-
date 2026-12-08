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
  FileSearch,
  Mail,
  X,
  HelpCircle,
  MessageSquare,
  ArrowLeft,
  Send
} from "lucide-react";
import { StatusSeleksi, Ormawa } from "../types.js";
import FloatingAlertModal, { FloatingAlertState } from "./FloatingAlertModal.js";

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
  const [alertModal, setAlertModal] = useState<FloatingAlertState | null>(null);

  // State Modal "Lupa / Lihat Ulang Kode Registrasi" & "Lapor / Chat Help Desk Admin"
  const [isRecoverModalOpen, setIsRecoverModalOpen] = useState(false);
  const [recoverModalMode, setRecoverModalMode] = useState<"recover" | "helpdesk">("recover");
  const [recoverOrmawa, setRecoverOrmawa] = useState("");
  const [recoverNim, setRecoverNim] = useState("");
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverLoading, setRecoverLoading] = useState(false);

  // State Form Lapor / Chat Help Desk Admin
  const [helpdeskNama, setHelpdeskNama] = useState("");
  const [helpdeskKontak, setHelpdeskKontak] = useState("");
  const [helpdeskPesan, setHelpdeskPesan] = useState("");
  const [helpdeskLoading, setHelpdeskLoading] = useState(false);

  const ormawaRef = useRef<HTMLSelectElement>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const kodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearch) {
      if (initialSearch.idOrmawa) setSelectedOrmawa(initialSearch.idOrmawa);
      if (initialSearch.nim) setNimInput(initialSearch.nim);
      if (initialSearch.kodeRegistrasi) setKodeInput(initialSearch.kodeRegistrasi.toUpperCase());
      setFieldErrors({});
      setAlertModal(null);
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
      const errMsg = err.message || "Gagal memuat daftar organisasi dari server.";
      setOrmawaError(errMsg);
      setAlertModal({
        variant: "error",
        title: "Gagal Memuat Daftar ORMAWA",
        message: errMsg,
        retryLabel: "Coba Lagi",
        onRetry: fetchOrmawa,
        confirmLabel: "Tutup"
      });
    } finally {
      window.clearTimeout(timer);
      setShowOrmawaSkeleton(false);
      setLoadingOrmawas(false);
    }
  };

  useEffect(() => {
    fetchOrmawa();
  }, []);

  useEffect(() => {
    if (!isRecoverModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !alertModal) {
        setIsRecoverModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isRecoverModalOpen, alertModal]);

  const openRecoverModal = () => {
    setRecoverModalMode("recover");
    setRecoverOrmawa(selectedOrmawa);
    setRecoverNim(nimInput);
    setRecoverEmail("");
    setHelpdeskNama("");
    setHelpdeskKontak("");
    setHelpdeskPesan("");
    setIsRecoverModalOpen(true);
  };

  const switchToHelpdeskMode = () => {
    if (!helpdeskKontak && recoverEmail.trim()) {
      setHelpdeskKontak(recoverEmail.trim());
    }
    setRecoverModalMode("helpdesk");
  };

  const handleSubmitHelpdesk = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNim = recoverNim.trim();
    const cleanNama = helpdeskNama.trim();
    const cleanKontak = helpdeskKontak.trim();
    const cleanPesan = helpdeskPesan.trim();

    if (!recoverOrmawa || !NIM_REGEX.test(cleanNim) || cleanNama.length < 2 || cleanKontak.length < 5 || cleanPesan.length < 10) {
      setAlertModal({
        variant: "warning",
        title: "Form Laporan Belum Lengkap",
        message:
          "Pastikan ORMAWA tujuan dipilih, NIM 10 digit, Nama lengkap, Kontak aktif (WhatsApp/Email), dan pesan kendala minimal 10 karakter.",
        confirmLabel: "Mengerti"
      });
      return;
    }

    setHelpdeskLoading(true);
    try {
      const response = await fetch("/api/helpdesk", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_ormawa: recoverOrmawa,
          nim: cleanNim,
          nama: cleanNama,
          kontak: cleanKontak,
          pesan: cleanPesan
        })
      });

      const result = await response.json();

      if (response.status === 429) {
        setAlertModal({
          variant: "warning",
          title: "Batas Pengiriman Tercapai",
          message:
            result.message ||
            "Terlalu banyak laporan Help Desk dari perangkat Anda. Silakan tunggu beberapa menit sebelum mencoba lagi.",
          confirmLabel: "Mengerti"
        });
        return;
      }

      if (!response.ok) {
        setAlertModal({
          variant: "error",
          title: "Gagal Mengirim Laporan",
          message: result.message || "Laporan tidak dapat diproses saat ini.",
          confirmLabel: "Tutup"
        });
        return;
      }

      setIsRecoverModalOpen(false);
      setHelpdeskNama("");
      setHelpdeskKontak("");
      setHelpdeskPesan("");

      setAlertModal({
        variant: "success",
        title: "Laporan Terkirim ke Help Desk!",
        message:
          result.message ||
          "Pesan Anda berhasil dikirim ke Admin ORMAWA tujuan. Pengurus akan segera menindaklanjuti kendala Anda.",
        highlightLabel: "Nomor Tiket Help Desk",
        highlightCode: result.data?.nomor_tiket || `HD-${String(result.data?.id_ticket ?? 1).padStart(4, "0")}`,
        note: "Simpan nomor tiket di atas sebagai referensi. Admin ORMAWA akan menghubungi Anda melalui WhatsApp atau Email yang Anda cantumkan.",
        confirmLabel: "Mengerti"
      });
    } catch (err: any) {
      console.error("Gagal mengirim laporan helpdesk:", err);
      setAlertModal({
        variant: "error",
        title: "Gagal Menghubungi Server",
        message: "Tidak dapat terhubung ke server saat mengirim laporan Help Desk. Periksa koneksi Anda lalu coba lagi.",
        confirmLabel: "Tutup"
      });
    } finally {
      setHelpdeskLoading(false);
    }
  };

  const handleRecoverCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNim = recoverNim.trim();
    const cleanEmail = recoverEmail.trim();

    if (!recoverOrmawa || !NIM_REGEX.test(cleanNim) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAlertModal({
        variant: "warning",
        title: "Data Verifikasi Belum Lengkap",
        message:
          "Pilih ORMAWA tujuan, masukkan NIM tepat 10 digit angka, dan isi alamat email yang Anda gunakan saat mendaftar.",
        confirmLabel: "Mengerti"
      });
      return;
    }

    setRecoverLoading(true);
    try {
      const response = await fetch("/api/pendaftaran/lupa-kode", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_ormawa: recoverOrmawa,
          nim: cleanNim,
          email: cleanEmail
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
          note: "Pembatasan sementara ini diterapkan otomatis oleh sistem keamanan SIPO UNPAM untuk melindungi privasi pendaftar.",
          confirmLabel: "Mengerti"
        });
        return;
      }

      if (!response.ok || !result.data?.kode_registrasi) {
        setAlertModal({
          variant: response.status === 404 || response.status === 400 ? "warning" : "error",
          title:
            response.status === 404 || response.status === 400
              ? "Data Pendaftaran Tidak Cocok"
              : "Gagal Memulihkan Kode",
          message:
            result.message ||
            "Pastikan ORMAWA, NIM, dan alamat Email sama persis dengan yang Anda gunakan saat mendaftar.",
          confirmLabel: "Mengerti"
        });
        return;
      }

      const recoveredKode = String(result.data.kode_registrasi).toUpperCase();
      const recoveredOrmawaId = String(result.data.id_ormawa ?? recoverOrmawa);
      const recoveredOrmawaName = result.data.nama_ormawa || "ORMAWA";

      // Langsung isi otomatis kolom Cek Status
      setSelectedOrmawa(recoveredOrmawaId);
      setNimInput(cleanNim);
      setKodeInput(recoveredKode);
      setFieldErrors({});
      setIsRecoverModalOpen(false);

      setAlertModal({
        variant: "success",
        title: "Kode Registrasi Ditemukan!",
        message: `Kode registrasi Anda untuk ${recoveredOrmawaName} berhasil diverifikasi dan telah diisikan otomatis ke formulir Cek Status.`,
        highlightLabel: "Kode Registrasi Unik Anda",
        highlightCode: recoveredKode,
        note:
          result.data.email_mode === "smtp"
            ? "Salinan kode ini juga telah dikirim ulang ke alamat email terdaftar Anda."
            : "Kode ini diverifikasi melalui kecocokan NIM, ORMAWA, dan Email terdaftar Anda. Simpan kode ini dengan baik.",
        confirmLabel: "Gunakan Kode Ini"
      });
    } catch (err: any) {
      console.error("Gagal memulihkan kode registrasi:", err);
      setAlertModal({
        variant: "error",
        title: "Gagal Menghubungi Server",
        message: "Tidak dapat terhubung ke server saat memulihkan kode registrasi. Periksa koneksi Anda lalu coba lagi.",
        confirmLabel: "Tutup"
      });
    } finally {
      setRecoverLoading(false);
    }
  };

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
    setAlertModal(null);
    setSearchResult(null);

    try {
      const response = await fetch(
        `/api/pendaftaran/status/${cleanNim}?id_ormawa=${encodeURIComponent(selectedOrmawa)}&kode_registrasi=${encodeURIComponent(cleanKode)}`,
        { credentials: "include" }
      );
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
        const isNotFoundOrInput = response.status === 404 || response.status === 400;
        setAlertModal({
          variant: isNotFoundOrInput ? "warning" : "error",
          title: isNotFoundOrInput ? "Data Pendaftaran Tidak Ditemukan" : "Gagal Menghubungi Server",
          message:
            result.message ||
            "Data pendaftaran tidak ditemukan untuk kombinasi ORMAWA, NIM, dan Kode Registrasi tersebut.",
          retryLabel: isNotFoundOrInput ? undefined : "Coba Lagi",
          onRetry: isNotFoundOrInput ? undefined : executeLookup,
          confirmLabel: "Mengerti"
        });
        return;
      }

      setSearchResult(result.data);
    } catch (err: any) {
      console.error(err);
      setAlertModal({
        variant: "error",
        title: "Gagal Menghubungi Server",
        message: "Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
        retryLabel: "Coba Lagi",
        onRetry: executeLookup,
        confirmLabel: "Tutup"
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-md border border-border-strong bg-surface-subtle p-3 text-xs text-text-secondary">
                <span>Daftar ORMAWA belum tersedia. Muat ulang untuk memilih organisasi.</span>
                <button
                  type="button"
                  onClick={fetchOrmawa}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-sm border border-primary-border bg-surface px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary-subtle transition cursor-pointer shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Muat Ulang</span>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span id="help-status-kode" className="text-xs text-text-muted">
                Kode yang diterima saat pendaftaran berhasil.
              </span>
              <button
                type="button"
                onClick={openRecoverModal}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-hover underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Lupa / lihat ulang kode?</span>
              </button>
            </div>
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

      {/* Modal Mengambang Pemulihan Kode & Lapor / Chat Help Desk Admin */}
      {isRecoverModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs"
          onClick={() => setIsRecoverModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="recover-kode-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg bg-surface border border-border shadow-modal p-6 flex flex-col gap-5"
          >
            <button
              type="button"
              onClick={() => setIsRecoverModalOpen(false)}
              aria-label="Tutup jendela"
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-sm text-text-muted hover:text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {recoverModalMode === "recover" ? (
              <>
                <div className="flex items-start gap-3 pr-8 border-b border-border pb-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-subtle border border-primary-border text-primary">
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 id="recover-kode-modal-title" className="text-base font-extrabold text-text-primary">
                      Lihat Ulang Kode Registrasi
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                      Verifikasi ORMAWA, NIM, dan alamat email yang Anda daftarkan untuk menampilkan kembali Kode Registrasi Anda.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleRecoverCode} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="recover-ormawa" className="text-xs font-bold text-text-primary">
                      Organisasi (ORMAWA) Tujuan <span className="text-danger-text">*</span>
                    </label>
                    <select
                      id="recover-ormawa"
                      value={recoverOrmawa}
                      onChange={(e) => setRecoverOrmawa(e.target.value)}
                      className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                    >
                      <option value="">-- Pilih Organisasi --</option>
                      {ormawaList.map((orm) => (
                        <option key={orm.id_ormawa} value={orm.id_ormawa}>
                          {orm.nama_ormawa}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="recover-nim" className="text-xs font-bold text-text-primary">
                      Nomor Induk Mahasiswa (NIM) <span className="text-danger-text">*</span>
                    </label>
                    <input
                      id="recover-nim"
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Contoh: 1215011234"
                      value={recoverNim}
                      onChange={(e) => setRecoverNim(e.target.value.replace(/[^0-9]/g, ""))}
                      className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold tabular-nums text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="recover-email" className="text-xs font-bold text-text-primary">
                      Email Saat Mendaftar <span className="text-danger-text">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="recover-email"
                        type="email"
                        placeholder="Contoh: mahasiswa@unpam.ac.id"
                        value={recoverEmail}
                        onChange={(e) => setRecoverEmail(e.target.value)}
                        className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface pl-10 pr-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                      />
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsRecoverModalOpen(false)}
                      className="flex-1 min-h-[44px] rounded-md border border-border-strong bg-surface hover:bg-surface-subtle px-4 py-2 text-sm font-bold text-text-primary transition cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={recoverLoading}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active px-4 py-2 text-sm font-bold text-primary-foreground shadow-card transition disabled:opacity-60 cursor-pointer"
                    >
                      {recoverLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Memverifikasi...</span>
                        </>
                      ) : (
                        <span>Tampilkan Kode</span>
                      )}
                    </button>
                  </div>
                </form>

                {/* Pintasan Lapor / Chat Help Desk Admin ORMAWA */}
                <div className="border-t border-border pt-4 flex flex-col gap-2.5">
                  <p className="text-xs text-text-secondary text-center leading-relaxed">
                    Masih terkendala atau lupa / salah memasukkan email saat mendaftar?
                  </p>
                  <button
                    type="button"
                    onClick={switchToHelpdeskMode}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md border border-primary-border bg-primary-subtle hover:bg-surface-subtle px-4 py-2 text-xs font-bold text-primary transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Lapor / Chat Help Desk Admin</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-3 pr-8 border-b border-border pb-4">
                  <button
                    type="button"
                    onClick={() => setRecoverModalMode("recover")}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover w-fit cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kembali ke Lihat Ulang Kode</span>
                  </button>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-subtle border border-primary-border text-primary">
                      <MessageSquare className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 id="recover-kode-modal-title" className="text-base font-extrabold text-text-primary">
                        Help Desk / Lapor Admin ORMAWA
                      </h3>
                      <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                        Kirim pesan kendala Anda langsung ke pengurus ORMAWA tujuan agar dibantu verifikasi manual.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmitHelpdesk} noValidate className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="helpdesk-ormawa" className="text-xs font-bold text-text-primary">
                      Organisasi (ORMAWA) Tujuan <span className="text-danger-text">*</span>
                    </label>
                    <select
                      id="helpdesk-ormawa"
                      value={recoverOrmawa}
                      onChange={(e) => setRecoverOrmawa(e.target.value)}
                      className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                    >
                      <option value="">-- Pilih Organisasi --</option>
                      {ormawaList.map((orm) => (
                        <option key={orm.id_ormawa} value={orm.id_ormawa}>
                          {orm.nama_ormawa}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="helpdesk-nim" className="text-xs font-bold text-text-primary">
                        NIM (10 Digit) <span className="text-danger-text">*</span>
                      </label>
                      <input
                        id="helpdesk-nim"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="1215011234"
                        value={recoverNim}
                        onChange={(e) => setRecoverNim(e.target.value.replace(/[^0-9]/g, ""))}
                        className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold tabular-nums text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="helpdesk-nama" className="text-xs font-bold text-text-primary">
                        Nama Lengkap <span className="text-danger-text">*</span>
                      </label>
                      <input
                        id="helpdesk-nama"
                        type="text"
                        placeholder="Nama lengkap Anda"
                        value={helpdeskNama}
                        onChange={(e) => setHelpdeskNama(e.target.value)}
                        className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="helpdesk-kontak" className="text-xs font-bold text-text-primary">
                      Kontak Aktif (WhatsApp / Email) <span className="text-danger-text">*</span>
                    </label>
                    <input
                      id="helpdesk-kontak"
                      type="text"
                      placeholder="Contoh: 081234567890 atau nama@unpam.ac.id"
                      value={helpdeskKontak}
                      onChange={(e) => setHelpdeskKontak(e.target.value)}
                      className="w-full min-h-[44px] rounded-md border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="helpdesk-pesan" className="text-xs font-bold text-text-primary">
                      Pesan / Kendala <span className="text-danger-text">*</span>
                    </label>
                    <textarea
                      id="helpdesk-pesan"
                      rows={3}
                      placeholder="Contoh: Saya lupa kode registrasi dan sepertinya salah mengetik alamat email saat mendaftar..."
                      value={helpdeskPesan}
                      onChange={(e) => setHelpdeskPesan(e.target.value)}
                      className="w-full rounded-md border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setRecoverModalMode("recover")}
                      className="flex-1 min-h-[44px] rounded-md border border-border-strong bg-surface hover:bg-surface-subtle px-4 py-2 text-sm font-bold text-text-primary transition cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={helpdeskLoading}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active px-4 py-2 text-sm font-bold text-primary-foreground shadow-card transition disabled:opacity-60 cursor-pointer"
                    >
                      {helpdeskLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Mengirim...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Kirim ke Help Desk</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal Notifikasi Mengambang */}
      <FloatingAlertModal
        open={Boolean(alertModal)}
        variant={alertModal?.variant ?? "info"}
        title={alertModal?.title ?? ""}
        message={alertModal?.message ?? ""}
        note={alertModal?.note}
        highlightLabel={alertModal?.highlightLabel}
        highlightCode={alertModal?.highlightCode}
        retryLabel={alertModal?.retryLabel}
        onRetry={alertModal?.onRetry}
        confirmLabel={alertModal?.confirmLabel}
        onClose={() => setAlertModal(null)}
      />
    </div>
  );
}
