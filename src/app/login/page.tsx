"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/Icons";
import { useDss } from "@/context/DssContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUserFromDb, refreshHistoryFromDb } = useDss();
  const [email, setEmail] = useState("dr.aditya@email.com");
  const [password, setPassword] = useState("password123");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 500) {
          // Database belum tersambung: izinkan masuk dalam mode demo lokal
          router.push("/dashboard");
          return;
        }
        setErrorMsg(json.error ?? "Gagal masuk. Periksa email dan password.");
        return;
      }
      await Promise.all([refreshUserFromDb(), refreshHistoryFromDb()]);
      router.push("/dashboard");
    } catch {
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F6F6F2]">
      {/* Panel Kiri — Forest Green (#14392B) */}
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

        <div className="space-y-4 my-12 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F2C230]">
            DECISION SUPPORT SYSTEM
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
            Prioritas penanganan polusi udara, berbasis data.
          </h1>
          <p className="text-sm text-[#C9DCCF] leading-relaxed">
            Bobot kriteria dihitung dengan <strong className="text-white">Rank Sum</strong>,
            lalu setiap wilayah diperingkat dengan{" "}
            <strong className="text-white">TOPSIS</strong>.
          </p>
        </div>

        <p className="text-xs text-[#B4CDBF]/70">
          © 2026 AQ-Rank DSS · Sistem Pendukung Keputusan Kualitas Udara
        </p>
      </div>

      {/* Panel Kanan — Form Masuk */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl bg-white border border-[#E3E8E4] p-7 sm:p-9 space-y-6 shadow-xs"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#174F3B]">
              MASUK
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#14211B]">
              Selamat datang kembali
            </h2>
            <p className="text-sm text-[#5F7168]">
              Masuk untuk melanjutkan analisis prioritas penanganan polusi udara.
            </p>
          </div>

          <div className="space-y-4">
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full rounded-xl border border-[#CFD8D2] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5F7168]">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-[#CFD8D2] accent-[#14392B]"
              />
              <span>Remember me</span>
            </label>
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
            {loading ? "Memproses..." : "Masuk"}
          </button>

          <p className="text-center text-xs text-[#5F7168]">
            Belum punya akun?{" "}
            <Link
              href="/signup"
              className="font-bold text-[#14392B] hover:underline"
            >
              Daftar
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
