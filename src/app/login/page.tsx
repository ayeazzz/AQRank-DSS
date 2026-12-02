"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/Icons";
import { useDss } from "@/context/DssContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUserFromDb, refreshHistoryFromDb } = useDss();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
        body: JSON.stringify({ email: email.trim(), password, rememberMe }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal masuk. Periksa email dan password.");
        return;
      }
      await Promise.all([refreshUserFromDb(), refreshHistoryFromDb()]);
      router.push("/dashboard");
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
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
            Bobot kriteria dihitung dengan{" "}
            <strong className="text-white">Rank Sum</strong>, lalu setiap
            wilayah diperingkat dengan{" "}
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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gmail.com"
                className="w-full rounded-xl border border-[#CFD8D2] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14211B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-[#CFD8D2] pl-4 pr-11 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14392B]/25 focus:border-[#14392B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  title={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5F7168] hover:text-[#14392B] transition cursor-pointer"
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-4 h-4"
                    >
                      <path
                        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <line
                        x1="1"
                        y1="1"
                        x2="23"
                        y2="23"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-4 h-4"
                    >
                      <path
                        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5F7168] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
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
