"use client";

import React from "react";
import { ContentModal } from "./ContentModal";

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Pop-up konfirmasi hapus yang muncul di tengah area konten (tanpa menutupi sidebar).
 */
export function ConfirmDeleteModal({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <ContentModal open={open} onClose={onCancel}>
      <div className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4 shadow-xl">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B42318]">
            KONFIRMASI HAPUS
          </p>
          <h3 className="font-display text-lg font-bold text-[#14211B]">
            {title}
          </h3>
          <p className="text-sm text-[#5F7168] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2 text-sm font-semibold text-[#5F7168] hover:bg-[#F6F6F2] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[#B42318] text-white px-4 py-2 text-sm font-semibold hover:bg-[#961B12] transition cursor-pointer"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </ContentModal>
  );
}
