"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { TrashIcon } from "@/components/Icons";
import { useDss, type HistoryItem } from "@/context/DssContext";

export default function RiwayatPage() {
  const router = useRouter();
  const { history, loadFromHistory, deleteHistory } = useDss();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "semua" | "selesai" | "arsip"
  >("semua");
  const [deleteTarget, setDeleteTarget] = useState<HistoryItem | null>(null);

  const filtered = history.filter((item) => {
    const matchQuery = item.title.toLowerCase().includes(query.toLowerCase());
    const matchStatus =
      statusFilter === "semua" ? true : item.status === statusFilter;
    return matchQuery && matchStatus;
  });

  async function handleOpen(item: HistoryItem) {
    await loadFromHistory(item.id);
    if (item.status === "arsip") {
      router.push("/input-data");
    } else {
      router.push("/hasil");
    }
  }

  return (
    <AppShell pageTitle="Riwayat">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#738078]">
            AQ-RANK · DSS
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
            Riwayat Analisis
          </h1>
          <p className="text-sm text-[#5F7168]">
            Daftar analisis yang sudah selesai dihitung (Selesai) maupun data
            yang disimpan sebelum perhitungan akhir (Arsip).
          </p>
        </div>

        {/* Search & Filter — Hanya Selesai dan Arsip */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari riwayat analisis..."
            className="flex-1 rounded-xl border border-[#CFDAD3] bg-white px-4 py-2.5 text-sm text-[#14211B] focus:outline-none focus:ring-2 focus:ring-[#174F3B]/30 focus:border-[#174F3B]"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "semua" | "selesai" | "arsip")
            }
            className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2.5 text-sm font-medium text-[#14211B]"
          >
            <option value="semua">Semua Status</option>
            <option value="selesai">Selesai</option>
            <option value="arsip">Arsip</option>
          </select>
        </div>

        {/* List Riwayat */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E3E8E4] p-10 text-center text-sm text-[#738078]">
              {history.length === 0
                ? "Belum ada riwayat analisis di database."
                : "Tidak ada riwayat analisis yang cocok dengan pencarian Anda."}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#E3E8E4] hover:border-[#B4CDBF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="font-display font-bold text-base text-[#14211B]">
                      {item.title}
                    </h2>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${item.status === "selesai"
                        ? "bg-[#E5F0E8] text-[#174F3B]"
                        : "bg-[#EDF0ED] text-[#5F7168]"
                        }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#5F7168]">
                    {item.alternativesCount} alternatif · {item.criteriaCount}{" "}
                    kriteria
                    {item.status === "selesai" && item.topAlternative ? (
                      <>
                        {" "}
                        · Prioritas Utama:{" "}
                        <strong className="text-[#14211B]">
                          {item.topAlternative}
                        </strong>{" "}
                        (CI = {(item.topScore ?? 0).toFixed(3)})
                      </>
                    ) : (
                      <> · Belum selesai sampai perhitungan akhir</>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#738078]">
                      TANGGAL
                    </p>
                    <p className="text-xs font-semibold text-[#14211B]">
                      {item.date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpen(item)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${item.status === "selesai"
                      ? "bg-[#14392B] text-white hover:bg-[#174F3B]"
                      : "border border-[#CFDAD3] bg-white text-[#14211B] hover:bg-[#F6F6F2]"
                      }`}
                  >
                    {item.status === "selesai"
                      ? "Buka Hasil"
                      : "Lanjutkan Input"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-xl border border-[#E3E8E4] text-[#5F7168] hover:bg-red-50 hover:text-[#B42318] cursor-pointer"
                    title="Hapus riwayat"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* POP-UP KONFIRMASI HAPUS RIWAYAT */}
      <ConfirmDeleteModal
        open={deleteTarget !== null}
        title="Hapus Riwayat Analisis?"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus riwayat "${deleteTarget.title}"? Data yang sudah dihapus tidak dapat dikembalikan.`
            : ""
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteHistory(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </AppShell>
  );
}
