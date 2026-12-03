"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { ContentModal } from "@/components/ContentModal";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EditIcon,
  GripIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/Icons";
import { useDss, type CriterionAttribute } from "@/context/DssContext";
import type { AlternativeInput, CriterionInput } from "@/lib/dss";

export default function InputDataPage() {
  const router = useRouter();
  const {
    analysisTitle,
    setAnalysisTitle,
    activeHistoryId,
    activeDbCalculationId,
    setActiveArchive,
    criteria,
    alternatives,
    matrix,
    dssResult,
    history,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    moveCriterion,
    reorderCriteria,
    addAlternative,
    updateAlternative,
    deleteAlternative,
    setMatrixValue,
    refreshHistoryFromDb,
    resetDemoData,
    clearWorkspace,
  } = useDss();

  const [titleDraft, setTitleDraft] = useState(analysisTitle);
  const [titleSavedMsg, setTitleSavedMsg] = useState(false);
  const [titleErrorMsg, setTitleErrorMsg] = useState<string | null>(null);
  const [matrixErrorMsg, setMatrixErrorMsg] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState<"selesai" | "arsip" | null>(
    null
  );
  const [archiveSuccessOpen, setArchiveSuccessOpen] = useState(false);
  const [dbFeedback, setDbFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const isDuplicateTitle = (candidate: string) => {
    const normalized = candidate.trim().toLowerCase();
    if (!normalized) return false;
    return history.some(
      (h) =>
        h.id !== activeHistoryId &&
        h.title.trim().toLowerCase() === normalized
    );
  };
  const liveDuplicateTitle =
    savingMode === null && isDuplicateTitle(titleDraft);
  const isTitleSaved =
    analysisTitle.trim().length > 0 &&
    titleDraft.trim() === analysisTitle.trim() &&
    !liveDuplicateTitle;

  // Box "Isi nilai secara konsisten" & "Input Penilaian" muncul setelah tombol
  // "Simpan Kriteria dan Alternatif" diklik, atau otomatis terbuka saat melanjutkan Arsip
  const [penilaianUnlocked, setPenilaianUnlocked] = useState(false);

  // Sinkronkan titleDraft ketika data dimuat dari Riwayat (Lanjutkan Input)
  useEffect(() => {
    setTitleDraft(analysisTitle);
    setTitleErrorMsg(null);
  }, [analysisTitle]);

  // Saat melanjutkan Arsip dari Riwayat yang sudah punya kriteria & alternatif,
  // langsung buka bagian Input Penilaian agar user bisa langsung melanjutkan input nilai
  useEffect(() => {
    if (activeHistoryId && criteria.length >= 1 && alternatives.length >= 2) {
      setPenilaianUnlocked(true);
    }
  }, [activeHistoryId, criteria.length, alternatives.length]);

  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Modal Tambah / Edit Kriteria
  const [critModalOpen, setCritModalOpen] = useState(false);
  const [editingCrit, setEditingCrit] = useState<CriterionInput | null>(null);
  const [critForm, setCritForm] = useState({
    code: "",
    name: "",
    unit: "",
    attribute: "benefit" as CriterionAttribute,
  });

  // Modal Tambah / Edit Alternatif
  const [altModalOpen, setAltModalOpen] = useState(false);
  const [editingAlt, setEditingAlt] = useState<AlternativeInput | null>(null);
  const [altForm, setAltForm] = useState({ code: "", name: "" });

  // Pop-up Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "criterion"; id: string; label: string }
    | { kind: "alternative"; id: string; label: string }
    | null
  >(null);

  const MAX_MATRIX_VALUE = 99_999_999;

  const sortedCriteria = dssResult.rankSum.items;
  const totalCells = alternatives.length * criteria.length;
  const filledCells = alternatives.reduce(
    (acc, alt) =>
      acc +
      criteria.filter((c) => {
        const v = matrix[alt.id]?.[c.id];
        return typeof v === "number" && v > 0;
      }).length,
    0
  );
  const hasOverflowCell = alternatives.some((alt) =>
    criteria.some((c) => {
      const v = matrix[alt.id]?.[c.id] ?? 0;
      return Math.abs(v) > MAX_MATRIX_VALUE;
    })
  );

  function focusTitleWithError(
    message = "Wajib isi judul analisis terlebih dahulu."
  ) {
    setTitleErrorMsg(message);
    const el = document.getElementById("analysis-title");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus();
    }
  }

  function handleSaveTitle(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = titleDraft.trim();
    if (!cleaned) {
      focusTitleWithError("Wajib isi judul analisis terlebih dahulu.");
      return;
    }
    if (isDuplicateTitle(cleaned)) {
      focusTitleWithError(
        "Judul analisis tersebut sudah ada. Gunakan judul lain yang berbeda."
      );
      return;
    }
    setTitleErrorMsg(null);
    setAnalysisTitle(cleaned);
    setTitleDraft(cleaned);
    setTitleSavedMsg(true);
    setTimeout(() => setTitleSavedMsg(false), 2500);
  }

  function handleCancelTitle() {
    setTitleDraft(analysisTitle);
    setTitleSavedMsg(false);
    setTitleErrorMsg(null);
  }

  function openAddCriterion() {
    if (!isTitleSaved) {
      focusTitleWithError(
        "Wajib isi judul dan klik Simpan Judul terlebih dahulu sebelum menambah kriteria."
      );
      return;
    }
    setEditingCrit(null);
    setCritForm({
      code: `C${criteria.length + 1}`,
      name: "",
      unit: "",
      attribute: "benefit",
    });
    setCritModalOpen(true);
  }

  function openEditCriterion(c: CriterionInput) {
    setEditingCrit(c);
    setCritForm({
      code: c.code,
      name: c.name,
      unit: c.unit ?? "",
      attribute: c.attribute,
    });
    setCritModalOpen(true);
  }

  function submitCriterion(e: React.FormEvent) {
    e.preventDefault();
    if (!critForm.code.trim() || !critForm.name.trim()) return;
    if (editingCrit) {
      updateCriterion(editingCrit.id, {
        code: critForm.code.trim(),
        name: critForm.name.trim(),
        unit: critForm.unit.trim(),
        attribute: critForm.attribute,
      });
    } else {
      addCriterion({
        code: critForm.code.trim(),
        name: critForm.name.trim(),
        unit: critForm.unit.trim(),
        attribute: critForm.attribute,
      });
    }
    setCritModalOpen(false);
  }

  function openAddAlternative() {
    if (!isTitleSaved) {
      focusTitleWithError(
        "Wajib isi judul dan klik Simpan Judul terlebih dahulu sebelum menambah alternatif."
      );
      return;
    }
    setEditingAlt(null);
    setAltForm({ code: `A${alternatives.length + 1}`, name: "" });
    setAltModalOpen(true);
  }

  function openEditAlternative(a: AlternativeInput) {
    setEditingAlt(a);
    setAltForm({ code: a.code, name: a.name });
    setAltModalOpen(true);
  }

  function submitAlternative(e: React.FormEvent) {
    e.preventDefault();
    if (!altForm.code.trim() || !altForm.name.trim()) return;
    if (editingAlt) {
      updateAlternative(editingAlt.id, {
        code: altForm.code.trim(),
        name: altForm.name.trim(),
      });
    } else {
      addAlternative({
        code: altForm.code.trim(),
        name: altForm.name.trim(),
      });
    }
    setAltModalOpen(false);
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "criterion") {
      deleteCriterion(deleteTarget.id);
    } else {
      deleteAlternative(deleteTarget.id);
    }
    setDeleteTarget(null);
  }

  async function handleSave(status: "selesai" | "arsip") {
    const finalTitle = titleDraft.trim();
    if (!finalTitle || !isTitleSaved) {
      focusTitleWithError(
        liveDuplicateTitle
          ? "Judul analisis tersebut sudah ada. Gunakan judul lain yang berbeda."
          : "Wajib isi judul dan klik Simpan Judul terlebih dahulu."
      );
      return;
    }

    if (hasOverflowCell) {
      setMatrixErrorMsg(
        "Nilai penilaian melebihi batas maksimum (maksimal 99.999.999)."
      );
      document
        .getElementById("input-penilaian")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (status === "selesai" && filledCells < totalCells) {
      setMatrixErrorMsg("Semua nilai penilaian wajib diisi terlebih dahulu.");
      document
        .getElementById("input-penilaian")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setTitleErrorMsg(null);
    setMatrixErrorMsg(null);
    setAnalysisTitle(finalTitle);
    setSavingMode(status);
    setDbFeedback(null);

    let shouldRedirect = false;
    try {
      const res = await fetch("/api/calculations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle,
          status,
          replaceCalculationId: activeDbCalculationId ?? undefined,
          criteria,
          alternatives,
          matrix,
        }),
      });
      const json = (await res.json()) as {
        calculationId?: number;
        error?: string;
      };
      if (res.status === 409) {
        focusTitleWithError(
          json.error ??
          "Judul analisis tersebut sudah ada. Gunakan judul lain yang berbeda."
        );
        return;
      }
      if (res.ok) {
        await refreshHistoryFromDb();
        if (typeof json.calculationId === "number") {
          setActiveArchive(json.calculationId);
        }
        setDbFeedback({
          type: "ok",
          text:
            status === "selesai"
              ? "Perhitungan selesai disimpan."
              : "Data berhasil disimpan sebagai Arsip.",
        });
        if (status === "arsip") {
          setArchiveSuccessOpen(true);
        }
        shouldRedirect = status === "selesai";
      } else {
        const rawErr = json.error ?? "Gagal menyimpan data.";
        const friendlyErr = rawErr.toLowerCase().includes("numeric field overflow")
          ? "Nilai penilaian melebihi batas maksimum yang diizinkan (maksimal 99.999.999)."
          : rawErr;
        setDbFeedback({
          type: "error",
          text:
            res.status === 401
              ? "Sesi login berakhir. Silakan login kembali di /login."
              : friendlyErr,
        });
      }
    } catch {
      setDbFeedback({
        type: "error",
        text: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setSavingMode(null);
      if (shouldRedirect) {
        router.push("/hasil");
      }
    }
  }

  return (
    <AppShell pageTitle="Input Data">
      <div className="space-y-6">
        {/* Judul Halaman + Tombol Isi Data Contoh / Analisis Baru */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
              Input Data Penilaian
            </h1>
            <p className="text-sm text-[#5F7168]">
              Berikan nilai setiap alternatif terhadap kriteria
            </p>
          </div>
          <div className="flex items-center gap-2">
            {criteria.length === 0 && alternatives.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setTitleDraft("Analisis Prioritas Mitigasi Polusi Udara");
                }}
                className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2 text-xs font-bold text-[#14392B] hover:bg-[#FAFBF9] transition cursor-pointer"
              >
                Isi Data Contoh
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearWorkspace();
                  setTitleDraft("");
                  setPenilaianUnlocked(false);
                  setMatrixErrorMsg(null);
                  setDbFeedback(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#14392B] text-white px-4 py-2.5 text-xs font-bold hover:bg-[#174F3B] shadow-xs transition cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points="14 2 14 8 20 8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="12"
                    y1="11"
                    x2="12"
                    y2="17"
                    strokeLinecap="round"
                  />
                  <line
                    x1="9"
                    y1="14"
                    x2="15"
                    y2="14"
                    strokeLinecap="round"
                  />
                </svg>
                <span>Analisis Baru</span>
              </button>
            )}
          </div>
        </div>

        {/* Banner Informasi: Urutan Kriteria */}
        <section className="rounded-xl bg-[#E5F0E8] border border-[#DCE9DF] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#174F3B]">
              URUTAN KRITERIA MENENTUKAN BOBOT PRIORITAS
            </p>
            <p className="text-sm text-[#3A4941]">
              Seret dan lepas untuk mengubah urutan. Rank 1 memiliki bobot
              paling tinggi.
            </p>
          </div>
          <Link
            href="/bobot"
            className="inline-flex items-center justify-center rounded-lg bg-white border border-[#CFDAD3] px-4 py-2 text-xs font-bold text-[#14392B] hover:bg-[#FAFBF9] transition shrink-0 w-fit"
          >
            Lihat Bobot
          </Link>
        </section>

        {/* 1. Kartu Judul Analisis */}
        <form
          onSubmit={handleSaveTitle}
          className="rounded-2xl bg-white border border-[#E3E8E4] px-6 py-5 space-y-3"
        >
          <label
            htmlFor="analysis-title"
            className="block font-display text-[18px] font-extrabold text-[#14211B]"
          >
            Judul Analisis
          </label>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex-1 space-y-1.5">
              <input
                id="analysis-title"
                type="text"
                value={titleDraft}
                onChange={(e) => {
                  setTitleDraft(e.target.value);
                  if (e.target.value.trim()) setTitleErrorMsg(null);
                }}
                placeholder="Masukkan judul analisis..."
                aria-invalid={Boolean(titleErrorMsg || liveDuplicateTitle)}
                className={`w-full h-[44px] rounded-[10px] border px-3.5 text-sm text-[#14211B] focus:outline-none focus:ring-2 transition ${titleErrorMsg || liveDuplicateTitle
                    ? "border-red-500 bg-red-50/40 ring-2 ring-red-500/20 focus:border-red-600 focus:ring-red-500/30"
                    : "border-[#CFDAD3] bg-white focus:ring-[#21604A]/25 focus:border-[#21604A]"
                  }`}
              />
              {(titleErrorMsg || liveDuplicateTitle) && (
                <p className="text-xs font-semibold text-[#B42318]">
                  {titleErrorMsg ??
                    "Judul analisis tersebut sudah ada. Gunakan judul lain yang berbeda."}
                </p>
              )}
              {titleSavedMsg && (
                <p className="text-xs font-semibold text-[#174F3B]">
                  ✓ Judul analisis berhasil disimpan.
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCancelTitle}
                className="h-[44px] px-5 rounded-[10px] border border-[#CFDAD3] bg-white text-sm font-bold text-[#14392B] hover:bg-[#F6F6F2] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-[44px] px-5 rounded-[10px] bg-[#21604A] border border-[#21604A] text-sm font-bold text-white hover:bg-[#174F3B] transition cursor-pointer"
              >
                Simpan Judul
              </button>
            </div>
          </div>
        </form>

        {/* 2. KRITERIA & ALTERNATIF */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* PRIORITAS KRITERIA (7 cols) */}
          <section className="xl:col-span-7 rounded-2xl bg-white border border-[#E3E8E4] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                  PRIORITAS KRITERIA
                </p>
                <h2 className="font-display text-lg font-bold text-[#14211B]">
                  Kriteria ({criteria.length})
                </h2>
                <p className="text-xs text-[#5F7168] mt-0.5 leading-relaxed">
                  Kriteria adalah faktor atau ukuran yang digunakan sebagai
                  dasar untuk menilai dan membandingkan setiap alternatif.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddCriterion}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14392B] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#174F3B] transition shrink-0 cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Tambah Kriteria</span>
              </button>
            </div>

            {sortedCriteria.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CFDAD3] bg-[#FAFBF9] px-6 py-10 text-center space-y-2">
                <p className="font-display text-sm font-bold text-[#14211B]">
                  Belum ada kriteria
                </p>
                <p className="text-xs text-[#5F7168] max-w-sm mx-auto leading-relaxed">
                  Klik Tambah Kriteria untuk menambahkan kriteria pertama,
                  misalnya intensitas lalu lintas.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedCriteria.map((c, index) => (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== index) {
                        reorderCriteria(dragIndex, index);
                      }
                      setDragIndex(null);
                    }}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#E3E8E4] bg-[#FAFBF9] hover:border-[#B4CDBF] px-3.5 py-3 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="text-[#9AA59F] cursor-grab active:cursor-grabbing"
                        title="Seret untuk ubah prioritas"
                      >
                        <GripIcon className="w-4 h-4" />
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-[#14392B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {c.rankOrder}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[#174F3B]">
                            {c.code}
                          </span>
                          <span className="font-semibold text-sm text-[#14211B] truncate">
                            {c.name}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${c.attribute === "benefit"
                                ? "bg-[#E5F0E8] text-[#174F3B]"
                                : "bg-amber-100 text-[#A3652B]"
                              }`}
                          >
                            {c.attribute === "benefit" ? "↑ Benefit" : "↓ Cost"}
                          </span>
                        </div>
                        <p className="text-xs text-[#738078] mt-0.5">
                          {c.unit ? `Satuan: ${c.unit} · ` : ""}
                          Estimasi bobot:{" "}
                          <strong className="text-[#14211B]">
                            {c.weightPercent.toFixed(1)}%
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveCriterion(c.id, "up")}
                        disabled={index === 0}
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Naikkan prioritas"
                      >
                        <ArrowUpIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCriterion(c.id, "down")}
                        disabled={index === sortedCriteria.length - 1}
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Turunkan prioritas"
                      >
                        <ArrowDownIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCriterion(c)}
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-white hover:text-[#14392B] cursor-pointer"
                        title="Edit kriteria"
                      >
                        <EditIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "criterion",
                            id: c.id,
                            label: `${c.code} (${c.name})`,
                          })
                        }
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-red-50 hover:text-[#B42318] cursor-pointer"
                        title="Hapus kriteria"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PRIORITAS ALTERNATIF (5 cols) */}
          <section className="xl:col-span-5 rounded-2xl bg-white border border-[#E3E8E4] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                  PRIORITAS ALTERNATIF
                </p>
                <h2 className="font-display text-lg font-bold text-[#14211B]">
                  Alternatif ({alternatives.length})
                </h2>
                <p className="text-xs text-[#5F7168] mt-0.5 leading-relaxed">
                  Alternatif adalah daftar pilihan atau kandidat yang sedang
                  dibandingkan untuk dipilih yang terbaik.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddAlternative}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14392B] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#174F3B] transition shrink-0 cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Tambah Alternatif</span>
              </button>
            </div>

            {alternatives.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CFDAD3] bg-[#FAFBF9] px-6 py-10 text-center space-y-2">
                <p className="font-display text-sm font-bold text-[#14211B]">
                  Belum ada alternatif
                </p>
                <p className="text-xs text-[#5F7168] max-w-sm mx-auto leading-relaxed">
                  Klik Tambah Alternatif untuk menambahkan alternatif pertama,
                  misalnya nama desa.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {alternatives.map((alt) => (
                  <div
                    key={alt.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E8E4] bg-[#FAFBF9] px-3.5 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center justify-center w-9 h-7 rounded-md bg-[#E5F0E8] text-[#174F3B] font-mono text-xs font-bold shrink-0">
                        {alt.code}
                      </span>
                      <span className="font-semibold text-sm text-[#14211B] truncate">
                        {alt.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditAlternative(alt)}
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-white hover:text-[#14392B] cursor-pointer"
                        title="Edit alternatif"
                      >
                        <EditIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "alternative",
                            id: alt.id,
                            label: `${alt.code} (${alt.name})`,
                          })
                        }
                        className="p-1.5 rounded-md text-[#5F7168] hover:bg-red-50 hover:text-[#B42318] cursor-pointer"
                        title="Hapus alternatif"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Tombol Simpan Kriteria dan Alternatif — Membuka Box Penilaian di bawahnya */}
        <section className="rounded-2xl bg-white border border-[#E3E8E4] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-[#14211B]">
              Simpan Kriteria &amp; Alternatif
            </p>
            <p className="text-xs text-[#5F7168]">
              {criteria.length < 1 || alternatives.length < 2
                ? "Tambahkan minimal 1 kriteria dan 2 alternatif untuk menyimpan."
                : penilaianUnlocked
                  ? "Struktur kriteria & alternatif tersimpan. Lengkapi nilai penilaian di bawah."
                  : `${criteria.length} kriteria dan ${alternatives.length} alternatif siap disimpan untuk membuka tabel penilaian.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={
                savingMode !== null ||
                !isTitleSaved ||
                (criteria.length === 0 && alternatives.length === 0)
              }
              onClick={() => handleSave("arsip")}
              className="rounded-xl border border-[#CFDAD3] bg-white text-[#14211B] px-4 py-2.5 text-sm font-semibold hover:bg-[#F6F6F2] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {savingMode === "arsip" ? "Menyimpan..." : "Simpan sebagai Arsip"}
            </button>
            <button
              type="button"
              disabled={
                !isTitleSaved || criteria.length < 1 || alternatives.length < 2
              }
              onClick={() => {
                setPenilaianUnlocked(true);
                setTimeout(() => {
                  document
                    .getElementById("input-penilaian")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }, 60);
              }}
              className="rounded-xl bg-[#14392B] text-white px-5 py-2.5 text-sm font-bold hover:bg-[#174F3B] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              Simpan Kriteria &amp; Alternatif
            </button>
          </div>
        </section>

        {/* Box "Isi nilai secara konsisten" + Matriks Penilaian — MUNCUL BERBARENGAN setelah Simpan Kriteria & Alternatif diklik */}
        {penilaianUnlocked && criteria.length >= 1 && alternatives.length >= 2 && (
          <div id="input-penilaian" className="space-y-6 scroll-mt-24">
            {/* Info Box: Isi nilai secara konsisten */}
            <section className="rounded-[9px] bg-[#F0F6F1] border border-[#DCE8DE] px-4 py-3.5 flex items-start sm:items-center gap-3">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="w-[18px] h-[18px] text-[#47715B] shrink-0 mt-0.5 sm:mt-0"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
              </svg>
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold text-[#47715B]">
                  Isi nilai secara konsisten
                </h3>
                <p className="text-xs text-[#718B7D] leading-relaxed">
                  Input nilai berdasarkan data dengan satuan yang seragam pada
                  masing-masing kriteria. Sistem akan menormalisasi perbedaan
                  skala secara otomatis sesuai atribut kriteria (Benefit/Cost).
                </p>
              </div>
            </section>

            {/* 3. INPUT DATA PENILAIAN (MATRIKS KEPUTUSAN) */}
            <section className="rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-[#E3E8E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                    MATRIKS KEPUTUSAN
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#14211B]">
                    Penilaian Alternatif
                  </h2>
                </div>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E5F0E8] text-[#174F3B] text-xs font-bold shrink-0">
                  {filledCells} / {totalCells} terisi
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3E8E4] bg-[#FAFBF9]">
                      <th className="py-3.5 px-5 text-xs font-bold text-[#5F7168] uppercase tracking-wider min-w-[180px]">
                        Alternatif
                      </th>
                      {sortedCriteria.map((c) => (
                        <th
                          key={c.id}
                          className="py-3.5 px-3 text-left min-w-[130px]"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#174F3B]">
                              {c.code}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${c.attribute === "benefit"
                                  ? "bg-[#E5F0E8] text-[#174F3B]"
                                  : "bg-amber-100 text-[#A3652B]"
                                }`}
                            >
                              {c.attribute === "benefit" ? "Benefit" : "Cost"}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#14211B] mt-0.5 truncate max-w-[150px]">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-[#738078]">
                            Bobot {c.weightPercent.toFixed(1)}%
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {alternatives.map((alt, rowIdx) => (
                      <tr key={alt.id} className="hover:bg-[#FAFBF9]/60">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center justify-center w-8 h-6 rounded bg-[#E5F0E8] text-[#174F3B] font-mono text-xs font-bold">
                              {alt.code}
                            </span>
                            <span className="font-semibold text-sm text-[#14211B]">
                              {alt.name}
                            </span>
                          </div>
                        </td>
                        {sortedCriteria.map((c, colIdx) => {
                          const cellIndex =
                            rowIdx * sortedCriteria.length + colIdx;
                          const cellVal = matrix[alt.id]?.[c.id] ?? 0;
                          const isOverflow =
                            Math.abs(cellVal) > MAX_MATRIX_VALUE;
                          const isCellEmpty =
                            Boolean(matrixErrorMsg) &&
                            (!Number.isFinite(cellVal) || cellVal <= 0);
                          const hasCellError = isOverflow || isCellEmpty;
                          return (
                            <td key={c.id} className="py-3 px-3">
                              <input
                                type="number"
                                step="any"
                                max={MAX_MATRIX_VALUE}
                                min={0}
                                data-matrix-idx={cellIndex}
                                value={cellVal === 0 ? "" : cellVal}
                                placeholder="0"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const nextIdx = e.shiftKey
                                      ? cellIndex - 1
                                      : cellIndex + 1;
                                    const nextInput =
                                      document.querySelector<HTMLInputElement>(
                                        `input[data-matrix-idx="${nextIdx}"]`
                                      );
                                    if (nextInput) {
                                      nextInput.focus();
                                      nextInput.select();
                                    }
                                  }
                                }}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setMatrixValue(
                                    alt.id,
                                    c.id,
                                    raw === "" ? 0 : parseFloat(raw)
                                  );
                                  setMatrixErrorMsg(null);
                                  setDbFeedback(null);
                                }}
                                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono text-[#14211B] focus:outline-none focus:ring-2 transition ${hasCellError
                                    ? "border-red-500 bg-red-50/60 text-[#B42318] focus:border-red-600 focus:ring-red-500/25"
                                    : "border-[#CFDAD3] bg-white focus:ring-[#174F3B]/30 focus:border-[#174F3B]"
                                  }`}
                              />
                              {isOverflow && (
                                <p className="text-[10px] font-semibold text-[#B42318] mt-1">
                                  Maks. 99.999.999
                                </p>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(matrixErrorMsg || hasOverflowCell) && (
                <div className="mx-6 mt-4 rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-xs font-semibold text-[#B42318] flex items-center gap-2.5">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                  </svg>
                  <span>
                    {hasOverflowCell
                      ? "Nilai penilaian melebihi batas maksimum (maksimal 99.999.999)."
                      : matrixErrorMsg}
                  </span>
                </div>
              )}

              {dbFeedback && (
                <div
                  className={`mx-6 mt-4 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5 ${dbFeedback.type === "ok"
                      ? "bg-[#E5F0E8] border border-[#DCE8DE] text-[#174F3B]"
                      : "bg-red-50 border border-red-300 text-[#B42318]"
                    }`}
                >
                  {dbFeedback.type === "error" && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                    </svg>
                  )}
                  <span>{dbFeedback.text}</span>
                </div>
              )}

              <div className="p-5 sm:p-6 bg-[#FAFBF9] border-t border-[#E3E8E4] flex flex-col sm:flex-row items-center justify-between gap-3">
                <Link
                  href="/bobot"
                  className="text-sm font-semibold text-[#174F3B] hover:underline"
                >
                  Lihat Bobot Rank Sum →
                </Link>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleSave("arsip")}
                    disabled={savingMode !== null}
                    className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2.5 text-sm font-semibold text-[#14211B] hover:bg-[#F6F6F2] disabled:opacity-50 transition cursor-pointer"
                  >
                    {savingMode === "arsip"
                      ? "Menyimpan..."
                      : "Simpan sebagai Arsip"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave("selesai")}
                    disabled={savingMode !== null}
                    className="rounded-xl bg-[#14392B] text-white px-5 py-2.5 text-sm font-bold hover:bg-[#174F3B] disabled:opacity-50 transition cursor-pointer"
                  >
                    {savingMode === "selesai"
                      ? "Menghitung..."
                      : "Hitung Ranking & Simpan"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* MODAL TAMBAH / EDIT KRITERIA — Tinggi & lebar box Atribut disamakan (h-[42px]) */}
      <ContentModal open={critModalOpen} onClose={() => setCritModalOpen(false)}>
        <form
          onSubmit={submitCriterion}
          className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4 shadow-xl"
        >
          <h3 className="font-display text-lg font-bold text-[#14211B]">
            {editingCrit ? "Edit Kriteria" : "Tambah Kriteria"}
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Kode
              </label>
              <input
                type="text"
                required
                value={critForm.code}
                onChange={(e) =>
                  setCritForm((f) => ({ ...f, code: e.target.value }))
                }
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Nama Kriteria
              </label>
              <input
                type="text"
                required
                value={critForm.name}
                onChange={(e) =>
                  setCritForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Contoh: PM2.5"
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Satuan (Opsional)
              </label>
              <input
                type="text"
                value={critForm.unit}
                onChange={(e) =>
                  setCritForm((f) => ({ ...f, unit: e.target.value }))
                }
                placeholder="µg/m³, %, Skor"
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Atribut
              </label>
              <select
                value={critForm.attribute}
                onChange={(e) =>
                  setCritForm((f) => ({
                    ...f,
                    attribute: e.target.value as CriterionAttribute,
                  }))
                }
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              >
                <option value="benefit">↑ Benefit</option>
                <option value="cost">↓ Cost</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCritModalOpen(false)}
              className="rounded-xl border border-[#CFDAD3] px-4 py-2 text-sm font-semibold text-[#5F7168] hover:bg-[#F6F6F2] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </ContentModal>

      {/* MODAL TAMBAH / EDIT ALTERNATIF */}
      <ContentModal open={altModalOpen} onClose={() => setAltModalOpen(false)}>
        <form
          onSubmit={submitAlternative}
          className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4 shadow-xl"
        >
          <h3 className="font-display text-lg font-bold text-[#14211B]">
            {editingAlt ? "Edit Alternatif" : "Tambah Alternatif"}
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Kode
              </label>
              <input
                type="text"
                required
                value={altForm.code}
                onChange={(e) =>
                  setAltForm((f) => ({ ...f, code: e.target.value }))
                }
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                Nama Alternatif / Wilayah
              </label>
              <input
                type="text"
                required
                value={altForm.name}
                onChange={(e) =>
                  setAltForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Contoh: Cikeruh"
                className="w-full h-[42px] rounded-lg border border-[#CFDAD3] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAltModalOpen(false)}
              className="rounded-xl border border-[#CFDAD3] px-4 py-2 text-sm font-semibold text-[#5F7168] hover:bg-[#F6F6F2] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </ContentModal>

      {/* POP-UP KONFIRMASI HAPUS */}
      <ConfirmDeleteModal
        open={deleteTarget !== null}
        title={
          deleteTarget?.kind === "criterion"
            ? "Hapus Kriteria?"
            : "Hapus Alternatif?"
        }
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus ${deleteTarget.label}? Seluruh nilai penilaian yang terkait pada matriks keputusan juga akan dihapus.`
            : ""
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* POP-UP BERHASIL DISIMPAN SEBAGAI ARSIP */}
      <ContentModal
        open={archiveSuccessOpen}
        onClose={() => setArchiveSuccessOpen(false)}
      >
        <div className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4 shadow-xl">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#174F3B]">
              ARSIP TERSIMPAN
            </p>
            <h3 className="font-display text-lg font-bold text-[#14211B]">
              Data berhasil disimpan sebagai Arsip
            </h3>
            <p className="text-sm text-[#5F7168] leading-relaxed">
              Analisis <strong className="text-[#14211B]">{analysisTitle}</strong>{" "}
              telah disimpan ke Riwayat dengan status Arsip. Anda bisa langsung
              melanjutkan pengisian nilai di halaman ini atau membukanya nanti di
              menu Riwayat.
            </p>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setArchiveSuccessOpen(false)}
              className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2 text-sm font-semibold text-[#5F7168] hover:bg-[#F6F6F2] cursor-pointer"
            >
              Lanjut di Sini
            </button>
            <button
              type="button"
              onClick={() => {
                setArchiveSuccessOpen(false);
                router.push("/riwayat");
              }}
              className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] transition cursor-pointer"
            >
              Lihat Riwayat
            </button>
          </div>
        </div>
      </ContentModal>
    </AppShell>
  );
}
