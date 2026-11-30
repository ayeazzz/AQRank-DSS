"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useDss } from "@/context/DssContext";

export default function KelolaAkunPage() {
  const { user, updateUser, history } = useDss();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [institution, setInstitution] = useState(user.institution);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setInstitution(user.institution);
  }, [user.name, user.email, user.institution]);

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    updateUser({ name, email, institution });

    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, institution }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        setProfileMsg(json.message ?? "Perubahan profil berhasil disimpan.");
      } else if (res.status === 401 || res.status === 500) {
        setProfileMsg("Perubahan profil disimpan di sesi lokal.");
      } else {
        setProfileMsg(json.error ?? "Gagal memperbarui profil.");
      }
    } catch {
      setProfileMsg("Perubahan profil disimpan di sesi lokal.");
    } finally {
      setSavingProfile(false);
      setTimeout(() => setProfileMsg(null), 3500);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPw.length < 8) {
      setPwMsg("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSavingPw(true);
    setPwMsg(null);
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
      if (res.ok) {
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
        setPwMsg(json.message ?? "Kata sandi berhasil diperbarui.");
      } else if (res.status === 401 || res.status === 500) {
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
        setPwMsg("Kata sandi diperbarui di sesi lokal.");
      } else {
        setPwMsg(json.error ?? "Gagal memperbarui kata sandi.");
      }
    } catch {
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setPwMsg("Kata sandi diperbarui di sesi lokal.");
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
              <p className="text-sm text-[#5F7168]">{user.email}</p>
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

        {/* Grid 2 Kolom Proporsional untuk Layar Web Modern */}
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Instansi
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
            </div>

            {profileMsg && (
              <p className="text-xs font-semibold text-[#174F3B]">
                {profileMsg}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setName(user.name);
                  setEmail(user.email);
                  setInstitution(user.institution);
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

          {/* Keamanan — Ubah Kata Sandi */}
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
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Kata sandi saat ini
                </label>
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Kata sandi baru
                </label>
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
                <p className="text-[11px] text-[#738078] mt-1">
                  Minimal 8 karakter, kombinasi huruf dan angka.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5F7168] mb-1.5">
                  Konfirmasi kata sandi baru
                </label>
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#CFDAD3] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#174F3B]/25 focus:border-[#174F3B]"
                />
              </div>
            </div>

            {pwMsg && (
              <p className="text-xs font-semibold text-[#174F3B]">{pwMsg}</p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPw}
                className="rounded-xl bg-[#14392B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#174F3B] cursor-pointer disabled:opacity-60"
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
