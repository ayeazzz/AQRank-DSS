"use client";

import { useState } from "react";

type HealthResponse =
  | { status: "ok"; database: string; tables: string[] }
  | { status: "error"; message: string };

/**
 * FRONTEND COMPONENT (Client Component)
 * Contoh komponen interaktif yang memanggil Backend API `/api/health`.
 */
export function DbStatusBadge() {
  const [result, setResult] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(false);

  async function checkConnection() {
    setLoading(true);
    try {
      const res = await fetch("/api/health");
      const data: HealthResponse = await res.json();
      setResult(data);
    } catch {
      setResult({ status: "error", message: "Tidak dapat menjangkau /api/health" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Status Koneksi Database</h2>
          <p className="text-xs text-zinc-500">
            Menguji endpoint backend <code className="font-mono">/api/health</code>
          </p>
        </div>
        <button
          type="button"
          onClick={checkConnection}
          disabled={loading}
          className="rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-3 py-1.5 text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Mengecek..." : "Tes Koneksi DB"}
        </button>
      </div>

      {result && result.status === "ok" && (
        <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3 text-sm text-emerald-800 dark:text-emerald-300">
          <p className="font-medium">
            Terhubung ke database <code className="font-mono">{result.database}</code>
          </p>
          <p className="text-xs mt-1">
            Tabel ditemukan ({result.tables.length}): {result.tables.join(", ") || "belum ada tabel"}
          </p>
        </div>
      )}

      {result && result.status === "error" && (
        <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3 text-sm text-red-800 dark:text-red-300">
          <p className="font-medium">Gagal terhubung ke MySQL/MariaDB</p>
          <p className="text-xs mt-1 font-mono">{result.message}</p>
        </div>
      )}
    </div>
  );
}
