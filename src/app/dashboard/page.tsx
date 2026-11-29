"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { DbStatusBadge } from "@/components/DbStatusBadge";
import { ChevronRightIcon } from "@/components/Icons";
import { useDss } from "@/context/DssContext";

function getPriorityBadgeStyle(priorityOrder: number): string {
  if (priorityOrder === 1) {
    // Prioritas Utama -> Merah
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
  // Prioritas Keempat dst. -> Abu-abu
  return "bg-[#EDF0ED] text-[#5F7168] border border-[#DCE2DC]";
}

export default function DashboardPage() {
  const { user, criteria, alternatives, dssResult, analysisTitle } = useDss();
  const rankings = dssResult.topsis.rankings;
  const topPriority = rankings[0]; // CI terendah = Prioritas Utama

  return (
    <AppShell pageTitle="Dashboard">
      <div className="space-y-6">
        {/* Judul Halaman */}
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
            Dashboard
          </h1>
          <p className="text-sm text-[#5F7168]">
            Ringkasan analisis prioritas penanganan polusi udara terkini.
          </p>
        </div>

        {/* Hero Banner — Tombol Mulai Analisis berwarna PUTIH */}
        <section className="rounded-2xl bg-[#14392B] text-white p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute right-20 -bottom-16 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#C9DCCF]">
                DECISION SUPPORT SYSTEM
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Selamat datang kembali, {user.name}
              </h2>
              <p className="text-sm text-[#C9DCCF] leading-relaxed">
                Prioritas Penanganan Polusi Udara dengan pembobotan kriteria{" "}
                <strong className="text-white">Rank Sum</strong> dan perankingan{" "}
                <strong className="text-white">TOPSIS</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/input-data"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-[#14392B] px-5 py-3 text-sm font-bold hover:bg-[#F6F6F2] transition shadow-xs"
              >
                <span>Mulai Analisis</span>
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
              {rankings.length > 0 && (
                <Link
                  href="/hasil"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 text-white border border-white/20 px-4 py-3 text-sm font-semibold hover:bg-white/15 transition"
                >
                  <span>Lihat Hasil</span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Ringkasan KPI */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white border border-[#E3E8E4] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#738078]">
              Kriteria Aktif
            </p>
            <p className="font-display text-3xl font-extrabold text-[#14211B] mt-1">
              {criteria.length}
            </p>
            <p className="text-xs text-[#5F7168] mt-1">
              Total bobot Rank Sum ={" "}
              <span className="font-semibold text-[#174F3B]">100%</span>
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#E3E8E4] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#738078]">
              Alternatif Wilayah
            </p>
            <p className="font-display text-3xl font-extrabold text-[#14211B] mt-1">
              {alternatives.length}
            </p>
            <p className="text-xs text-[#5F7168] mt-1">
              {alternatives.map((a) => a.code).join(", ")}
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#E3E8E4] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#738078]">
              Prioritas Utama (Rank #{topPriority ? topPriority.rank : "-"})
            </p>
            <p className="font-display text-2xl font-extrabold text-[#B42318] mt-1 truncate">
              {topPriority ? `${topPriority.code} · ${topPriority.name}` : "-"}
            </p>
            <p className="text-xs text-[#5F7168] mt-1">
              Nilai CI Terendah:{" "}
              <span className="font-mono font-bold text-[#14211B]">
                {topPriority ? topPriority.preferenceScore.toFixed(3) : "0.000"}
              </span>
            </p>
          </div>
        </section>

        {/* HASIL TERBARU — Prioritas Mitigasi */}
        <section className="rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E3E8E4] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                HASIL TERBARU
              </p>
              <h2 className="font-display text-lg font-bold text-[#14211B]">
                Prioritas Mitigasi — {analysisTitle}
              </h2>
            </div>
            {rankings.length > 0 && (
              <Link
                href="/hasil"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174F3B] hover:underline"
              >
                <span>Lihat Detail</span>
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            )}
          </div>

          {rankings.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="font-display text-sm font-bold text-[#14211B]">
                Belum ada analisis aktif
              </p>
              <p className="text-xs text-[#5F7168] max-w-md mx-auto">
                Klik Mulai Analisis untuk memasukkan kriteria, alternatif, dan
                nilai penilaian, atau buka analisis sebelumnya dari menu Riwayat.
              </p>
              <div className="pt-1">
                <Link
                  href="/input-data"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14392B] text-white px-4 py-2 text-xs font-bold hover:bg-[#174F3B]"
                >
                  Mulai Analisis →
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E8E4] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#738078]">
                    <th className="py-3.5 px-6 w-16">NO.</th>
                    <th className="py-3.5 px-4">ALTERNATIF</th>
                    <th className="py-3.5 px-4">NILAI AKHIR (CI)</th>
                    <th className="py-3.5 px-4">RANK</th>
                    <th className="py-3.5 px-6 text-right">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF0ED] text-sm">
                  {rankings.map((item) => (
                    <tr
                      key={item.alternativeId}
                      className="hover:bg-[#FAFBF9] transition-colors"
                    >
                      <td className="py-4 px-6 font-display font-bold text-[#14211B]">
                        {item.priorityOrder}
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
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#14211B] w-14">
                            {item.preferenceScore.toFixed(3)}
                          </span>
                          <div className="hidden sm:block w-28 h-2 rounded-full bg-[#EDF0ED] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.priorityOrder === 1
                                  ? "bg-[#B42318]"
                                  : item.priorityOrder === 2
                                  ? "bg-[#EA580C]"
                                  : item.priorityOrder === 3
                                  ? "bg-[#CA8A04]"
                                  : "bg-[#9AA59F]"
                              }`}
                              style={{
                                width: `${Math.max(
                                  8,
                                  Math.round(item.preferenceScore * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs font-semibold text-[#5F7168]">
                        Rank {item.rank}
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Status Koneksi Database MySQL `airqual` */}
        <DbStatusBadge />
      </div>
    </AppShell>
  );
}
