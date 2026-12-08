import React from "react";
import FloatingAlertModal from "./FloatingAlertModal.js";

interface RateLimitModalProps {
  open: boolean;
  message: string;
  onClose: () => void;
}

export default function RateLimitModal({ open, message, onClose }: RateLimitModalProps) {
  return (
    <FloatingAlertModal
      open={open}
      variant="warning"
      title="Batas Percobaan Tercapai"
      message={
        message ||
        "Terlalu banyak percobaan login atau pengecekan status. Silakan tunggu 15 menit sebelum mencoba lagi."
      }
      note="Pembatasan sementara ini diterapkan otomatis oleh sistem keamanan SIPO UNPAM untuk melindungi akun dan privasi data pendaftar."
      confirmLabel="Mengerti"
      onClose={onClose}
    />
  );
}
