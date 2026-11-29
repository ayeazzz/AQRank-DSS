/**
 * ============================================================================
 * ALGORITMA DSS — PEMBOBOTAN RANK SUM
 * ============================================================================
 * Rumus Rank Sum:
 *   W_j = 2 * (n + 1 - r_j) / (n * (n + 1))
 *
 * Keterangan:
 *   - n   = jumlah total kriteria
 *   - r_j = peringkat prioritas kriteria ke-j (1 = paling penting, n = paling rendah)
 *   - Total seluruh bobot W_j selalu bernilai 1 (100%)
 */

export type CriterionAttribute = "benefit" | "cost";

export interface CriterionInput {
  id: string;
  code: string;
  name: string;
  unit?: string;
  attribute: CriterionAttribute;
  rankOrder: number; // 1..n (1 = prioritas tertinggi)
}

export interface RankSumItem extends CriterionInput {
  reverseRank: number; // n + 1 - r_j
  numerator: number; // 2 * (n + 1 - r_j)
  denominator: number; // n * (n + 1)
  weight: number; // W_j dalam desimal (0..1)
  weightPercent: number; // W_j dalam persen (0..100)
}

export interface RankSumResult {
  n: number;
  denominator: number; // n * (n + 1)
  totalReverseRank: number; // sum(n + 1 - r_j)
  totalNumerator: number; // sum(2 * (n + 1 - r_j))
  totalWeight: number; // ~1.0
  items: RankSumItem[];
}

export function calculateRankSum(criteria: CriterionInput[]): RankSumResult {
  const sorted = [...criteria].sort((a, b) => a.rankOrder - b.rankOrder);
  const n = sorted.length;

  if (n === 0) {
    return {
      n: 0,
      denominator: 0,
      totalReverseRank: 0,
      totalNumerator: 0,
      totalWeight: 0,
      items: [],
    };
  }

  const denominator = n * (n + 1);

  const items: RankSumItem[] = sorted.map((c, index) => {
    const rankOrder = index + 1;
    const reverseRank = n + 1 - rankOrder;
    const numerator = 2 * reverseRank;
    const weight = numerator / denominator;

    return {
      ...c,
      rankOrder,
      reverseRank,
      numerator,
      denominator,
      weight,
      weightPercent: weight * 100,
    };
  });

  const totalReverseRank = items.reduce((sum, item) => sum + item.reverseRank, 0);
  const totalNumerator = items.reduce((sum, item) => sum + item.numerator, 0);
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);

  return {
    n,
    denominator,
    totalReverseRank,
    totalNumerator,
    totalWeight,
    items,
  };
}
