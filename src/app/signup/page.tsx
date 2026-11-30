"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/Icons";
import { useDss } from "@/context/DssContext";

const STEPS = [
  { num: 1, title: "Input Data", desc: "Tentukan kriteria, atribut, dan alternatif wilayah" },
  { num: 2, title: "Pembobotan Kriteria", desc: "Urutkan prioritas untuk bobot Rank Sum otomatis" },
  { num: 3, title: "Proses Perhitungan", desc: "Normalisasi matriks dan jarak ideal TOPSIS" },
  { num: 4, title: "Hasil Prioritas", desc: "Rekomendasi peringkat mitigasi berbasis data" },
];

export default function SignUpPage() {
  const router = useRouter();
  const { updateUser, refreshUserFromDb, refreshHistoryFromDb } = useDss();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 500) {
          // Database belum tersambung: fallback ke mode demo lokal
          if (name.trim() && email.trim()) {
            updateUser({ name: name.trim(), email: email.trim() });
          }
          router.push("/dashboard");
          return;
        }
        setErrorMsg(json.error ?? "Gagal mendaftarkan akun.");
        return;
      }
      await Promise.all([refreshUserFromDb(), refreshHistoryFromDb()]);
      router.push("/dashboard");
    } catch {
      if (name.trim() && email.trim()) {
        updateUser({ name: name.trim(), email: email.trim() });
      }
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F6F6F2]">
      {/* Panel Kiri — Forest Green */}
      <div className="bg-[#14392B] text-white p-8 sm:p-14 flex flex-col justify-between">
        <Link href="/" className="flex items-center gap-3 w-fit">
          <BrandLogo className="w-10 h-10" />
          <div>
            <p className="font-display font-bold text-lg leading-tight">
              AQ-Rank
            </p>
            <p className="text-xs text-[#B4CDBF]">Air Quality Ranking</p>
          </div>
        </Link>

        <div className="space-y-6 my-10 max-w-md">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F2C230]">
              BAGAIMANA AQ-RANK BEKERJA
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Dari data wilayah ke prioritas penanganan, dalam empat langkah.
            </h1>
          </div>

          <ol className="space-y-3">
            {STEPS.map((s) => (
              <li
                key={s.num}
                className="flex items-start gap-3 rounded-xl bg-[#184B38]/70 border border-white/10 p-3.5"
              >
                <span className="w-6 h-6 rounded-full bg-[#F2C230] text-[#14211B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {s.num}
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{s.title}</p>
                  <p className="text-xs text-[#C9DCCF]">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="text-xs text-[#B4CDBF]/70">© 2026 AQ-Rank DSS</p>
      </div>

      {/* Panel Kanan — Form Daftar */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl bg-white border border-[#E3E8E4] p-7 sm:p-9 space-y-5 shadow-xs"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#174F3B]">
              DAFTAR
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#14211B]">
              Buat akun baru
            </h2>
            <p className="text-sm text-[#5F7168]">
              Isi data berikut untuk mulai menganalisis kualitas udara.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#14211B] mb-1.5">
                Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap"
                className="w-full rounded-xl border border-[#CFD8D2] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14211B] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-[#CFD8D2] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14211B] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Buat password"
                className="w-full rounded-xl border border-[#CFD8D2] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B42318]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#14392B] text-white py-3 text-sm font-bold hover:bg-[#184B38] transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>

          <p className="text-center text-xs text-[#5F7168]">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-bold text-[#14392B] hover:underline"
            >
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
