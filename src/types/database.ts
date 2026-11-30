// Tipe data TypeScript yang disesuaikan dengan skema PostgreSQL di `supabase-schema.sql`

export type CalculationStatus = "draft" | "selesai" | "arsip";
export type CriterionAttribute = "benefit" | "cost";

export interface User {
  user_id: number;
  name: string;
  email: string;
  institution: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export interface Calculation {
  calculation_id: number;
  user_id: number;
  title: string;
  status: CalculationStatus;
  created_at: string;
  updated_at: string;
}

export interface Criterion {
  criterion_id: number;
  calculation_id: number;
  code: string;
  name: string;
  attribute: CriterionAttribute;
  rank_order: number;
  rank_sum_weight: number | null;
}

export interface Alternative {
  alternative_id: number;
  calculation_id: number;
  code: string;
  name: string;
}

export interface AlternativeValue {
  alternative_value_id: number;
  alternative_id: number;
  criterion_id: number;
  value: number;
}

export interface CalculationResult {
  calculation_result_id: number;
  calculation_id: number;
  alternative_id: number;
  preference_score: number;
  final_rank: number;
}
