"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDss } from "@/context/DssContext";
import {
  BrandLogo,
  ChevronDownIcon,
  ChevronRightIcon,
  DashboardIcon,
  DatabaseInputIcon,
  HistoryIcon,
  LogoutIcon,
  MenuIcon,
  ScaleIcon,
  TrophyIcon,
  UserIcon,
} from "./Icons";

interface AppShellProps {
  pageTitle: string;
  children: React.ReactNode;
}

const MAIN_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: DashboardIcon },
  { href: "/input-data", label: "Input Data", icon: DatabaseInputIcon },
  { href: "/bobot", label: "Bobot Rank Sum", icon: ScaleIcon },
  { href: "/hasil", label: "Hasil Ranking", icon: TrophyIcon },
];

const REPORT_NAV = [{ href: "/riwayat", label: "Riwayat", icon: HistoryIcon }];

export function AppShell({ pageTitle, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, sidebarCollapsed, toggleSidebar, clearWorkspace, updateUser } =
    useDss();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    setDropdownOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Tetap arahkan ke /login
    }
    clearWorkspace();
    updateUser({
      name: "Pengguna",
      email: "",
      joinedAt: "-",
      lastLogin: "-",
    });
    router.replace("/login");
  }

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F7F8F5] text-[#14211B]">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigasi */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-[#103D2E] text-white flex flex-col justify-between transition-all duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "lg:w-[72px] w-[252px]" : "w-[252px]"}`}
      >
        <div>
          {/* Brand Header — Klik logo atau tombol panah untuk minimize/expand sidebar */}
          <div className="h-[68px] px-4 flex items-center justify-between border-b border-white/10">
            <button
              type="button"
              onClick={toggleSidebar}
              title={
                sidebarCollapsed
                  ? "Perluas sidebar"
                  : "Kecilkan sidebar (minimize)"
              }
              className={`flex items-center gap-3 rounded-lg p-1 hover:bg-white/10 transition cursor-pointer ${
                sidebarCollapsed ? "lg:mx-auto" : ""
              }`}
            >
              <BrandLogo className="w-8 h-8 shrink-0" />
              {!sidebarCollapsed && (
                <div className="text-left leading-tight">
                  <div className="font-display font-bold text-[15px] tracking-tight text-white">
                    AQ-Rank
                  </div>
                  <div className="text-[11px] text-[#B4CDBF]">
                    Air Quality Ranking
                  </div>
                </div>
              )}
            </button>

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                title="Minimize sidebar"
                className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-[#B4CDBF] hover:bg-white/10 hover:text-white transition cursor-pointer"
                aria-label="Minimize sidebar"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-4 h-4"
                >
                  <path
                    d="M15 18l-6-6 6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="p-3.5 space-y-6">
            <div>
              {!sidebarCollapsed && (
                <p className="px-3 mb-2 text-[10px] font-bold tracking-[0.14em] uppercase text-[#83A296]">
                  MENU UTAMA
                </p>
              )}
              <ul className="space-y-1">
                {MAIN_NAV.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <li key={item.href} className="relative">
                      <Link
                        href={item.href}
                        title={sidebarCollapsed ? item.label : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-[13.5px] transition-colors ${
                          sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                        } ${
                          active
                            ? "bg-white border border-[#DCE2DC] text-[#174F3B] font-bold shadow-xs"
                            : "text-white/85 hover:bg-white/10 hover:text-white font-medium"
                        }`}
                      >
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            active ? "text-[#174F3B]" : "text-white/80"
                          }`}
                        />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </Link>
                      {active && !sidebarCollapsed && (
                        <span className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-[22px] rounded-l bg-[#8DB99C]" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              {!sidebarCollapsed && (
                <p className="px-3 mb-2 text-[10px] font-bold tracking-[0.14em] uppercase text-[#83A296]">
                  LAPORAN
                </p>
              )}
              <ul className="space-y-1">
                {REPORT_NAV.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <li key={item.href} className="relative">
                      <Link
                        href={item.href}
                        title={sidebarCollapsed ? item.label : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-[13.5px] transition-colors ${
                          sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                        } ${
                          active
                            ? "bg-white border border-[#DCE2DC] text-[#174F3B] font-bold shadow-xs"
                            : "text-white/85 hover:bg-white/10 hover:text-white font-medium"
                        }`}
                      >
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            active ? "text-[#174F3B]" : "text-white/80"
                          }`}
                        />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </Link>
                      {active && !sidebarCollapsed && (
                        <span className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-[22px] rounded-l bg-[#8DB99C]" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </div>

        {/* Footer Info */}
        <div className="p-3.5 border-t border-white/10">
          {!sidebarCollapsed ? (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#14392B] p-3 border border-white/10">
                <p className="text-xs font-semibold text-white">
                  Metode DSS Aktif
                </p>
                <p className="text-[11px] text-[#C9DCCF] mt-0.5 leading-relaxed">
                  Pembobotan <span className="text-white font-semibold">Rank Sum</span>{" "}
                  &amp; Perankingan{" "}
                  <span className="text-white font-semibold">TOPSIS</span>
                </p>
              </div>
              <p className="text-[11px] text-[#83A296] px-1">
                AQ-Rank DSS v2.4.0
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Perluas sidebar"
              className="hidden lg:flex w-full items-center justify-center py-2 rounded-lg text-[#B4CDBF] hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Perluas sidebar"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-[68px] bg-white border-b border-[#E3E8E4] px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#5F7168] hover:bg-[#F6F6F2]"
              aria-label="Buka menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              {/* Klik tulisan AQ-Rank -> langsung menuju Landing Page (/) */}
              <Link
                href="/"
                className="text-[#5F7168] hover:text-[#14392B] font-semibold transition-colors"
                title="Ke Landing Page AQ-Rank"
              >
                AQ-Rank
              </Link>
              <ChevronRightIcon className="w-3.5 h-3.5 text-[#9AA59F]" />
              <span className="font-semibold text-[#14211B]">{pageTitle}</span>
            </div>
          </div>

          {/* User Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2.5 rounded-full pl-1.5 pr-3 py-1 hover:bg-[#F6F6F2] transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-[#14392B] text-white text-xs font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="hidden sm:inline text-sm font-semibold text-[#14211B]">
                {user.name}
              </span>
              <ChevronDownIcon className="w-3.5 h-3.5 text-[#738078]" />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-[#E3E8E4] shadow-lg py-1.5 z-20">
                  <div className="px-3.5 py-2 border-b border-[#E3E8E4]">
                    <p className="text-xs font-semibold text-[#14211B]">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#738078] truncate">
                      {user.email}
                    </p>
                  </div>
                  <Link
                    href="/akun"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#14211B] hover:bg-[#F6F6F2]"
                  >
                    <UserIcon className="w-4 h-4 text-[#5F7168]" />
                    <span>Kelola Akun</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#B42318] hover:bg-red-50 cursor-pointer text-left"
                  >
                    <LogoutIcon className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Body — Fluid & Responsif */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 w-full max-w-[1360px] mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
