import React, { useState, useEffect, useRef } from "react";
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Users,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  ClipboardList,
  Target,
  Info
} from "lucide-react";
import { Ormawa } from "../types.js";
import FloatingAlertModal, { FloatingAlertState } from "./FloatingAlertModal.js";

export interface SubmittedRegistrationSummary {
  nim: string;
  nama: string;
  jurusan: string;
  email: string;
  idOrmawa: string;
  namaOrmawa: string;
  kodeRegistrasi: string;
}

interface PendaftaranFormProps {
  initialOrmawaId?: string;
  onGoToCekStatus?: (prefill: { nim: string; idOrmawa: string; kodeRegistrasi: string }) => void;
}

type FieldName = "nim" | "nama" | "jurusan" | "email" | "selectedOrmawa" | "alasan" | "fileKtm";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIM_REGEX = /^[0-9]{10}$/;
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export default function PendaftaranForm({
  initialOrmawaId = "",
  onGoToCekStatus
}: PendaftaranFormProps) {
  // Daftar ORMAWA dari server + delayed skeleton & retry state
  const [ormawaList, setOrmawaList] = useState<Ormawa[]>([]);
  const [loadingOrmawas, setLoadingOrmawas] = useState(true);
  const [showOrmawaSkeleton, setShowOrmawaSkeleton] = useState(false);
  const [ormawaFetchError, setOrmawaFetchError] = useState("");

  // Nilai formulir
  const [nim, setNim] = useState("");
  const [nama, setNama] = useState("");
  const [jurusan, setJurusan] = useState("");
  const [email, setEmail] = useState("");
  const [selectedOrmawa, setSelectedOrmawa] = useState(initialOrmawaId);
  const [alasan, setAlasan] = useState("");

  // State berkas KTM (dipertahankan bila validasi kolom lain gagal)
  const [fileKtm, setFileKtm] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>("");
  const [isDragActive, setIsDragActive] = useState(false);

  // State validasi per kolom ("Reward Early, Punish Late")
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [alertModal, setAlertModal] = useState<FloatingAlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Ringkasan pendaftaran terakhir yang berhasil dikirim
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedRegistrationSummary | null>(null);
  const [copiedKode, setCopiedKode] = useState(false);

  // Refs untuk fokus otomatis ke kolom error pertama
  const nimRef = useRef<HTMLInputElement>(null);
  const namaRef = useRef<HTMLInputElement>(null);
  const jurusanRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const ormawaRef = useRef<HTMLSelectElement>(null);
  const alasanRef = useRef<HTMLTextAreaElement>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialOrmawaId) {
      setSelectedOrmawa(initialOrmawaId);
      setFieldErrors((prev) => {
        if (!prev.selectedOrmawa) return prev;
        const next = { ...prev };
        delete next.selectedOrmawa;
        return next;
      });
    }
  }, [initialOrmawaId]);

  // Fetch ORMAWA dengan delayed skeleton (>350ms agar tidak berkedip pada koneksi cepat)
  const fetchOrmawa = async () => {
    setLoadingOrmawas(true);
    setOrmawaFetchError("");
    const skeletonTimer = window.setTimeout(() => {
      setShowOrmawaSkeleton(true);
    }, 350);

    try {
      const response = await fetch("/api/ormawa", { credentials: "include" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat daftar ORMAWA.");
      }
      setOrmawaList(result.data || []);
    } catch (err: any) {
      console.error("Gagal mengambil daftar ormawa:", err);
      const errMsg = err.message || "Tidak dapat memuat daftar organisasi. Periksa koneksi Anda.";
      setOrmawaFetchError(errMsg);
      setAlertModal({
        variant: "error",
        title: "Gagal Memuat Daftar ORMAWA",
        message: errMsg,
        retryLabel: "Coba Lagi",
        onRetry: fetchOrmawa,
        confirmLabel: "Tutup"
      });
    } finally {
      window.clearTimeout(skeletonTimer);
      setShowOrmawaSkeleton(false);
      setLoadingOrmawas(false);
    }
  };

  useEffect(() => {
    fetchOrmawa();
  }, []);

  const activeOrmawa = ormawaList.find((o) => String(o.id_ormawa) === String(selectedOrmawa));

  const validateSingleField = (
    field: FieldName,
    overrides?: {
      nim?: string;
      nama?: string;
      jurusan?: string;
      email?: string;
      selectedOrmawa?: string;
      alasan?: string;
      fileBase64?: string;
    }
  ): string | undefined => {
    const valNim = overrides?.nim ?? nim;
    const valNama = overrides?.nama ?? nama;
    const valJurusan = overrides?.jurusan ?? jurusan;
    const valEmail = overrides?.email ?? email;
    const valOrmawa = overrides?.selectedOrmawa ?? selectedOrmawa;
    const valAlasan = overrides?.alasan ?? alasan;
    const valFile = overrides?.fileBase64 ?? fileBase64;

    switch (field) {
      case "nim": {
        const trimmed = valNim.trim();
        if (!trimmed) return "NIM wajib diisi.";
        if (!NIM_REGEX.test(trimmed)) return "NIM harus terdiri dari tepat 10 digit angka.";
        return undefined;
      }
      case "nama": {
        if (!valNama.trim()) return "Nama lengkap wajib diisi.";
        if (valNama.trim().length < 2) return "Nama lengkap minimal terdiri dari 2 karakter.";
        return undefined;
      }
      case "jurusan": {
        if (!valJurusan.trim()) return "Jurusan / Program Studi wajib diisi.";
        return undefined;
      }
      case "email": {
        const trimmed = valEmail.trim();
        if (!trimmed) return "Alamat email aktif wajib diisi.";
        if (!EMAIL_REGEX.test(trimmed)) return "Format email tidak valid (contoh: nama@kampus.ac.id).";
        return undefined;
      }
      case "selectedOrmawa": {
        if (!valOrmawa) return "Silakan pilih ORMAWA yang ingin Anda tuju.";
        const chosen = ormawaList.find((o) => String(o.id_ormawa) === String(valOrmawa));
        if (chosen && !chosen.bisa_daftar) {
          return `Pendaftaran ${chosen.nama_ormawa} saat ini berstatus "${chosen.status_pendaftaran}".`;
        }
        return undefined;
      }
      case "alasan": {
        if (!valAlasan.trim()) return "Alasan bergabung wajib diisi.";
        if (valAlasan.trim().length < 15) return "Jelaskan motivasi Anda minimal 15 karakter.";
        return undefined;
      }
      case "fileKtm": {
        if (!valFile) return "Berkas Kartu Tanda Mahasiswa (KTM) wajib diunggah.";
        return undefined;
      }
    }
  };

  const setFieldErrorValue = (field: FieldName, message?: string) => {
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

  const handleFieldBlur = (field: FieldName, currentValue: string) => {
    if (currentValue.trim().length === 0 && !fieldErrors[field]) {
      return;
    }
    const err = validateSingleField(field);
    setFieldErrorValue(field, err);
  };

  const handleChangeWithReward = (
    field: FieldName,
    nextValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(nextValue);
    if (fieldErrors[field]) {
      const err = validateSingleField(field, { [field]: nextValue });
      setFieldErrorValue(field, err);
    }
  };

  const handleFileProcessing = (file: File) => {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setFieldErrorValue(
        "fileKtm",
        `Format "${file.name}" tidak didukung. Gunakan JPG, PNG, atau PDF.`
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setFieldErrorValue(
        "fileKtm",
        `Ukuran "${file.name}" (${formatFileSize(file.size)}) melebihi batas maksimal 2MB.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setFieldErrorValue("fileKtm", "Gagal membaca berkas KTM. Silakan pilih ulang.");
        return;
      }
      setFileBase64(dataUrl);
      setFileKtm(file);
      setFieldErrorValue("fileKtm", undefined);
    };
    reader.onerror = () => {
      setFieldErrorValue("fileKtm", "Terjadi kesalahan saat membaca berkas KTM.");
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcessing(e.target.files[0]);
    }
    e.target.value = "";
  };

  const handleRemoveFile = () => {
    setFileKtm(null);
    setFileBase64("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcessing(e.dataTransfer.files[0]);
    }
  };

  const triggerSelectFile = () => {
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerSelectFile();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setAlertModal(null);

    const orderedFields: FieldName[] = [
      "nim",
      "nama",
      "jurusan",
      "email",
      "selectedOrmawa",
      "alasan",
      "fileKtm"
    ];

    const newErrors: Partial<Record<FieldName, string>> = {};
    for (const field of orderedFields) {
      const err = validateSingleField(field);
      if (err) newErrors[field] = err;
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);

      const firstErrorField = orderedFields.find((f) => Boolean(newErrors[f]));
      const refMap: Record<FieldName, React.RefObject<HTMLElement | null>> = {
        nim: nimRef,
        nama: namaRef,
        jurusan: jurusanRef,
        email: emailRef,
        selectedOrmawa: ormawaRef,
        alasan: alasanRef,
        fileKtm: dropzoneRef
      };
      if (firstErrorField) {
        refMap[firstErrorField].current?.focus();
      }
      return;
    }

    setSubmitting(true);

    try {
      const cleanNim = nim.trim();
      const cleanNama = nama.trim();
      const cleanJurusan = jurusan.trim();
      const cleanEmail = email.trim();
      const cleanAlasan = alasan.trim();
      const chosenOrmawaId = selectedOrmawa;
      const chosenOrmawaName = activeOrmawa?.nama_ormawa || "ORMAWA";

      const response = await fetch("/api/pendaftaran", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id_ormawa: chosenOrmawaId,
          nim: cleanNim,
          nama: cleanNama,
          jurusan: cleanJurusan,
          email: cleanEmail,
          alasan: cleanAlasan,
          berkas_ktm: fileBase64
        })
      });

      const result = await response.json();

      if (response.status === 429) {
        setAlertModal({
          variant: "warning",
          title: "Batas Percobaan Tercapai",
          message:
            result.message ||
            "Terlalu banyak permintaan dari perangkat Anda. Silakan tunggu beberapa menit sebelum mencoba lagi.",
          note: "Pembatasan sementara ini diterapkan otomatis oleh sistem keamanan SIPO UNPAM untuk melindungi layanan pendaftaran.",
          confirmLabel: "Mengerti"
        });
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengirimkan pendaftaran.");
      }

      const kodeReg = result.data?.kode_registrasi || "";
      const finalOrmawaName = result.data?.nama_ormawa || chosenOrmawaName;
      setSubmittedSummary({
        nim: cleanNim,
        nama: cleanNama,
        jurusan: cleanJurusan,
        email: cleanEmail,
        idOrmawa: chosenOrmawaId,
        namaOrmawa: finalOrmawaName,
        kodeRegistrasi: kodeReg
      });
      setCopiedKode(false);

      setAlertModal({
        variant: "success",
        title: "Pendaftaran Berhasil!",
        message:
          "Data Anda telah tersimpan aman. Simpan Kode Registrasi Unik di bawah ini untuk memantau status kelolosan Anda secara privat.",
        highlightLabel: "Kode Registrasi Unik Anda",
        highlightCode: kodeReg,
        note: "Jangan bagikan kode ini kepada orang lain demi menjaga privasi hasil seleksi Anda.",
        confirmLabel: "Saya Sudah Menyimpannya"
      });

      setNim("");
      setNama("");
      setJurusan("");
      setEmail("");
      setAlasan("");
      setSelectedOrmawa("");
      setFileKtm(null);
      setFileBase64("");
      setFieldErrors({});
      fetchOrmawa();
    } catch (err: any) {
      console.error(err);
      setAlertModal({
        variant: "error",
        title: "Pendaftaran Tidak Dapat Diproses",
        message: err.message || "Koneksi ke server bermasalah. Silakan coba kirim ulang.",
        confirmLabel: "Mengerti"
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Tampilan Konfirmasi Sukses 2 Sisi
  if (submittedSummary) {
    return (
      <section
        aria-labelledby="heading-pendaftaran-sukses"
        className="mx-auto max-w-5xl rounded-lg bg-surface border border-border shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Sisi Kiri: Highlight Sukses & Kode Registrasi */}
        <div className="lg:col-span-5 bg-surface-inverse text-text-inverse p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-border-inverse">
          <div className="flex flex-col gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-surface-inverse-hover border border-border-inverse text-accent-gold">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-gold">
                Pendaftaran Tercatat • UNPAM
              </span>
              <h2 id="heading-pendaftaran-sukses" className="text-2xl font-extrabold text-text-inverse mt-1 leading-snug">
                Pendaftaran Berhasil Dikirim
              </h2>
              <p className="text-sm text-text-inverse-muted mt-2 leading-relaxed">
                Simpan Kode Registrasi Unik di bawah ini. Kode ini wajib digunakan bersama NIM untuk memantau hasil seleksi secara privat.
              </p>
            </div>
          </div>

          <div className="rounded-md bg-surface-inverse-hover border border-border-inverse p-4 flex flex-col gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-gold block">
                Kode Registrasi Unik Anda
              </span>
              <span className="font-mono text-2xl font-extrabold text-text-inverse tracking-wider tabular-nums block mt-1">
                {submittedSummary.kodeRegistrasi}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(submittedSummary.kodeRegistrasi);
                setCopiedKode(true);
                setTimeout(() => setCopiedKode(false), 2000);
              }}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-surface text-primary hover:bg-primary-subtle px-4 py-2 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
            >
              {copiedKode ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              <span>{copiedKode ? "Kode Berhasil Disalin" : "Salin Kode Registrasi"}</span>
            </button>
          </div>
        </div>

        {/* Sisi Kanan: Ringkasan Data & Aksi Lanjutan */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-text-primary border-b border-border pb-3">
              Ringkasan Bukti Pendaftaran
            </h3>
            <dl className="rounded-md border border-border bg-surface-subtle divide-y divide-border text-sm">
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-text-secondary font-medium">Organisasi Tujuan</dt>
                <dd className="font-bold text-primary text-right">{submittedSummary.namaOrmawa}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-text-secondary font-medium">NIM</dt>
                <dd className="font-bold text-text-primary tabular-nums">{submittedSummary.nim}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-text-secondary font-medium">Nama Lengkap</dt>
                <dd className="font-semibold text-text-primary text-right">{submittedSummary.nama}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-text-secondary font-medium">Program Studi</dt>
                <dd className="font-semibold text-text-primary text-right">{submittedSummary.jurusan}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-text-secondary font-medium">Email Notifikasi</dt>
                <dd className="font-semibold text-text-primary text-right break-all">{submittedSummary.email}</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            {onGoToCekStatus && (
              <button
                type="button"
                onClick={() =>
                  onGoToCekStatus({
                    nim: submittedSummary.nim,
                    idOrmawa: submittedSummary.idOrmawa,
                    kodeRegistrasi: submittedSummary.kodeRegistrasi
                  })
                }
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span>Lanjut ke Cek Status</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubmittedSummary(null)}
              className="min-h-[48px] inline-flex items-center justify-center rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-bold text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Daftar ke ORMAWA Lain
            </button>
          </div>
        </div>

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
      </section>
    );
  }

  const activeQuotaPct = activeOrmawa
    ? Math.min(100, Math.round((activeOrmawa.jumlah_pendaftar / Math.max(1, activeOrmawa.kuota_pendaftar)) * 100))
    : 0;

  return (
    <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* SISI KIRI: Panel Panduan UNPAM & Informasi ORMAWA Terpilih */}
      <aside className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-24">
        {/* Kartu Identitas Biru UNPAM */}
        <div className="rounded-lg bg-surface-inverse text-text-inverse p-6 shadow-card border border-border-inverse flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-inverse-hover border border-border-inverse text-accent-gold">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-gold block">
                Universitas Pamulang
              </span>
              <h3 className="text-base font-extrabold text-text-inverse leading-tight">
                Panduan Pendaftaran ORMAWA
              </h3>
            </div>
          </div>

          <p className="text-xs text-text-inverse-muted leading-relaxed">
            Ikuti 3 langkah ringkas berikut untuk mengajukan pendaftaran anggota baru Organisasi Kemahasiswaan UNPAM:
          </p>

          <ol className="flex flex-col gap-2.5 text-xs text-text-inverse-muted border-t border-border-inverse pt-4">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-inverse-hover border border-border-inverse text-accent-gold font-bold tabular-nums">
                1
              </span>
              <span>
                <strong className="text-text-inverse">Data Mahasiswa:</strong> Isi NIM 10 digit, nama lengkap, program studi, dan email aktif.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-inverse-hover border border-border-inverse text-accent-gold font-bold tabular-nums">
                2
              </span>
              <span>
                <strong className="text-text-inverse">Pilih ORMAWA:</strong> Tentukan organisasi tujuan yang sedang membuka rekrutmen &amp; isi motivasi.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-inverse-hover border border-border-inverse text-accent-gold font-bold tabular-nums">
                3
              </span>
              <span>
                <strong className="text-text-inverse">Unggah KTM &amp; Simpan Kode:</strong> Lampirkan KTM lalu simpan Kode Registrasi untuk Cek Status.
              </span>
            </li>
          </ol>
        </div>

        {/* Kartu Ringkasan ORMAWA yang Sedang Dipilih */}
        <div className="rounded-lg bg-surface border border-border shadow-card p-5 flex flex-col gap-3.5">
          {activeOrmawa ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                    ORMAWA Pilihan Anda
                  </span>
                  <h4 className="text-base font-extrabold text-text-primary mt-0.5 leading-snug">
                    {activeOrmawa.nama_ormawa}
                  </h4>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold shrink-0 ${
                    activeOrmawa.bisa_daftar
                      ? "bg-success-bg text-success-text border-success-border"
                      : "bg-warning-bg text-warning-text border-warning-border"
                  }`}
                >
                  {activeOrmawa.status_pendaftaran}
                </span>
              </div>

              <div className="rounded-md bg-surface-subtle border border-border p-3 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Periode
                  </span>
                  <span className="tabular-nums font-bold text-text-primary">
                    {activeOrmawa.tgl_buka} s.d. {activeOrmawa.tgl_tutup}
                  </span>
                </div>
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Sisa Kuota
                  </span>
                  <span className="tabular-nums font-bold text-text-primary">
                    {activeOrmawa.sisa_kuota} / {activeOrmawa.kuota_pendaftar} kursi
                  </span>
                </div>
                <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      activeQuotaPct >= 100 ? "bg-danger" : activeQuotaPct >= 80 ? "bg-warning" : "bg-primary"
                    }`}
                    style={{ width: `${activeQuotaPct}%` }}
                  />
                </div>
              </div>

              {activeOrmawa.visi_misi && (
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary mb-1">
                    <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Visi &amp; Misi
                  </span>
                  <p className="text-xs text-text-secondary leading-relaxed">{activeOrmawa.visi_misi}</p>
                </div>
              )}

              {activeOrmawa.syarat_pendaftaran && (
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary mb-1">
                    <ClipboardList className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Syarat Pendaftaran
                  </span>
                  <p className="text-xs text-text-secondary leading-relaxed">{activeOrmawa.syarat_pendaftaran}</p>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-info-bg border border-info-border text-info-text">
                <Info className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-primary">Belum Memilih ORMAWA</h4>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                  Pilih salah satu ORMAWA pada formulir di samping untuk melihat periode rekrutmen, sisa kuota, visi &amp; misi, serta syarat pendaftarannya di sini.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Kartu Jaminan Privasi */}
        <div className="rounded-lg bg-primary-subtle border border-primary-border p-4 flex items-start gap-3 text-xs text-text-secondary">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-primary">Privasi Terlindungi:</strong> Data &amp; KTM Anda hanya dapat diakses oleh admin ORMAWA tujuan. Mahasiswa diperbolehkan mendaftar ke lebih dari satu ORMAWA berbeda.
          </p>
        </div>
      </aside>

      {/* SISI KANAN: Kartu Formulir Pendaftaran Utama */}
      <section
        aria-labelledby="heading-form-pendaftaran"
        className="lg:col-span-8 bg-surface p-6 sm:p-8 rounded-lg shadow-card border border-border flex flex-col gap-6"
      >
        {/* Judul & Orientasi Halaman */}
        <div className="border-b border-border pb-4">
          <h2 id="heading-form-pendaftaran" className="text-xl font-extrabold text-text-primary">
            Formulir Pendaftaran Online Anggota ORMAWA
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Lengkapi seluruh bagian di bawah ini dengan data yang valid untuk mengajukan seleksi administrasi.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          {/* BAGIAN 1: DATA MAHASISWA (Grid 2 kolom seimbang di md+) */}
          <fieldset className="flex flex-col gap-4 border-b border-border pb-6">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-primary mb-3">
              1. Data Mahasiswa
            </legend>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* NIM */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-nim" className="text-sm font-semibold text-text-primary">
                  NIM (Nomor Induk Mahasiswa) <span className="text-danger-text" aria-hidden="true">*</span>
                </label>
                <input
                  ref={nimRef}
                  id="input-nim"
                  name="nim"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  placeholder="Contoh: 1215011234"
                  value={nim}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                    handleChangeWithReward("nim", digitsOnly, setNim);
                  }}
                  onBlur={() => handleFieldBlur("nim", nim)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.nim)}
                  aria-describedby={fieldErrors.nim ? "error-nim help-nim" : "help-nim"}
                  className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm font-semibold tabular-nums text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    fieldErrors.nim
                      ? "border-danger-border bg-danger-bg/40"
                      : "border-border-strong focus:border-primary"
                  }`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span id="help-nim" className="text-xs text-text-muted">
                    Tepat 10 digit angka.
                  </span>
                  <span className="text-xs tabular-nums text-text-muted font-medium" aria-hidden="true">
                    {nim.length}/10
                  </span>
                </div>
                {fieldErrors.nim && (
                  <p id="error-nim" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.nim}</span>
                  </p>
                )}
              </div>

              {/* Nama Lengkap */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-nama" className="text-sm font-semibold text-text-primary">
                  Nama Lengkap <span className="text-danger-text" aria-hidden="true">*</span>
                </label>
                <input
                  ref={namaRef}
                  id="input-nama"
                  name="nama"
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Siti Aminah"
                  value={nama}
                  onChange={(e) => handleChangeWithReward("nama", e.target.value, setNama)}
                  onBlur={() => handleFieldBlur("nama", nama)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.nama)}
                  aria-describedby={fieldErrors.nama ? "error-nama" : undefined}
                  className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    fieldErrors.nama
                      ? "border-danger-border bg-danger-bg/40"
                      : "border-border-strong focus:border-primary"
                  }`}
                />
                {fieldErrors.nama && (
                  <p id="error-nama" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.nama}</span>
                  </p>
                )}
              </div>

              {/* Jurusan / Program Studi */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-jurusan" className="text-sm font-semibold text-text-primary">
                  Jurusan / Program Studi <span className="text-danger-text" aria-hidden="true">*</span>
                </label>
                <input
                  ref={jurusanRef}
                  id="input-jurusan"
                  name="jurusan"
                  type="text"
                  autoComplete="organization-title"
                  placeholder="Contoh: Teknik Informatika"
                  value={jurusan}
                  onChange={(e) => handleChangeWithReward("jurusan", e.target.value, setJurusan)}
                  onBlur={() => handleFieldBlur("jurusan", jurusan)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.jurusan)}
                  aria-describedby={fieldErrors.jurusan ? "error-jurusan" : undefined}
                  className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    fieldErrors.jurusan
                      ? "border-danger-border bg-danger-bg/40"
                      : "border-border-strong focus:border-primary"
                  }`}
                />
                {fieldErrors.jurusan && (
                  <p id="error-jurusan" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.jurusan}</span>
                  </p>
                )}
              </div>

              {/* Email Aktif */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="input-email" className="text-sm font-semibold text-text-primary">
                  Alamat Email Aktif <span className="text-danger-text" aria-hidden="true">*</span>
                </label>
                <input
                  ref={emailRef}
                  id="input-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Contoh: mahasiswa@unpam.ac.id"
                  value={email}
                  onChange={(e) => handleChangeWithReward("email", e.target.value, setEmail)}
                  onBlur={() => handleFieldBlur("email", email)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "error-email help-email" : "help-email"}
                  className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    fieldErrors.email
                      ? "border-danger-border bg-danger-bg/40"
                      : "border-border-strong focus:border-primary"
                  }`}
                />
                <span id="help-email" className="text-xs text-text-muted">
                  Digunakan untuk pengiriman Kode Registrasi &amp; hasil seleksi.
                </span>
                {fieldErrors.email && (
                  <p id="error-email" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.email}</span>
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* BAGIAN 2: PILIHAN ORMAWA & MOTIVASI */}
          <fieldset className="flex flex-col gap-4 border-b border-border pb-6">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-primary mb-3">
              2. Pilihan ORMAWA &amp; Motivasi
            </legend>

            {/* Dropdown ORMAWA */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="select-ormawa" className="text-sm font-semibold text-text-primary">
                Organisasi Kemahasiswaan (ORMAWA) Tujuan <span className="text-danger-text" aria-hidden="true">*</span>
              </label>

              {ormawaFetchError ? (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-md border border-border-strong bg-surface-subtle p-3 text-xs text-text-secondary">
                  <span>Daftar ORMAWA belum tersedia. Muat ulang untuk menampilkan pilihan organisasi.</span>
                  <button
                    type="button"
                    onClick={fetchOrmawa}
                    className="inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-sm border border-primary-border bg-surface px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary-subtle transition cursor-pointer shrink-0"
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
                  id="select-ormawa"
                  name="id_ormawa"
                  value={selectedOrmawa}
                  disabled={loadingOrmawas}
                  onChange={(e) => handleChangeWithReward("selectedOrmawa", e.target.value, setSelectedOrmawa)}
                  onBlur={() => handleFieldBlur("selectedOrmawa", selectedOrmawa)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.selectedOrmawa)}
                  aria-describedby={fieldErrors.selectedOrmawa ? "error-ormawa help-ormawa" : "help-ormawa"}
                  className={`w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2.5 text-sm font-semibold text-text-primary transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    fieldErrors.selectedOrmawa
                      ? "border-danger-border bg-danger-bg/40"
                      : "border-border-strong focus:border-primary"
                  }`}
                >
                  <option value="">
                    {loadingOrmawas ? "Memuat daftar ORMAWA..." : "-- Pilih ORMAWA yang Dituju --"}
                  </option>
                  {ormawaList.map((orm) => (
                    <option key={orm.id_ormawa} value={orm.id_ormawa} disabled={!orm.bisa_daftar}>
                      {orm.nama_ormawa} —{" "}
                      {orm.bisa_daftar
                        ? `Dibuka (Sisa ${orm.sisa_kuota}/${orm.kuota_pendaftar})`
                        : orm.status_pendaftaran}
                    </option>
                  ))}
                </select>
              )}

              {activeOrmawa && !activeOrmawa.bisa_daftar && (
                <div className="rounded-md bg-warning-bg border border-warning-border p-3 flex items-center gap-2 text-xs font-semibold text-warning-text">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Organisasi ini berstatus "{activeOrmawa.status_pendaftaran}" sehingga belum dapat menerima pendaftaran baru.
                  </span>
                </div>
              )}

              <span id="help-ormawa" className="text-xs text-text-muted">
                Detail periode, sisa kuota, dan persyaratan organisasi otomatis tampil pada panel samping.
              </span>
              {fieldErrors.selectedOrmawa && (
                <p id="error-ormawa" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fieldErrors.selectedOrmawa}</span>
                </p>
              )}
            </div>

            {/* Alasan Bergabung */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="input-alasan" className="text-sm font-semibold text-text-primary">
                Alasan Bergabung ke ORMAWA <span className="text-danger-text" aria-hidden="true">*</span>
              </label>
              <textarea
                ref={alasanRef}
                id="input-alasan"
                name="alasan"
                rows={4}
                autoComplete="off"
                placeholder="Contoh: Saya ingin mengembangkan kepemimpinan dan berkontribusi pada program kerja kemahasiswaan UNPAM."
                value={alasan}
                onChange={(e) => handleChangeWithReward("alasan", e.target.value, setAlasan)}
                onBlur={() => handleFieldBlur("alasan", alasan)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.alasan)}
                aria-describedby={fieldErrors.alasan ? "error-alasan help-alasan" : "help-alasan"}
                className={`w-full min-h-[120px] rounded-md border bg-surface px-3.5 py-3 text-sm text-text-primary placeholder:text-text-muted transition resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  fieldErrors.alasan
                    ? "border-danger-border bg-danger-bg/40"
                    : "border-border-strong focus:border-primary"
                }`}
              />
              <div className="flex items-center justify-between gap-2">
                <span id="help-alasan" className="text-xs text-text-muted">
                  Tuliskan motivasi &amp; kontribusi Anda minimal 15 karakter.
                </span>
                <span className="text-xs tabular-nums text-text-muted font-medium" aria-hidden="true">
                  {alasan.trim().length} karakter
                </span>
              </div>
              {fieldErrors.alasan && (
                <p id="error-alasan" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fieldErrors.alasan}</span>
                </p>
              )}
            </div>
          </fieldset>

          {/* BAGIAN 3: UNGGAH BERKAS KTM */}
          <fieldset className="flex flex-col gap-3">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-primary mb-1">
              3. Unggah Berkas KTM
            </legend>

            <div id="help-ktm" className="flex flex-col gap-1">
              <label htmlFor="input-ktm-file" className="text-sm font-semibold text-text-primary">
                Kartu Tanda Mahasiswa (KTM) <span className="text-danger-text" aria-hidden="true">*</span>
              </label>
              <p className="text-xs text-text-muted">
                Format yang diizinkan: <strong className="text-text-secondary">JPG, PNG, atau PDF</strong> dengan ukuran maksimal <strong className="text-text-secondary">2MB</strong>.
              </p>
            </div>

            <input
              ref={fileInputRef}
              id="input-ktm-file"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              onChange={handleFileChange}
              className="sr-only"
            />

            {!fileKtm ? (
              <div
                ref={dropzoneRef}
                role="button"
                tabIndex={0}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={triggerSelectFile}
                onKeyDown={handleDropzoneKeyDown}
                aria-label="Area unggah berkas KTM. Tarik dan lepas file atau tekan Enter untuk memilih file."
                aria-invalid={Boolean(fieldErrors.fileKtm)}
                aria-describedby={fieldErrors.fileKtm ? "error-ktm help-ktm" : "help-ktm"}
                className={`flex flex-col sm:flex-row items-center justify-between gap-4 border-2 border-dashed rounded-md p-5 cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  fieldErrors.fileKtm
                    ? "border-danger-border bg-danger-bg/40"
                    : isDragActive
                      ? "border-primary bg-primary-subtle"
                      : "border-border-strong hover:border-primary bg-surface-subtle/60 hover:bg-primary-subtle/50"
                }`}
              >
                <div className="flex items-center gap-3.5 text-center sm:text-left flex-col sm:flex-row">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface border border-border text-primary">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-text-primary">
                      Tarik &amp; lepas berkas KTM Anda di sini
                    </span>
                    <span className="text-xs text-text-secondary">
                      atau klik tombol pilih file di samping (mendukung desktop &amp; ponsel)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSelectFile();
                  }}
                  className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Upload className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Pilih File KTM</span>
                </button>
              </div>
            ) : (
              <div
                ref={dropzoneRef}
                tabIndex={-1}
                className="rounded-md border border-success-border bg-success-bg/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {fileKtm.type.startsWith("image/") && fileBase64 ? (
                    <img
                      src={fileBase64}
                      alt={`Pratinjau KTM ${fileKtm.name}`}
                      className="h-14 w-14 shrink-0 rounded-sm object-cover border border-border bg-surface"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-success-text">
                      <FileText className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-success-text">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Berkas KTM siap dikirim</span>
                    </span>
                    <p className="text-sm font-bold text-text-primary truncate mt-0.5" title={fileKtm.name}>
                      {fileKtm.name}
                    </p>
                    <p className="text-xs tabular-nums text-text-secondary">
                      {formatFileSize(fileKtm.size)} • {fileKtm.type === "application/pdf" ? "Dokumen PDF" : "Gambar"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={triggerSelectFile}
                    className="min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-bold text-text-primary hover:bg-surface-subtle transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-md border border-danger-border bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            )}

            {fieldErrors.fileKtm && (
              <p id="error-ktm" role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-text">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.fileKtm}</span>
              </p>
            )}
          </fieldset>

          {/* Tombol Kirim Utama */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || (activeOrmawa ? !activeOrmawa.bisa_daftar : false)}
              aria-busy={submitting}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-md bg-primary hover:bg-primary-hover active:bg-primary-active py-3 px-5 text-sm font-bold text-primary-foreground shadow-card transition disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Sedang mengirim pendaftaran...</span>
                </>
              ) : (
                <span>Kirim Pendaftaran Seleksi</span>
              )}
            </button>
          </div>
        </form>
      </section>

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
