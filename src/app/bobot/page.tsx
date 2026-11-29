"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useDss } from "@/context/DssContext";

const DONUT_COLORS = [
  "#14513a",
  "#2f6b4f",
  "#4d8068",
  "#78a08a",
  "#a5c2b1",
  "#cfe0d5",
];

export default function BobotRankSumPage() {
  const { dssResult } = useDss();
  const { n, denominator, totalReverseRank, totalNumerator, items } =
    dssResult.rankSum;

  const conicStops = (() => {
    if (items.length === 0) return "#E3E8E4 0% 100%";
    let acc = 0;
    return items
      .map((item, idx) => {
        const start = acc;
        acc += item.weightPercent;
        const end = idx === items.length - 1 ? 100 : acc;
        const color = DONUT_COLORS[idx % DONUT_COLORS.length];
        return `${color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
      })
      .join(", ");
  })();

  return (
    <AppShell pageTitle="Bobot Rank Sum">
      <div className="space-y-6">
        {/* Judul Halaman */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
              Bobot Rank Sum
            </h1>
            <p className="text-sm text-[#5F7168]">
              Bobot prioritas berdasarkan urutan peringkat kriteria
            </p>
          </div>
          <Link
            href="/input-data"
            className="inline-flex items-center justify-center rounded-xl border border-[#CFDAD3] bg-white px-4 py-2 text-sm font-semibold text-[#14211B] hover:bg-[#FAFBF9]"
          >
            Ubah Urutan Kriteria
          </Link>
        </div>

        {/* Kartu Rumus Metode Rank Sum */}
        <section className="rounded-2xl bg-[#14392B] text-white p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B4CDBF]">
              METODE RANK SUM
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              Distribusi Bobot Prioritas
            </h2>
            <p className="text-sm text-[#C9DCCF]">
              Bobot dihitung dari urutan prioritas relatif terhadap total nilai
              rank.
            </p>
          </div>

          <div className="rounded-xl bg-[#184B38] border border-white/15 px-6 py-4 text-center shrink-0">
            <div className="font-mono text-lg sm:text-xl font-bold flex items-center justify-center gap-3 text-white">
              <span>
                W<sub>j</sub> =
              </span>
              <div className="inline-flex flex-col items-center">
                <span className="border-b border-white/50 pb-1 px-2 text-white">
                  2(n + 1 − r<sub>j</sub>)
                </span>
                <span className="pt-1 text-white">n(n + 1)</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section Langkah Perhitungan */}
        <section className="rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDF0ED]">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#7B9286]">
              LANGKAH PERHITUNGAN
            </p>
            <h2 className="font-display text-base font-bold text-[#17221D] mt-0.5">
              Cara bobot setiap kriteria dihitung
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#FAFBF9] border border-[#E3E8E4] p-5 space-y-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#E5F0E8] text-[#174F3B] text-xs font-bold">
                1
              </span>
              <h3 className="font-display font-bold text-sm text-[#14211B]">
                Tentukan peringkat (r<sub>j</sub>)
              </h3>
              <p className="text-xs text-[#5F7168] leading-relaxed">
                Urutkan seluruh kriteria berdasarkan tingkat kepentingannya,
                mulai dari yang paling penting (peringkat 1) hingga yang paling
                kurang penting.
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFBF9] border border-[#E3E8E4] p-5 space-y-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#E5F0E8] text-[#174F3B] text-xs font-bold">
                2
              </span>
              <h3 className="font-display font-bold text-sm text-[#14211B]">
                Hitung Bobot dengan Rumus Rank Sum
              </h3>
              <p className="text-xs text-[#5F7168] leading-relaxed">
                Masukkan peringkat (r<sub>j</sub>) dan jumlah kriteria (n) ke
                dalam rumus. (Kriteria dengan peringkat 1 akan mendapatkan nilai
                bobot tertinggi).
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFBF9] border border-[#E3E8E4] p-5 space-y-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#E5F0E8] text-[#174F3B] text-xs font-bold">
                3
              </span>
              <h3 className="font-display font-bold text-sm text-[#14211B]">
                Hasil Akhir Bobot (W<sub>j</sub>)
              </h3>
              <p className="text-xs text-[#5F7168] leading-relaxed">
                Nilai W yang didapat merupakan bobot desimal untuk setiap
                kriteria. Jika seluruh bobot dijumlahkan, hasilnya akan tepat 1
                (100%)
              </p>
            </div>
          </div>
        </section>

        {/* Grid: Tabel Perhitungan & Visualisasi Bobot */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Tabel Perhitungan Langkah demi Langkah (8 cols) */}
          <section className="xl:col-span-8 rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
            <div className="px-6 py-5 border-b border-[#E3E8E4] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7B9286]">
                  TABEL PERHITUNGAN
                </p>
                <h2 className="font-display text-lg font-bold text-[#17221D]">
                  Bobot per kriteria, langkah demi langkah
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono bg-[#FAFBF9] border border-[#E3E8E4] px-3 py-1.5 rounded-lg text-[#5F7168]">
                  Jumlah Kriteria (n):{" "}
                  <strong className="text-[#14211B]">{n}</strong>
                </span>
                <span className="text-xs font-mono bg-[#FAFBF9] border border-[#E3E8E4] px-3 py-1.5 rounded-lg text-[#5F7168]">
                  Besar Penyebut n(n+1):{" "}
                  <strong className="text-[#14211B]">{denominator}</strong>
                </span>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <p className="font-display text-sm font-bold text-[#14211B]">
                  Belum ada / input kriteria
                </p>
                <p className="text-xs text-[#5F7168] max-w-sm mx-auto">
                  Silakan tambahkan kriteria di halaman Input Data terlebih
                  dahulu agar tabel perhitungan bobot Rank Sum dapat ditampilkan.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E3E8E4] bg-[#FAFBF9] text-[11px] font-semibold tracking-wider text-[#738078]">
                      <th className="py-3.5 px-4 uppercase">Kode</th>
                      <th className="py-3.5 px-3 uppercase">Kriteria</th>
                      <th className="py-3.5 px-3 text-center normal-case">Rank (rⱼ)</th>
                      <th className="py-3.5 px-3 normal-case">n + 1 − rⱼ</th>
                      <th className="py-3.5 px-3 normal-case">2 × (n + 1 − rⱼ)</th>
                      <th className="py-3.5 px-3 normal-case">Wⱼ</th>
                      <th className="py-3.5 px-4 text-right uppercase">Bobot %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0ED]">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAFBF9]">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#174F3B]">
                          {item.code}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#14211B]">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#E5F0E8] text-[#174F3B] font-bold text-xs">
                            {item.rankOrder}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-[#5F7168]">
                          {n + 1} − {item.rankOrder} ={" "}
                          <strong className="text-[#14211B]">
                            {item.reverseRank}
                          </strong>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-[#5F7168]">
                          2 × {item.reverseRank} ={" "}
                          <strong className="text-[#14211B]">
                            {item.numerator}
                          </strong>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-[#5F7168]">
                          {item.numerator} ÷ {denominator} ={" "}
                          <strong className="text-[#14211B]">
                            {item.weight.toFixed(3)}
                          </strong>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-[#174F3B]">
                          {item.weightPercent.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAFBF9] border-t-2 border-[#E3E8E4] font-bold text-[#14211B]">
                      <td colSpan={3} className="py-3.5 px-4">
                        Total
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs">
                        {totalReverseRank}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs">
                        {totalNumerator}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs">1.000</td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#174F3B]">
                        100%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          {/* Proporsi — Visualisasi Bobot (4 cols) */}
          <section className="xl:col-span-4 rounded-2xl bg-white border border-[#E3E8E4] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDF0ED]">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#7B9286]">
                PROPORSI
              </p>
              <h2 className="font-display text-base font-bold text-[#17221D] mt-0.5">
                Visualisasi Bobot
              </h2>
            </div>

            <div className="p-7 flex flex-col items-center justify-center gap-7">
              <div
                className="w-[170px] h-[170px] rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: `conic-gradient(${conicStops})`,
                }}
                role="img"
                aria-label="Diagram donat proporsi bobot Rank Sum"
              >
                <div className="w-[112px] h-[112px] rounded-full bg-white flex flex-col items-center justify-center gap-0.5 shadow-2xs">
                  <span className="font-display font-extrabold text-[22px] text-[#14231B] leading-none">
                    {items.length > 0 ? "100%" : "0%"}
                  </span>
                  <span className="text-[11px] text-[#5B6B62]">
                    Total Bobot
                  </span>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-center text-[#5F7168]">
                  Belum ada kriteria. Tambahkan kriteria di halaman Input Data
                  untuk melihat proporsi bobot.
                </p>
              ) : (
                <div className="w-full max-w-[220px] space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-[10px] h-[10px] rounded-[2px] shrink-0"
                          style={{
                            backgroundColor:
                              DONUT_COLORS[idx % DONUT_COLORS.length],
                          }}
                        />
                        <span className="font-medium text-[#14231B] truncate">
                          {item.code} · {item.weightPercent.toFixed(1)}%
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5B6B62] truncate max-w-[100px]">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
