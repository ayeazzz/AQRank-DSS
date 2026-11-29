"use client";

import React from "react";
import { useDss } from "@/context/DssContext";

interface ContentModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Modal yang muncul tepat di tengah area halaman konten (TANPA menutupi sidebar di desktop).
 */
export function ContentModal({ open, onClose, children }: ContentModalProps) {
  const { sidebarCollapsed } = useDss();

  if (!open) return null;

  return (
    <div
      className={`fixed inset-y-0 right-0 left-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4 transition-all ${
        sidebarCollapsed ? "lg:left-[72px]" : "lg:left-[252px]"
      }`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
