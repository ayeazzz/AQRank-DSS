"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  runFullDss,
  type AlternativeInput,
  type CriterionAttribute,
  type CriterionInput,
  type DecisionMatrix,
  type FullDssResult,
} from "@/lib/dss";

/**
 * Status riwayat sesuai catatan database:
 * - "selesai" : perhitungan TOPSIS sudah selesai dan hasil akhir tersimpan
 * - "arsip"   : data sudah disimpan namun belum selesai sampai perhitungan akhir
 */
export type HistoryStatus = "selesai" | "arsip";

export interface HistoryItem {
  id: string;
  dbCalculationId?: number;
  title: string;
  date: string;
  status: HistoryStatus;
  alternativesCount: number;
  criteriaCount: number;
  topAlternative: string | null;
  topScore: number | null;
  criteria: CriterionInput[];
  alternatives: AlternativeInput[];
  matrix: DecisionMatrix;
}

export interface UserProfile {
  name: string;
  email: string;
  joinedAt: string;
  lastLogin: string;
}

interface DssContextValue {
  analysisTitle: string;
  setAnalysisTitle: (title: string) => void;
  activeHistoryId: string | null;
  activeDbCalculationId: number | null;
  setActiveArchive: (dbCalculationId: number) => void;
  criteria: CriterionInput[];
  alternatives: AlternativeInput[];
  matrix: DecisionMatrix;
  dssResult: FullDssResult;
  history: HistoryItem[];
  user: UserProfile;
  updateUser: (patch: Partial<UserProfile>) => void;

  // Sidebar collapse state (shared agar modal bisa center tepat di area konten tanpa sidebar)
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSidebar: () => void;

  // CRUD Kriteria
  addCriterion: (input: Omit<CriterionInput, "id" | "rankOrder">) => void;
  updateCriterion: (
    id: string,
    patch: Partial<Omit<CriterionInput, "id">>
  ) => void;
  deleteCriterion: (id: string) => void;
  moveCriterion: (id: string, direction: "up" | "down") => void;
  reorderCriteria: (fromIndex: number, toIndex: number) => void;

  // CRUD Alternatif
  addAlternative: (input: Omit<AlternativeInput, "id">) => void;
  updateAlternative: (
    id: string,
    patch: Partial<Omit<AlternativeInput, "id">>
  ) => void;
  deleteAlternative: (id: string) => void;

  // Matriks Penilaian
  setMatrixValue: (altId: string, critId: string, value: number) => void;

  // Riwayat & Simpan
  saveToHistory: (status?: HistoryStatus) => HistoryItem;
  loadFromHistory: (id: string) => Promise<void>;
  deleteHistory: (id: string) => Promise<void>;
  refreshHistoryFromDb: () => Promise<void>;
  refreshUserFromDb: () => Promise<void>;
  resetDemoData: () => void;
  clearWorkspace: () => void;
}

const INITIAL_CRITERIA: CriterionInput[] = [
  {
    id: "c1",
    code: "C1",
    name: "PM2.5",
    unit: "µg/m³",
    attribute: "benefit",
    rankOrder: 1,
  },
  {
    id: "c2",
    code: "C2",
    name: "PM10",
    unit: "µg/m³",
    attribute: "benefit",
    rankOrder: 2,
  },
  {
    id: "c3",
    code: "C3",
    name: "Intensitas Lalu Lintas",
    unit: "kend/jam",
    attribute: "benefit",
    rankOrder: 3,
  },
  {
    id: "c4",
    code: "C4",
    name: "Kepadatan Penduduk",
    unit: "jiwa/km²",
    attribute: "benefit",
    rankOrder: 4,
  },
  {
    id: "c5",
    code: "C5",
    name: "Fasilitas Sensitif",
    unit: "unit",
    attribute: "cost",
    rankOrder: 5,
  },
];

const INITIAL_ALTERNATIVES: AlternativeInput[] = [
  { id: "a1", code: "A1", name: "Cibeusi" },
  { id: "a2", code: "A2", name: "Cikeruh" },
  { id: "a3", code: "A3", name: "Cipacing" },
  { id: "a4", code: "A4", name: "Hegarmanah" },
  { id: "a5", code: "A5", name: "Sayang" },
];

const INITIAL_MATRIX: DecisionMatrix = {
  a1: { c1: 68, c2: 95, c3: 74, c4: 80, c5: 12 },
  a2: { c1: 89, c2: 128, c3: 91, c4: 88, c5: 6 },
  a3: { c1: 82, c2: 112, c3: 85, c4: 84, c5: 9 },
  a4: { c1: 54, c2: 78, c3: 62, c4: 69, c5: 15 },
  a5: { c1: 61, c2: 86, c3: 68, c4: 72, c5: 11 },
};

const DssContext = createContext<DssContextValue | null>(null);

export function DssProvider({ children }: { children: React.ReactNode }) {
  const [analysisTitle, setAnalysisTitle] = useState("");
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [activeDbCalculationId, setActiveDbCalculationId] = useState<
    number | null
  >(null);
  const [criteria, setCriteria] = useState<CriterionInput[]>([]);
  const [alternatives, setAlternatives] = useState<AlternativeInput[]>([]);
  const [matrix, setMatrix] = useState<DecisionMatrix>({});
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [user, setUser] = useState<UserProfile>({
    name: "Pengguna",
    email: "",
    joinedAt: "-",
    lastLogin: "-",
  });

  // Perhitungan Rank Sum + TOPSIS selalu dihitung ulang secara dinamis oleh sistem
  const dssResult = useMemo(
    () => runFullDss(criteria, alternatives, matrix),
    [criteria, alternatives, matrix]
  );

  const refreshUserFromDb = useCallback(async () => {
    try {
      const res = await fetch("/api/user", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        user?: {
          name: string;
          email: string;
          createdAt?: string;
          lastLogin?: string;
        };
      };
      if (json.user) {
        const formatDateTime = (iso?: string, relativeToday = false) => {
          if (!iso) return "-";
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return "-";
          const timeStr = d.toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          });
          if (relativeToday) {
            const now = new Date();
            const isSameDay =
              d.getFullYear() === now.getFullYear() &&
              d.getMonth() === now.getMonth() &&
              d.getDate() === now.getDate();
            if (isSameDay) {
              return `Hari ini, ${timeStr}`;
            }
          }
          const dateStr = d.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          return `${dateStr}, ${timeStr}`;
        };

        const joinedAt = formatDateTime(json.user.createdAt, false);
        const lastLogin = formatDateTime(
          json.user.lastLogin ?? json.user.createdAt,
          true
        );

        setUser((prev) => ({
          ...prev,
          name: json.user!.name,
          email: json.user!.email,
          joinedAt,
          lastLogin,
        }));
      }
    } catch {
      // Tetap gunakan profil saat ini jika endpoint belum aktif
    }
  }, []);

  const refreshHistoryFromDb = useCallback(async () => {
    try {
      const res = await fetch("/api/calculations");
      if (!res.ok) {
        if (res.status === 401) setHistory([]);
        return;
      }
      const json = (await res.json()) as {
        data?: Array<{
          calculation_id: number;
          title: string;
          status: HistoryStatus;
          created_at: string;
          alternatives_count: number;
          criteria_count: number;
          top_alternative_name: string | null;
          top_score: number | null;
        }>;
      };
      if (!Array.isArray(json.data)) return;

      const mapped: HistoryItem[] = json.data.map((row) => ({
        id: `db-${row.calculation_id}`,
        dbCalculationId: row.calculation_id,
        title: row.title,
        date: new Date(row.created_at).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        status: row.status === "arsip" ? "arsip" : "selesai",
        alternativesCount: Number(row.alternatives_count ?? 0),
        criteriaCount: Number(row.criteria_count ?? 0),
        topAlternative: row.top_alternative_name,
        topScore: row.top_score !== null ? Number(row.top_score) : null,
        criteria: [],
        alternatives: [],
        matrix: {},
      }));

      setHistory(mapped);
    } catch {
      // Fallback ke data demo lokal jika MySQL belum terhubung
    }
  }, []);

  useEffect(() => {
    void refreshUserFromDb();
    void refreshHistoryFromDb();
  }, [refreshUserFromDb, refreshHistoryFromDb]);

  const toggleSidebar = () => setSidebarCollapsed((v) => !v);

  // Otomatis perbarui rankOrder DAN kode C1, C2, C3... sesuai urutan baru saat digeser/dihapus
  const normalizeRanks = (list: CriterionInput[]): CriterionInput[] =>
    list.map((c, idx) => ({
      ...c,
      rankOrder: idx + 1,
      code: `C${idx + 1}`,
    }));

  const addCriterion = (input: Omit<CriterionInput, "id" | "rankOrder">) => {
    const id = `c_${Date.now()}`;
    setCriteria((prev) =>
      normalizeRanks([...prev, { ...input, id, rankOrder: prev.length + 1 }])
    );
    setMatrix((prev) => {
      const next = { ...prev };
      for (const alt of alternatives) {
        next[alt.id] = { ...(next[alt.id] ?? {}), [id]: 0 };
      }
      return next;
    });
  };

  const updateCriterion = (
    id: string,
    patch: Partial<Omit<CriterionInput, "id">>
  ) => {
    setCriteria((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const deleteCriterion = (id: string) => {
    setCriteria((prev) => normalizeRanks(prev.filter((c) => c.id !== id)));
    setMatrix((prev) => {
      const next: DecisionMatrix = {};
      for (const [altId, row] of Object.entries(prev)) {
        const rest = { ...row };
        delete rest[id];
        next[altId] = rest;
      }
      return next;
    });
  };

  const moveCriterion = (id: string, direction: "up" | "down") => {
    setCriteria((prev) => {
      const sorted = [...prev].sort((a, b) => a.rankOrder - b.rankOrder);
      const idx = sorted.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return normalizeRanks(copy);
    });
  };

  const reorderCriteria = (fromIndex: number, toIndex: number) => {
    setCriteria((prev) => {
      const sorted = [...prev].sort((a, b) => a.rankOrder - b.rankOrder);
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= sorted.length ||
        toIndex >= sorted.length
      ) {
        return prev;
      }
      const [moved] = sorted.splice(fromIndex, 1);
      sorted.splice(toIndex, 0, moved);
      return normalizeRanks(sorted);
    });
  };

  const addAlternative = (input: Omit<AlternativeInput, "id">) => {
    const id = `a_${Date.now()}`;
    setAlternatives((prev) => [...prev, { ...input, id }]);
    setMatrix((prev) => {
      const row: Record<string, number> = {};
      for (const c of criteria) row[c.id] = 0;
      return { ...prev, [id]: row };
    });
  };

  const updateAlternative = (
    id: string,
    patch: Partial<Omit<AlternativeInput, "id">>
  ) => {
    setAlternatives((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const deleteAlternative = (id: string) => {
    setAlternatives((prev) => prev.filter((a) => a.id !== id));
    setMatrix((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const setMatrixValue = (altId: string, critId: string, value: number) => {
    setMatrix((prev) => ({
      ...prev,
      [altId]: {
        ...(prev[altId] ?? {}),
        [critId]: Number.isFinite(value) ? value : 0,
      },
    }));
  };

  const saveToHistory = (status: HistoryStatus = "selesai"): HistoryItem => {
    const top = dssResult.topsis.rankings[0];
    const now = new Date();
    const formatted = now.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const item: HistoryItem = {
      id: `hist-${Date.now()}`,
      title: analysisTitle.trim() || "Analisis Prioritas Polusi Udara",
      date: formatted,
      status,
      alternativesCount: alternatives.length,
      criteriaCount: criteria.length,
      topAlternative:
        status === "selesai" && top ? `${top.code} · ${top.name}` : null,
      topScore: status === "selesai" && top ? top.preferenceScore : null,
      criteria: structuredClone(criteria),
      alternatives: structuredClone(alternatives),
      matrix: structuredClone(matrix),
    };

    setHistory((prev) => {
      if (activeHistoryId) {
        const exists = prev.some((h) => h.id === activeHistoryId);
        if (exists) {
          return prev.map((h) =>
            h.id === activeHistoryId ? { ...item, id: activeHistoryId } : h
          );
        }
      }
      return [item, ...prev];
    });
    return item;
  };

  const loadFromHistory = async (id: string) => {
    const found = history.find((h) => h.id === id);
    if (!found) return;

    setActiveHistoryId(found.id);
    setActiveDbCalculationId(found.dbCalculationId ?? null);

    if (found.dbCalculationId && found.criteria.length === 0) {
      try {
        const res = await fetch(`/api/calculations/${found.dbCalculationId}`);
        if (res.ok) {
          const json = (await res.json()) as {
            data?: {
              title: string;
              criteria: CriterionInput[];
              alternatives: AlternativeInput[];
              matrix: DecisionMatrix;
            };
          };
          if (json.data) {
            setAnalysisTitle(json.data.title);
            setCriteria(structuredClone(json.data.criteria));
            setAlternatives(structuredClone(json.data.alternatives));
            setMatrix(structuredClone(json.data.matrix));
            setHistory((prev) =>
              prev.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      criteria: json.data!.criteria,
                      alternatives: json.data!.alternatives,
                      matrix: json.data!.matrix,
                    }
                  : item
              )
            );
            return;
          }
        }
      } catch {
        // Abaikan jika gagal fetch detail
      }
    }

    setAnalysisTitle(found.title);
    setCriteria(structuredClone(found.criteria));
    setAlternatives(structuredClone(found.alternatives));
    setMatrix(structuredClone(found.matrix));
  };

  const deleteHistory = async (id: string) => {
    const found = history.find((h) => h.id === id);
    if (found?.dbCalculationId) {
      try {
        await fetch(`/api/calculations/${found.dbCalculationId}`, {
          method: "DELETE",
        });
      } catch {
        // Tetap hapus dari state lokal jika offline
      }
    }
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
      setActiveDbCalculationId(null);
    }
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const resetDemoData = () => {
    setActiveHistoryId(null);
    setActiveDbCalculationId(null);
    setAnalysisTitle("Analisis Prioritas Mitigasi Polusi Udara");
    setCriteria(INITIAL_CRITERIA);
    setAlternatives(INITIAL_ALTERNATIVES);
    setMatrix(INITIAL_MATRIX);
  };

  const clearWorkspace = () => {
    setActiveHistoryId(null);
    setActiveDbCalculationId(null);
    setAnalysisTitle("");
    setCriteria([]);
    setAlternatives([]);
    setMatrix({});
  };

  const setActiveArchive = (dbCalculationId: number) => {
    setActiveHistoryId(`db-${dbCalculationId}`);
    setActiveDbCalculationId(dbCalculationId);
  };

  const updateUser = (patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  };

  return (
    <DssContext.Provider
      value={{
        analysisTitle,
        setAnalysisTitle,
        activeHistoryId,
        activeDbCalculationId,
        setActiveArchive,
        criteria,
        alternatives,
        matrix,
        dssResult,
        history,
        user,
        updateUser,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebar,
        addCriterion,
        updateCriterion,
        deleteCriterion,
        moveCriterion,
        reorderCriteria,
        addAlternative,
        updateAlternative,
        deleteAlternative,
        setMatrixValue,
        saveToHistory,
        loadFromHistory,
        deleteHistory,
        refreshHistoryFromDb,
        refreshUserFromDb,
        resetDemoData,
        clearWorkspace,
      }}
    >
      {children}
    </DssContext.Provider>
  );
}

export function useDss() {
  const ctx = useContext(DssContext);
  if (!ctx) {
    throw new Error("useDss must be used inside <DssProvider>");
  }
  return ctx;
}

export type { CriterionAttribute };
