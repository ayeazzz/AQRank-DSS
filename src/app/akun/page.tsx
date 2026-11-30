"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useDss } from "@/context/DssContext";

const HAS_LETTER_AND_NUMBER = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export default function KelolaAkunPage() {
  const { user, updateUser, refreshUserFromDb, history } = useDss();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [profileMsg, setProfileMsg] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [currentPwCheck, setCurrentPwCheck] = useState<
    "idle" | "checking" | "valid" | "invalid"
  >("idle");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const renderEyeIcon = (visible: boolean) =>
    visible ? (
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
        <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" />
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
    );

  useEffect(() => {
    void refreshUserFromDb();
  }, [refreshUserFromDb]);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
  }, [user.name, user.email]);

  // Validasi real-time "Kata sandi saat ini" (debounced 400ms ke server)
  useEffect(() => {
    if (!currentPw) {
      setCurrentPwCheck("idle");
      return;
    }

    let cancelled = false;
    setCurrentPwCheck("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/user/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: currentPw }),
        });
        const json = (await res.json()) as { valid?: boolean };
        if (cancelled) return;
        setCurrentPwCheck(res.ok && json.valid ? "valid" : "invalid");
      } catch {
        if (!cancelled) setCurrentPwCheck("idle");
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentPw]);

  // Validasi real-time "Kata sandi baru"
  const newPwError = (() => {
    if (!newPw) return null;
    if (!HAS_LETTER_AND_NUMBER.test(newPw)) {
      return "Minimal 8 karakter dan harus mengandung kombinasi huruf dan angka.";
    }
    if (currentPw && newPw === currentPw) {
      return "Kata sandi baru tidak boleh sama dengan kata sandi saat ini.";
    }
    return null;
  })();

  // Validasi real-time "Konfirmasi kata sandi baru"
  const confirmPwError = (() => {
    if (!confirmPw) return null;
    if (confirmPw !== newPw) {
      return "Konfirmasi kata sandi baru tidak cocok.";
    }
    return null;
  })();

  const initials =
    user.name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);

    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setProfileMsg({
          type: "error",
          text: json.error ?? "Gagal memperbarui profil.",
        });
        return;
      }
      updateUser({ name: name.trim(), email: email.trim() });
      setProfileMsg({
        type: "ok",
        text: json.message ?? "Profil berhasil diperbarui",
      });
    } catch {
      setProfileMsg({
        type: "error",
        text: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);

    if (!currentPw) {
      setPwMsg({ type: "error", text: "Kata sandi saat ini wajib diisi." });
      return;
    }
    if (currentPwCheck === "invalid") {
      setPwMsg({ type: "error", text: "Kata sandi saat ini tidak sesuai." });
      return;
    }
    if (!HAS_LETTER_AND_NUMBER.test(newPw)) {
      setPwMsg({
        type: "error",
        text: "Kata sandi baru minimal 8 karakter dan harus mengandung kombinasi huruf dan angka.",
      });
      return;
    }
    if (newPw === currentPw) {
      setPwMsg({
        type: "error",
        text: "Kata sandi baru tidak boleh sama dengan kata sandi saat ini.",
      });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({
        type: "error",
        text: "Konfirmasi kata sandi baru tidak cocok.",
      });
      return;
    }

    setSavingPw(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPw,
          newPassword: newPw,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setPwMsg({
          type: "error",
          text: json.error ?? "Gagal memperbarui kata sandi.",
        });
        return;
      }
      setCurrentPw("");
      setCurrentPwCheck("idle");
      setNewPw("");
      setConfirmPw("");
      setPwMsg({
        type: "ok",
        text: json.message ?? "Kata sandi berhasil diperbarui",
      });
    } catch {
      setPwMsg({
        type: "error",
        text: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <AppShell pageTitle="Kelola Akun">
      <div className="space-y-6 w-full">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#14211B]">
            Kelola Akun
          </h1>
          <p className="text-sm text-[#5F7168]">
            Perbarui informasi profil, kata sandi, dan keamanan akun Anda.
          </p>
        </div>

        {/* Profile Summary Card */}
        <section className="rounded-2xl bg-white border border-[#E3E8E4] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#14392B] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#14211B]">
                {user.name}
              </h2>
              <p className="text-sm text-[#5F7168]">{user.email || "-"}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 text-center sm:text-left border-t sm:border-t-0 pt-4 sm:pt-0 border-[#EDF0ED]">
            <div>
              <p className="text-[11px] text-[#738078]">Bergabung</p>
              <p className="text-xs font-bold text-[#14211B]">{user.joinedAt}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#738078]">Login terakhir</p>
              <p className="text-xs font-bold text-[#14211B]">
                {user.lastLogin}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#738078]">Analisis dibuat</p>
              <p className="text-xs font-bold text-[#174F3B]">
                {history.length}
              </p>
            </div>
          </div>
        </section>

        {/* Grid 2 Kolom Proporsional */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Informasi Pribadi */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                PROFIL
              </p>
              <h2 className="font-display text-lg font-bold text-[#14211B]">
                Informasi Pribadi
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Nama lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
            </div>

            {profileMsg && (
              <p
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  profileMsg.type === "ok"
                    ? "bg-[#E5F0E8] text-[#174F3B]"
                    : "bg-red-50 border border-red-200 text-[#B42318]"
                }`}
              >
                {profileMsg.text}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setName(user.name);
                  setEmail(user.email);
                  setProfileMsg(null);
                }}
                className="rounded-xl border border-[#CFDAD3] px-4 py-2 text-sm font-semibold text-[#5F7168] hover:bg-[#F6F6F2] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>

          {/* Keamanan — Ubah Kata Sandi dengan Validasi Real-Time */}
          <form
            onSubmit={handleSavePassword}
            className="rounded-2xl bg-white border border-[#E3E8E4] p-6 space-y-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#738078]">
                KEAMANAN
              </p>
              <h2 className="font-display text-lg font-bold text-[#14211B]">
                Ubah Kata Sandi
              </h2>
            </div>

            <div className="space-y-4">
              {/* Box 1: Kata sandi saat ini */}
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Kata sandi saat ini
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    required
                    value={currentPw}
                    onChange={(e) => {
                      setCurrentPw(e.target.value);
                      setPwMsg(null);
                    }}
                    placeholder="Masukkan kata sandi saat ini"
                    className={`w-full h-[42px] rounded-lg border pl-3.5 pr-10 text-sm focus:outline-none focus:ring-2 transition ${
                      currentPwCheck === "invalid"
                        ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                        : currentPwCheck === "valid"
                        ? "border-[#174F3B] focus:border-[#174F3B] focus:ring-[#174F3B]/20"
                        : "border-[#CFDAD3] focus:border-[#174F3B] focus:ring-[#174F3B]/25"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label={
                      showCurrentPw
                        ? "Sembunyikan kata sandi saat ini"
                        : "Tampilkan kata sandi saat ini"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5F7168] hover:text-[#14392B] cursor-pointer"
                  >
                    {renderEyeIcon(showCurrentPw)}
                  </button>
                </div>
                {currentPwCheck === "checking" && (
                  <p className="text-[11px] text-[#738078] mt-1">
                    Memeriksa kata sandi saat ini...
                  </p>
                )}
                {currentPwCheck === "invalid" && (
                  <p className="text-[11px] font-semibold text-[#B42318] mt-1">
                    Kata sandi saat ini tidak sesuai.
                  </p>
                )}
                {currentPwCheck === "valid" && (
                  <p className="text-[11px] font-semibold text-[#174F3B] mt-1">
                    ✓ Kata sandi saat ini sesuai.
                  </p>
                )}
              </div>

              {/* Box 2: Kata sandi baru */}
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Kata sandi baru
                </label>
                <div className="relative">
                  <input
                    type={showNewPw ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPw}
                    onChange={(e) => {
                      setNewPw(e.target.value);
                      setPwMsg(null);
                    }}
                    placeholder="Minimal 8 karakter, huruf & angka"
                    className={`w-full h-[42px] rounded-lg border pl-3.5 pr-10 text-sm focus:outline-none focus:ring-2 transition ${
                      newPwError
                        ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                        : newPw && !newPwError
                        ? "border-[#174F3B] focus:border-[#174F3B] focus:ring-[#174F3B]/20"
                        : "border-[#CFDAD3] focus:border-[#174F3B] focus:ring-[#174F3B]/25"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={
                      showNewPw
                        ? "Sembunyikan kata sandi baru"
                        : "Tampilkan kata sandi baru"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5F7168] hover:text-[#14392B] cursor-pointer"
                  >
                    {renderEyeIcon(showNewPw)}
                  </button>
                </div>
                {newPwError ? (
                  <p className="text-[11px] font-semibold text-[#B42318] mt-1">
                    {newPwError}
                  </p>
                ) : (
                  <p className="text-[11px] text-[#738078] mt-1">
                    Minimal 8 karakter, kombinasi huruf dan angka.
                  </p>
                )}
              </div>

              {/* Box 3: Konfirmasi kata sandi baru */}
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Konfirmasi kata sandi baru
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    required
                    minLength={8}
                    value={confirmPw}
                    onChange={(e) => {
                      setConfirmPw(e.target.value);
                      setPwMsg(null);
                    }}
                    placeholder="Ulangi kata sandi baru"
                    className={`w-full h-[42px] rounded-lg border pl-3.5 pr-10 text-sm focus:outline-none focus:ring-2 transition ${
                      confirmPwError
                        ? "border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/20"
                        : confirmPw && !confirmPwError
                        ? "border-[#174F3B] focus:border-[#174F3B] focus:ring-[#174F3B]/20"
                        : "border-[#CFDAD3] focus:border-[#174F3B] focus:ring-[#174F3B]/25"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={
                      showConfirmPw
                        ? "Sembunyikan konfirmasi kata sandi"
                        : "Tampilkan konfirmasi kata sandi"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5F7168] hover:text-[#14392B] cursor-pointer"
                  >
                    {renderEyeIcon(showConfirmPw)}
                  </button>
                </div>
                {confirmPwError && (
                  <p className="text-[11px] font-semibold text-[#B42318] mt-1">
                    {confirmPwError}
                  </p>
                )}
                {confirmPw && !confirmPwError && (
                  <p className="text-[11px] font-semibold text-[#174F3B] mt-1">
                    ✓ Konfirmasi kata sandi cocok.
                  </p>
                )}
              </div>
            </div>

            {pwMsg && (
              <p
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  pwMsg.type === "ok"
                    ? "bg-[#E5F0E8] text-[#174F3B]"
                    : "bg-red-50 border border-red-200 text-[#B42318]"
                }`}
              >
                {pwMsg.text}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={
                  savingPw ||
                  currentPwCheck === "invalid" ||
                  Boolean(newPwError) ||
                  Boolean(confirmPwError)
                }
                className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingPw ? "Memperbarui..." : "Perbarui Kata Sandi"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
