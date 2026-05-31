import React, { useState, useEffect, useRef } from "react";
import { Upload, FileCode, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Ormawa } from "../types.js";
import Swal from "sweetalert2";

export default function PendaftaranForm() {
  // State List ORMAWA dari Server
  const [ormawaList, setOrmawaList] = useState<Ormawa[]>([]);
  const [selectedOrmawa, setSelectedOrmawa] = useState("");

  // State Form Input
  const [nim, setNim] = useState("");
  const [nama, setNama] = useState("");
  const [jurusan, setJurusan] = useState("");
  const [email, setEmail] = useState("");
  const [alasan, setAlasan] = useState("");
  
  // State File KTM
  const [fileKtm, setFileKtm] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>("");
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State Handler Operasional
  const [loading, setLoading] = useState(false);
  const [loadingOrmawas, setLoadingOrmawas] = useState(true);
  const [feedback, setFeedback] = useState<{ status: "idle" | "success" | "error"; message: string }>({
    status: "idle",
    message: ""
  });

  // Fetch ORMAWA dari API pada saat Load Component
  useEffect(() => {
    const fetchOrmawa = async () => {
      try {
        const response = await fetch("/api/ormawa");
        const result = await response.json();
        if (response.ok && result.success) {
          setOrmawaList(result.data || []);
        }
      } catch (err) {
        console.error("Gagal mengambil daftar ormawa:", err);
      } finally {
        setLoadingOrmawas(false);
      }
    };
    fetchOrmawa();
  }, []);

  // Validasi format NIM di Client: harus tepat 10 digit angka saja
  const validateNim = (val: string) => {
    const nimRegex = /^[0-9]{10}$/;
    return nimRegex.test(val);
  };

  // Handler Konversi Berkas ke Base64 (Untuk durabilitas di Cloud Run SQLite database)
  const handleFileProcessing = async (file: File) => {
    const maxSizeBytes = 2 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      Swal.fire({
        title: "Ukuran Berkas Terlalu Besar",
        text: `Berkas "${file.name}" melebihi batas maksimal 2MB.`,
        icon: "warning",
        confirmButtonColor: "#14b8a6", // Teal-500 style
        confirmButtonText: "Mengerti"
      });
      setFeedback({
        status: "error",
        message: `Berkas "${file.name}" melebihi batas maksimal 2MB.`
      });
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      Swal.fire({
        title: "Format Tidak Didukung",
        text: "Format berkas tidak didukung. Harap gunakan format Gambar (JPG/PNG) atau PDF.",
        icon: "error",
        confirmButtonColor: "#f43f5e", // Red-500
        confirmButtonText: "Mengerti"
      });
      setFeedback({
        status: "error",
        message: "Format berkas tidak didukung. Harap gunakan format Gambar (JPG/PNG) atau PDF."
      });
      return;
    }

    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
        setFileKtm(file);
        setFeedback({ status: "idle", message: "" });
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Gagal memproses berkas:", err);
      setFeedback({ status: "error", message: "Gagal memproses berkas yang dipilih." });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcessing(e.target.files[0]);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback({ status: "idle", message: "" });

    if (!selectedOrmawa) {
      Swal.fire({
        title: "Pilih ORMAWA",
        text: "Silakan pilih organisasi (ORMAWA) yang ingin dituju terlebih dahulu.",
        icon: "info",
        confirmButtonColor: "#0f172a"
      });
      setFeedback({
        status: "error",
        message: "Silakan pilih organisasi (ORMAWA) yang ingin dituju terlebih dahulu."
      });
      return;
    }

    if (!validateNim(nim)) {
      Swal.fire({
        title: "NIM Tidak Valid",
        text: "NIM tidak valid! Pastikan NIM terdiri dari tepat 10 digit angka saja tanpa spasi/huruf.",
        icon: "warning",
        confirmButtonColor: "#0f172a"
      });
      setFeedback({
        status: "error",
        message: "NIM tidak valid! Pastikan NIM terdiri dari tepat 10 digit angka saja tanpa spasi/huruf."
      });
      return;
    }

    if (!nama.trim() || !jurusan.trim() || !email.includes("@") || !alasan.trim()) {
      Swal.fire({
        title: "Isian Tidak Lengkap",
        text: "Semua form input wajib diisi dengan benar. Mohon periksa kembali.",
        icon: "warning",
        confirmButtonColor: "#0f172a"
      });
      setFeedback({
        status: "error",
        message: "Semua form input wajib diisi dengan benar. Mohon periksa kembali."
      });
      return;
    }

    if (!fileBase64) {
      Swal.fire({
        title: "Unggah KTM",
        text: "Harap unggah Berkas Kartu Tanda Mahasiswa (KTM) terlebih dahulu.",
        icon: "warning",
        confirmButtonColor: "#0f172a"
      });
      setFeedback({
        status: "error",
        message: "Harap unggah Berkas Kartu Tanda Mahasiswa (KTM) terlebih dahulu."
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/pendaftaran", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id_ormawa: selectedOrmawa,
          nim: nim.trim(),
          nama: nama.trim(),
          jurusan: jurusan.trim(),
          email: email.trim(),
          alasan: alasan.trim(),
          berkas_ktm: fileBase64
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengirimkan pendaftaran.");
      }

      Swal.fire({
        title: "Pendaftaran Berhasil!",
        text: "Data kamu telah aman tersimpan di sistem. Silakan cek status seleksi secara berkala.",
        icon: "success",
        confirmButtonText: "Oke",
        confirmButtonColor: "#0f172a", // Slate-900 style
      });

      setFeedback({
        status: "success",
        message: result.message || "Pendaftaran Anda berhasil dikirim!"
      });

      // Reset form pendaftaran setelah sukses
      setNim("");
      setNama("");
      setJurusan("");
      setEmail("");
      setAlasan("");
      setSelectedOrmawa("");
      setFileKtm(null);
      setFileBase64("");

    } catch (err: any) {
      console.error(err);
      Swal.fire({
        title: "Gagal Mengajukan",
        text: err.message || "Koneksi ke sistem bermasalah. Silakan coba lagi nanti.",
        icon: "error",
        confirmButtonColor: "#ef4444"
      });
      setFeedback({
        status: "error",
        message: err.message || "Koneksi ke sistem bermasalah. Silakan coba lagi nanti."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-6">
      
      {/* Judul & Deskripsi Bagian */}
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl font-bold text-slate-800">Formulir Pendaftaran Online Anggota ORMAWA</h2>
        <p className="text-xs text-slate-500 mt-1">
          Lengkapi formulir di bawah ini secara lengkap untuk mengajukan pendaftaran seleksi ke salah satu organisasi kemahasiswaan kampus kami.
        </p>
      </div>

      {/* Box Notifikasi Feedback */}
      {feedback.status !== "idle" && (
        <div 
          className={`flex items-start gap-3 p-4 rounded-xl text-sm ${
            feedback.status === "success" 
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800" 
              : "bg-amber-50 border border-amber-200 text-amber-800"
          }`}
        >
          {feedback.status === "success" ? (
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          )}
          <div>
            <span className="font-semibold block">
              {feedback.status === "success" ? "Berhasil!" : "Mohon Perhatian"}
            </span>
            <p className="mt-0.5 text-xs text-opacity-90">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* Main Formulir */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        
        {/* Dropdown Pilihan ORMAWA */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="select-ormawa" className="text-xs font-semibold text-slate-700">
            Pilih Organisasi Kemahasiswaan (ORMAWA) <span className="text-red-500">*</span>
          </label>
          {loadingOrmawas ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 py-2.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
              <span>Memuat organisasi aktif...</span>
            </div>
          ) : (
            <select
              id="select-ormawa"
              required
              value={selectedOrmawa}
              onChange={(e) => setSelectedOrmawa(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 bg-white outline-none transition focus:border-teal-500 font-sans cursor-pointer"
            >
              <option value="">-- PILIH ORMAWA YANG DITUJU --</option>
              {ormawaList.map((orm) => (
                <option key={orm.id_ormawa} value={orm.id_ormawa}>
                  {orm.nama_ormawa}
                </option>
              ))}
            </select>
          )}
          <span className="text-2xs text-slate-400">
            * Data Calon pendaftar akan terisolasi dan ditinjau khusus oleh Admin dari ORMAWA yang Anda pilih.
          </span>
        </div>

        {/* Row input NIM (10 Digit Angka) */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="input-nim" className="text-xs font-semibold text-slate-700">
            NIM (Nomor Induk Mahasiswa) <span className="text-red-500">*</span>
          </label>
          <input
            id="input-nim"
            type="text"
            required
            maxLength={10}
            placeholder="Contoh: 1215011234 (10 digit angka)"
            value={nim}
            onChange={(e) => setNim(e.target.value.replace(/[^0-9]/g, ""))}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          />
          <span className="text-2xs text-slate-400">
            * Wajib diisi tepat 10 digit numerik. Karakter selain angka akan diabaikan secara otomatis.
          </span>
        </div>

        {/* Row input Nama Lengkap */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="input-nama" className="text-xs font-semibold text-slate-700">
            Nama Lengkap <span className="text-red-500">*</span>
          </label>
          <input
            id="input-nama"
            type="text"
            required
            placeholder="Ketikkan nama lengkap Anda..."
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          />
        </div>

        {/* Baris Dua Kolom: Jurusan & Email */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Kolom Jurusan */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-jurusan" className="text-xs font-semibold text-slate-700">
              Jurusan / Program Studi <span className="text-red-500">*</span>
            </label>
            <input
              id="input-jurusan"
              type="text"
              required
              placeholder="Contoh: Teknik Informatika"
              value={jurusan}
              onChange={(e) => setJurusan(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>

          {/* Kolom Email */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-email" className="text-xs font-semibold text-slate-700">
              Alamat Email Aktif <span className="text-red-500">*</span>
            </label>
            <input
              id="input-email"
              type="email"
              required
              placeholder="Contoh: nama@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* Textarea Alasan Bergabung */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="input-alasan" className="text-xs font-semibold text-slate-700">
            Alasan Bergabung ke ORMAWA <span className="text-red-500">*</span>
          </label>
          <textarea
            id="input-alasan"
            required
            rows={4}
            placeholder="Jelaskan motivasi Anda bergabung dan apa kontribusi yang ingin Anda berikan..."
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-1 focus:ring-teal-500 resize-none"
          />
        </div>

        {/* Drag-and-drop File Upload Area (KTM) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700">
            Unggah Kartu Tanda Mahasiswa (KTM) <span className="text-red-500">*</span>
          </label>
          
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerSelectFile}
            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-5 cursor-pointer transition ${
              isDragActive 
                ? "border-teal-500 bg-teal-50/40" 
                : fileKtm 
                  ? "border-emerald-400 bg-emerald-50/20" 
                  : "border-slate-300 hover:border-slate-400 bg-slate-50/40 hover:bg-slate-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            {fileKtm ? (
              <div className="flex flex-col items-center gap-1.5 text-slate-700 text-center">
                <FileCode className="h-8 w-8 text-emerald-500" />
                <span className="text-xs font-semibold text-slate-800 max-w-xs truncate">
                  {fileKtm.name}
                </span>
                <span className="text-2xs text-slate-400 font-mono">
                  {(fileKtm.size / 1024).toFixed(1)} KB • Terpilih
                </span>
                <span className="text-2xs text-teal-600 underline mt-1">
                  Klik untuk mengganti berkas KTM
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-slate-500 text-center">
                <Upload className="h-8 w-8 text-slate-400" />
                <span className="text-xs font-medium text-slate-700">
                  Drag & Drop berkas KTM Anda ke sini, atau <span className="text-teal-600 font-semibold">klik untuk memilih</span>
                </span>
                <span className="text-2xs text-slate-400">
                  Mendukung Gambar (JPG, PNG) atau PDF dengan ukuran maksimal 2MB
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Tombol Kirim Form */}
        <div className="mt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 hover:translate-y-[-1px] active:translate-y-0 disabled:bg-slate-400 disabled:pointer-events-none cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
                <span>Sedang mengirim pendaftaran...</span>
              </>
            ) : (
              <span>Kirim Pendaftaran Seleksi</span>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
