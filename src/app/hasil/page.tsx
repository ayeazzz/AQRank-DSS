"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { DownloadIcon, TrophyIcon } from "@/components/Icons";
import { useDss } from "@/context/DssContext";

type DetailStep = 1 | 2 | 3 | 4;

function getPriorityBadgeStyle(priorityOrder: number): string {
  if (priorityOrder === 1) {
    // Prioritas Utama (rank terbawah / CI terendah) -> Merah
    return "bg-red-100 text-[#B42318] border border-red-200";
  }
  if (priorityOrder === 2) {
    // Prioritas Kedua -> Oranye Muda
    return "bg-orange-100 text-[#C2410C] border border-orange-200";
  }
  if (priorityOrder === 3) {
    // Prioritas Ketiga -> Kuning
    return "bg-amber-100 text-[#A16207] border border-amber-200";
  }
  // Prioritas Keempat (rank 1 / CI tertinggi) -> Abu-abu
  return "bg-[#EDF0ED] text-[#5F7168] border border-[#DCE2DC]";
}

function getPriorityBarColor(priorityOrder: number): string {
  if (priorityOrder === 1) return "bg-[#B42318]";
  if (priorityOrder === 2) return "bg-[#EA580C]";
  if (priorityOrder === 3) return "bg-[#CA8A04]";
  return "bg-[#9AA59F]";
}

function getRankCircleStyle(priorityOrder: number): string {
  if (priorityOrder === 1) return "bg-red-100 text-[#B42318]";
  if (priorityOrder === 2) return "bg-orange-100 text-[#C2410C]";
  if (priorityOrder === 3) return "bg-amber-100 text-[#A16207]";
  return "bg-[#EDF0ED] text-[#5F7168]";
}

export default function HasilRankingPage() {
  const { analysisTitle, dssResult } = useDss();
  const {
    criteria,
    alternatives,
    decisionMatrix,
    divisors,
    normalizedMatrix,
    weightedMatrix,
    idealSolutions,
    rankings,
  } = dssResult.topsis;

  const [showDetail, setShowDetail] = useState(true);
  const [step, setStep] = useState<DetailStep>(4);

  // Index 0 = Prioritas Utama (nilai CI terendah / rank terbawah)
  const topPriority = rankings[0];

  function handleDownloadCsv() {
    const esc = (v: string | number) => {
      const s = String(v);
      return s.includes(",") || s.includes('"') || s.includes("\n")
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const row = (cols: (string | number)[]) => cols.map(esc).join(",");

    const lines: string[] = [];
    // Instruksi resmi Excel agar kolom otomatis terpisah rapi di semua regional setting (Indonesia & US)
    lines.push("sep=,");

    const exportedAt = new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // Header Laporan
    lines.push(row(["LAPORAN HASIL ANALISIS AQ-RANK DSS (RANK SUM + TOPSIS)"]));
    lines.push(row(["Judul Analisis", analysisTitle || "Analisis Kualitas Udara"]));
    lines.push(row(["Tanggal Ekspor", exportedAt]));
    lines.push(row(["Jumlah Kriteria (n)", dssResult.rankSum.n]));
    lines.push(row(["Jumlah Alternatif", alternatives.length]));
    if (topPriority) {
      lines.push(
        row([
          "Rekomendasi Prioritas Utama",
          `${topPriority.code} - ${topPriority.name} (Ci = ${topPriority.preferenceScore.toFixed(4)}, Rank ${topPriority.rank})`,
        ])
      );
    }
    lines.push("");

    // BAGIAN 1: PEMBOBOTAN RANK SUM
    lines.push(row(["BAGIAN 1: PEMBOBOTAN KRITERIA (METODE RANK SUM)"]));
    lines.push(
      row([
        "Kode",
        "Kriteria",
        "Atribut",
        "Rank (rj)",
        "n + 1 - rj",
        "2 * (n + 1 - rj)",
        "Penyebut n(n+1)",
        "Bobot (Wj)",
        "Bobot (%)",
      ])
    );
    for (const c of dssResult.rankSum.items) {
      lines.push(
        row([
          c.code,
          c.name,
          c.attribute,
          c.rankOrder,
          c.reverseRank,
          c.numerator,
          c.denominator,
          c.weight.toFixed(6),
          `${c.weightPercent.toFixed(2)}%`,
        ])
      );
    }
    lines.push(
      row([
        "Total",
        "",
        "",
        "",
        dssResult.rankSum.totalReverseRank,
        dssResult.rankSum.totalNumerator,
        dssResult.rankSum.denominator,
        dssResult.rankSum.totalWeight.toFixed(6),
        "100.00%",
      ])
    );
    lines.push("");

    // BAGIAN 2: LANGKAH 1 - MATRIKS KEPUTUSAN (X)
    lines.push(row(["BAGIAN 2: LANGKAH 1 - MATRIKS KEPUTUSAN (X)"]));
    lines.push(
      row([
        "Kode",
        "Alternatif",
        ...criteria.map((c) => `${c.code} (${c.name} - ${c.attribute})`),
      ])
    );
    for (const alt of alternatives) {
      lines.push(
        row([
          alt.code,
          alt.name,
          ...criteria.map((c) => decisionMatrix[alt.id]?.[c.id] ?? 0),
        ])
      );
    }
    lines.push(
      row([
        "Pembagi",
        "sqrt(sum(x^2))",
        ...criteria.map((c) => (divisors[c.id] ?? 0).toFixed(6)),
      ])
    );
    lines.push("");

    // BAGIAN 3: LANGKAH 2 - MATRIKS TERNORMALISASI (R)
    lines.push(row(["BAGIAN 3: LANGKAH 2 - MATRIKS TERNORMALISASI (R)"]));
    lines.push(
      row(["Kode", "Alternatif", ...criteria.map((c) => c.code)])
    );
    for (const alt of alternatives) {
      lines.push(
        row([
          alt.code,
          alt.name,
          ...criteria.map((c) =>
            (normalizedMatrix[alt.id]?.[c.id] ?? 0).toFixed(6)
          ),
        ])
      );
    }
    lines.push("");

    // BAGIAN 4: LANGKAH 3 - MATRIKS TERBOBOT (Y) & SOLUSI IDEAL (A+, A-)
    lines.push(
      row(["BAGIAN 4: LANGKAH 3 - MATRIKS TERBOBOT (Y = W * R) & SOLUSI IDEAL"])
    );
    lines.push(
      row([
        "Kode",
        "Alternatif",
        ...criteria.map((c) => `${c.code} (W=${c.weight.toFixed(3)})`),
      ])
    );
    for (const alt of alternatives) {
      lines.push(
        row([
          alt.code,
          alt.name,
          ...criteria.map((c) =>
            (weightedMatrix[alt.id]?.[c.id] ?? 0).toFixed(6)
          ),
        ])
      );
    }
    lines.push(
      row([
        "A+",
        "Solusi Ideal Positif",
        ...idealSolutions.map((ideal) => ideal.positive.toFixed(6)),
      ])
    );
    lines.push(
      row([
        "A-",
        "Solusi Ideal Negatif",
        ...idealSolutions.map((ideal) => ideal.negative.toFixed(6)),
      ])
    );
    lines.push("");

    // BAGIAN 5: LANGKAH 4 - JARAK IDEAL & HASIL RANKING AKHIR
    lines.push(
      row(["BAGIAN 5: LANGKAH 4 - JARAK IDEAL & HASIL RANKING AKHIR (TOPSIS)"])
    );
    lines.push(
      row([
        "Prioritas",
        "Peringkat (Rank)",
        "Kode",
        "Alternatif",
        "Jarak Ideal Positif (D+)",
        "Jarak Ideal Negatif (D-)",
        "Ci = D- / (D+ + D-)",
        "Performa (%)",
        "Status Prioritas",
      ])
    );
    for (const r of rankings) {
      lines.push(
        row([
          r.priorityOrder,
          r.rank,
          r.code,
          r.name,
          r.distancePositive.toFixed(6),
          r.distanceNegative.toFixed(6),
          r.preferenceScore.toFixed(6),
          `${Math.round(r.preferenceScore * 100)}%`,
          r.statusLabel,
        ])
      );
    }

    // Tambahkan BOM UTF-8 (\uFEFF) dan CRLF (\r\n) standar RFC 4180 agar terbuka rapi di Microsoft Excel
    const csv = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const slug = (analysisTitle || "aqrank-hasil-topsis")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-dss-${slug || "aqrank"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell pageTitle="Hasil Ranking">
      <div className="space-y-6">
        {/* Judul Halaman */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
              Hasil Ranking
            </h1>
            <p className="text-sm text-[#5F7168]">
              Urutan prioritas strategi mitigasi polusi udara — {analysisTitle}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDetail((v) => !v)}
              className="rounded-xl border border-[#CFDAD3] bg-white px-4 py-2 text-sm font-semibold text-[#14211B] hover:bg-[#FAFBF9] cursor-pointer"
            >
              {showDetail ? "Sembunyikan Detail" : "Detail Perhitungan"}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer"
            >
              <DownloadIcon className="w-4 h-4" />
              <span>Unduh Laporan</span>
            </button>
          </div>
        </div>

        {/* Jika belum ada data yang dihitung */}
        {rankings.length === 0 ? (
          <section className="rounded-2xl bg-white border border-[#E3E8E4] p-12 text-center space-y-3">
            <p className="font-display text-base font-bold text-[#14211B]">
              Belum ada hasil perhitungan
            </p>
            <p className="text-sm text-[#5F7168] max-w-md mx-auto">
              Tambahkan kriteria, alternatif, dan nilai penilaian di halaman
              Input Data terlebih dahulu untuk melihat hasil ranking TOPSIS.
            </p>
            <div className="pt-2">
              <Link
                href="/input-data"
                className="inline-flex items-center rounded-xl bg-[#14392B] text-white px-5 py-2.5 text-sm font-bold hover:bg-[#174F3B]"
              >
                Ke Input Data →
              </Link>
            </div>
          </section>
        ) : (
          <>
        {/* Kartu REKOMENDASI UTAMA — Nilai preferensi (CI) terendah = Prioritas Utama */}
        {topPriority && (
          <section className="rounded-2xl bg-[#123D2D] text-white p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                <TrophyIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#CFE0D5]">
                  REKOMENDASI UTAMA · RANK {topPriority.rank}
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  {topPriority.code} — {topPriority.name}
                </h2>
                <p className="text-sm text-[#CFE0D5] max-w-xl">
                  Alternatif {topPriority.code} memperoleh nilai preferensi
                  terendah dan direkomendasikan sebagai prioritas mitigasi.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 px-6 py-4 text-right shrink-0">
              <p className="text-[11px] uppercase tracking-wider text-[#CFE0D5]">
                NILAI AKHIR (CI)
              </p>
              <p className="font-display text-3xl font-extrabold text-white font-mono">
                {topPriority.preferenceScore.toFixed(3)}
              </p>
              <span className="inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white">
                {topPriority.statusLabel}
              </span>
            </div>
          </section>
        )}

        {/* Tabel HASIL AKHIR — Peringkat Alternatif */}
        <section className="rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E3E8E4]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
              HASIL AKHIR
            </p>
            <h2 className="font-display text-lg font-bold text-[#14211B]">
              Peringkat Alternatif (TOPSIS)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E3E8E4] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#738078]">
                  <th className="py-3.5 px-6 w-20">Rank</th>
                  <th className="py-3.5 px-4">Alternatif</th>
                  <th className="py-3.5 px-4">CI</th>
                  <th className="py-3.5 px-4">Performa</th>
                  <th className="py-3.5 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0ED]">
                {rankings.map((item) => {
                  const pct = Math.round(item.preferenceScore * 100);
                  return (
                    <tr key={item.alternativeId} className="hover:bg-[#FAFBF9]">
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-display font-bold text-sm ${getRankCircleStyle(
                            item.priorityOrder
                          )}`}
                        >
                          {item.rank}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center justify-center w-9 h-7 rounded-md bg-[#E5F0E8] text-[#174F3B] font-mono text-xs font-bold">
                            {item.code}
                          </span>
                          <span className="font-semibold text-[#14211B]">
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-[#14211B]">
                        {item.preferenceScore.toFixed(4)}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2.5 rounded-full bg-[#EDF0ED] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${getPriorityBarColor(
                                item.priorityOrder
                              )}`}
                              style={{ width: `${Math.max(6, pct)}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#5F7168]">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getPriorityBadgeStyle(
                            item.priorityOrder
                          )}`}
                        >
                          {item.statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* PANEL DETAIL PERHITUNGAN KEPUTUSAN (4 Langkah TOPSIS) */}
        {showDetail && (
          <section className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-6">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#14211B]">
                Perhitungan Keputusan
              </h2>
              <p className="text-sm text-[#5F7168]">
                Ringkasan tahapan normalisasi dan agregasi nilai
              </p>
            </div>

            {/* Ringkasan Kriteria yang Digunakan agar user langsung tahu arti C1, C2, dst. */}
            <div className="rounded-xl bg-[#FAFBF9] border border-[#E3E8E4] p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#738078]">
                KRITERIA YANG DIGUNAKAN ({criteria.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {criteria.map((c) => (
                  <div
                    key={c.id}
                    className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#DCE2DC] px-3 py-1.5 text-xs"
                  >
                    <span className="font-mono font-bold text-[#174F3B]">
                      {c.code}
                    </span>
                    <span className="font-semibold text-[#14211B]">
                      {c.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        c.attribute === "benefit"
                          ? "bg-[#E5F0E8] text-[#174F3B]"
                          : "bg-amber-100 text-[#A3652B]"
                      }`}
                    >
                      {c.attribute === "benefit" ? "Benefit" : "Cost"}
                    </span>
                    <span className="font-mono text-[11px] text-[#5F7168]">
                      {c.weightPercent.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stepper 4 Langkah */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { num: 1 as DetailStep, label: "Matriks Keputusan" },
                { num: 2 as DetailStep, label: "Normalisasi" },
                { num: 3 as DetailStep, label: "Pembobotan & Ideal" },
                { num: 4 as DetailStep, label: "Nilai Akhir" },
              ].map((s) => {
                const active = step === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setStep(s.num)}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      active
                        ? "border-[#14392B] bg-[#E5F0E8]/60"
                        : "border-[#E3E8E4] bg-[#FAFBF9] hover:border-[#B4CDBF]"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[#14392B] text-white"
                          : "bg-white border border-[#CFDAD3] text-[#5F7168]"
                      }`}
                    >
                      {s.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#738078]">
                        LANGKAH {s.num}
                      </p>
                      <p className="text-xs font-bold text-[#14211B] truncate">
                        {s.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Konten per Langkah */}
            <div className="overflow-x-auto rounded-xl border border-[#E3E8E4]">
              {step === 1 && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFBF9] border-b border-[#E3E8E4] text-xs text-[#5F7168]">
                      <th className="py-3 px-4 font-bold">Alternatif</th>
                      {criteria.map((c) => (
                        <th key={c.id} className="py-3 px-4">
                          <div className="font-mono font-bold text-[#174F3B]">
                            {c.code}{" "}
                            <span className="font-sans font-normal text-[#738078]">
                              ({c.attribute})
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-[#14211B] truncate max-w-[140px]">
                            {c.name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {alternatives.map((alt) => (
                      <tr key={alt.id}>
                        <td className="py-3 px-4 font-semibold">
                          {alt.code} · {alt.name}
                        </td>
                        {criteria.map((c) => (
                          <td key={c.id} className="py-3 px-4 font-mono">
                            {decisionMatrix[alt.id]?.[c.id] ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAFBF9] border-t border-[#E3E8E4] text-xs font-mono text-[#5F7168]">
                      <td className="py-3 px-4 font-sans font-bold text-[#14211B]">
                        Pembagi √(Σx²)
                      </td>
                      {criteria.map((c) => (
                        <td
                          key={c.id}
                          className="py-3 px-4 font-bold text-[#174F3B]"
                        >
                          {(divisors[c.id] ?? 0).toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              )}

              {step === 2 && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFBF9] border-b border-[#E3E8E4] text-xs text-[#5F7168]">
                      <th className="py-3 px-4 font-bold">
                        Alternatif — Matriks Ternormalisasi (R)
                      </th>
                      {criteria.map((c) => (
                        <th key={c.id} className="py-3 px-4">
                          <div className="font-mono font-bold text-[#174F3B]">
                            {c.code}
                          </div>
                          <div className="text-[11px] font-medium text-[#14211B] truncate max-w-[140px]">
                            {c.name}
                          </div>
                          <div className="text-[11px] font-normal text-[#738078]">
                            Bobot {c.weightPercent.toFixed(1)}%
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {alternatives.map((alt) => (
                      <tr key={alt.id}>
                        <td className="py-3 px-4 font-semibold">
                          {alt.code} · {alt.name}
                        </td>
                        {criteria.map((c) => (
                          <td key={c.id} className="py-3 px-4 font-mono">
                            {(normalizedMatrix[alt.id]?.[c.id] ?? 0).toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {step === 3 && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFBF9] border-b border-[#E3E8E4] text-xs text-[#5F7168]">
                      <th className="py-3 px-4 font-bold">
                        Matriks Terbobot (Y = W × R)
                      </th>
                      {criteria.map((c) => (
                        <th key={c.id} className="py-3 px-4">
                          <div className="font-mono font-bold text-[#174F3B]">
                            {c.code}{" "}
                            <span className="font-normal text-[#738078]">
                              ({c.weight.toFixed(3)})
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-[#14211B] truncate max-w-[140px]">
                            {c.name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {alternatives.map((alt) => (
                      <tr key={alt.id}>
                        <td className="py-3 px-4 font-semibold">
                          {alt.code} · {alt.name}
                        </td>
                        {criteria.map((c) => (
                          <td key={c.id} className="py-3 px-4 font-mono">
                            {(weightedMatrix[alt.id]?.[c.id] ?? 0).toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#E5F0E8]/60 border-t border-[#E3E8E4] text-xs font-mono">
                      <td className="py-3 px-4 font-sans font-bold text-[#174F3B]">
                        Solusi Ideal Positif (A⁺)
                      </td>
                      {idealSolutions.map((ideal) => (
                        <td
                          key={ideal.criterionId}
                          className="py-3 px-4 font-bold text-[#174F3B]"
                        >
                          {ideal.positive.toFixed(4)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-amber-50/70 border-t border-[#E3E8E4] text-xs font-mono">
                      <td className="py-3 px-4 font-sans font-bold text-[#A3652B]">
                        Solusi Ideal Negatif (A⁻)
                      </td>
                      {idealSolutions.map((ideal) => (
                        <td
                          key={ideal.criterionId}
                          className="py-3 px-4 font-bold text-[#A3652B]"
                        >
                          {ideal.negative.toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              )}

              {/* LANGKAH 4: Menggunakan Ci = D− / (D+ + D−) dan angka Peringkat normal */}
              {step === 4 && (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFBF9] border-b border-[#E3E8E4] text-xs text-[#5F7168]">
                      <th className="py-3 px-4 font-bold">Alternatif</th>
                      <th className="py-3 px-4 font-mono">
                        Jarak Ideal Positif (D⁺)
                      </th>
                      <th className="py-3 px-4 font-mono">
                        Jarak Ideal Negatif (D⁻)
                      </th>
                      <th className="py-3 px-4 font-mono">
                        Ci = D⁻ / (D⁺ + D⁻)
                      </th>
                      <th className="py-3 px-4 text-right font-bold">
                        Peringkat
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {rankings.map((r) => (
                      <tr key={r.alternativeId}>
                        <td className="py-3 px-4 font-semibold text-[#14211B]">
                          {r.code} · {r.name}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#14211B]">
                          {r.distancePositive.toFixed(4)}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#14211B]">
                          {r.distanceNegative.toFixed(4)}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#14211B]">
                          {r.preferenceScore.toFixed(4)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#14211B]">
                          {r.rank}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
          </>
        )}
      </div>
    </AppShell>
  );
}
