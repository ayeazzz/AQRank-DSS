import type { RankSumItem } from "./rankSum";

/**
 * ============================================================================
 * ALGORITMA DSS — TOPSIS
 * (Technique for Order of Preference by Similarity to Ideal Solution)
 * ============================================================================
 * Tahapan Perhitungan:
 *   Langkah 1 : Matriks Keputusan (X) -> nilai x_ij tiap alternatif i pada kriteria j
 *   Langkah 2 : Matriks Ternormalisasi (R) -> r_ij = x_ij / sqrt(sum_i(x_ij^2))
 *   Langkah 3 : Matriks Terbobot (Y) -> y_ij = w_j * r_ij
 *               & Solusi Ideal Positif (A+) serta Negatif (A-):
 *               - Benefit: A+_j = max(y_ij), A-_j = min(y_ij)
 *               - Cost   : A+_j = min(y_ij), A-_j = max(y_ij)
 *   Langkah 4 : Jarak ke Solusi Ideal (D_i+ dan D_i-) & Nilai CI:
 *               - D_i+ = sqrt(sum_j((y_ij - A+_j)^2))
 *               - D_i- = sqrt(sum_j((y_ij - A-_j)^2))
 *               - CI_i = D_i- / (D_i+ + D_i-)
 *
 * Catatan Prioritas Mitigasi (AQRank):
 *   - `rank` 1 = nilai CI tertinggi (kondisi terbaik), `rank` N = nilai CI terendah (kondisi terburuk).
 *   - Prioritas mitigasi diambil dari nilai CI TERENDAH (rank N = Prioritas Utama,
 *     rank N-1 = Prioritas Kedua, rank N-2 = Prioritas Ketiga, rank 1 = Prioritas Terakhir).
 */

export interface AlternativeInput {
  id: string;
  code: string;
  name: string;
}

/**
 * Matriks nilai: values[alternativeId][criterionId] = number
 */
export type DecisionMatrix = Record<string, Record<string, number>>;

export interface IdealSolution {
  criterionId: string;
  code: string;
  attribute: "benefit" | "cost";
  positive: number; // A+
  negative: number; // A-
}

export interface TopsisRankingItem {
  alternativeId: string;
  code: string;
  name: string;
  distancePositive: number; // D+
  distanceNegative: number; // D-
  /** Nilai kedekatan relatif TOPSIS (CI) */
  preferenceScore: number;
  /** Ranking berdasarkan nilai CI tertinggi (1) ke terendah (N) */
  rank: number;
  /** Urutan prioritas mitigasi: 1 = Prioritas Utama (CI terendah / rank N) */
  priorityOrder: number;
  statusLabel: string;
}

export interface TopsisResult {
  criteria: RankSumItem[];
  alternatives: AlternativeInput[];
  /** Langkah 1: Matriks keputusan mentah X[altId][critId] */
  decisionMatrix: DecisionMatrix;
  /** Pembagi Euclidean per kriteria: sqrt(sum(x_ij^2)) */
  divisors: Record<string, number>;
  /** Langkah 2: Matriks ternormalisasi R[altId][critId] */
  normalizedMatrix: DecisionMatrix;
  /** Langkah 3a: Matriks terbobot Y[altId][critId] */
  weightedMatrix: DecisionMatrix;
  /** Langkah 3b: Solusi ideal positif (A+) dan negatif (A-) per kriteria */
  idealSolutions: IdealSolution[];
  /**
   * Langkah 4: Hasil akhir diurutkan berdasarkan PRIORITAS MITIGASI
   * (index 0 = Prioritas Utama dengan nilai CI terendah / rank terakhir)
   */
  rankings: TopsisRankingItem[];
}

const PRIORITY_LABELS = [
  "Prioritas Utama",
  "Prioritas Kedua",
  "Prioritas Ketiga",
  "Prioritas Keempat",
  "Prioritas Kelima",
];

export function getPriorityLabel(priorityOrder: number): string {
  return PRIORITY_LABELS[priorityOrder - 1] ?? `Prioritas ke-${priorityOrder}`;
}

export function calculateTopsis(
  criteria: RankSumItem[],
  alternatives: AlternativeInput[],
  rawMatrix: DecisionMatrix
): TopsisResult {
  const decisionMatrix: DecisionMatrix = {};
  const divisors: Record<string, number> = {};
  const normalizedMatrix: DecisionMatrix = {};
  const weightedMatrix: DecisionMatrix = {};

  // Langkah 1: Pastikan seluruh sel matriks berupa angka valid
  for (const alt of alternatives) {
    decisionMatrix[alt.id] = {};
    for (const crit of criteria) {
      const raw = rawMatrix[alt.id]?.[crit.id];
      const val = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
      decisionMatrix[alt.id][crit.id] = val;
    }
  }

  // Langkah 2: Hitung pembagi Euclidean & Matriks Ternormalisasi (R)
  for (const crit of criteria) {
    const sumSquares = alternatives.reduce((acc, alt) => {
      const val = decisionMatrix[alt.id][crit.id];
      return acc + val * val;
    }, 0);
    divisors[crit.id] = Math.sqrt(sumSquares);
  }

  for (const alt of alternatives) {
    normalizedMatrix[alt.id] = {};
    weightedMatrix[alt.id] = {};
    for (const crit of criteria) {
      const div = divisors[crit.id];
      const r = div > 0 ? decisionMatrix[alt.id][crit.id] / div : 0;
      normalizedMatrix[alt.id][crit.id] = r;
      // Langkah 3a: Matriks Terbobot (Y = w_j * r_ij)
      weightedMatrix[alt.id][crit.id] = r * crit.weight;
    }
  }

  // Langkah 3b: Tentukan Solusi Ideal Positif (A+) & Negatif (A-)
  const idealSolutions: IdealSolution[] = criteria.map((crit) => {
    const colValues = alternatives.map((alt) => weightedMatrix[alt.id][crit.id]);
    const maxVal = colValues.length > 0 ? Math.max(...colValues) : 0;
    const minVal = colValues.length > 0 ? Math.min(...colValues) : 0;

    return {
      criterionId: crit.id,
      code: crit.code,
      attribute: crit.attribute,
      positive: crit.attribute === "benefit" ? maxVal : minVal,
      negative: crit.attribute === "benefit" ? minVal : maxVal,
    };
  });

  // Langkah 4: Hitung Jarak D+, D-, dan Nilai CI
  const scored = alternatives.map((alt) => {
    let sumSqPos = 0;
    let sumSqNeg = 0;

    for (const ideal of idealSolutions) {
      const y = weightedMatrix[alt.id][ideal.criterionId];
      sumSqPos += (y - ideal.positive) ** 2;
      sumSqNeg += (y - ideal.negative) ** 2;
    }

    const distancePositive = Math.sqrt(sumSqPos);
    const distanceNegative = Math.sqrt(sumSqNeg);
    const denom = distancePositive + distanceNegative;
    const preferenceScore = denom > 0 ? distanceNegative / denom : 0;

    return {
      alternativeId: alt.id,
      code: alt.code,
      name: alt.name,
      distancePositive,
      distanceNegative,
      preferenceScore,
    };
  });

  // Urutkan dari CI terendah ke tertinggi:
  // CI terendah = rank terakhir (N) -> priorityOrder = 1 (Prioritas Utama)
  // CI tertinggi = rank 1 -> priorityOrder = N (Prioritas terakhir)
  scored.sort((a, b) => a.preferenceScore - b.preferenceScore);

  const total = scored.length;
  const rankings: TopsisRankingItem[] = scored.map((item, idx) => {
    const priorityOrder = idx + 1; // 1 = Prioritas Utama (CI terendah)
    const rank = total - idx; // N untuk CI terendah, 1 untuk CI tertinggi
    return {
      ...item,
      rank,
      priorityOrder,
      statusLabel: getPriorityLabel(priorityOrder),
    };
  });

  return {
    criteria,
    alternatives,
    decisionMatrix,
    divisors,
    normalizedMatrix,
    weightedMatrix,
    idealSolutions,
    rankings,
  };
}
