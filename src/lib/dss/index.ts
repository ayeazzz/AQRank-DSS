import {
  calculateRankSum,
  type CriterionAttribute,
  type CriterionInput,
  type RankSumItem,
  type RankSumResult,
} from "./rankSum";
import {
  calculateTopsis,
  type AlternativeInput,
  type DecisionMatrix,
  type IdealSolution,
  type TopsisRankingItem,
  type TopsisResult,
} from "./topsis";

export {
  calculateRankSum,
  calculateTopsis,
  type CriterionAttribute,
  type CriterionInput,
  type RankSumItem,
  type RankSumResult,
  type AlternativeInput,
  type DecisionMatrix,
  type IdealSolution,
  type TopsisRankingItem,
  type TopsisResult,
};

export interface FullDssResult {
  rankSum: RankSumResult;
  topsis: TopsisResult;
}

/**
 * Menjalankan pipeline DSS lengkap:
 * 1. Hitung bobot kriteria dengan metode Rank Sum
 * 2. Hitung perankingan alternatif dengan metode TOPSIS
 */
export function runFullDss(
  criteria: CriterionInput[],
  alternatives: AlternativeInput[],
  matrix: DecisionMatrix
): FullDssResult {
  const rankSum = calculateRankSum(criteria);
  const topsis = calculateTopsis(rankSum.items, alternatives, matrix);
  return { rankSum, topsis };
}
