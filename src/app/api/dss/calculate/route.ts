import { NextResponse } from "next/server";
import {
  runFullDss,
  type AlternativeInput,
  type CriterionInput,
  type DecisionMatrix,
} from "@/lib/dss";

interface CalculateRequestBody {
  criteria: CriterionInput[];
  alternatives: AlternativeInput[];
  matrix: DecisionMatrix;
}

/**
 * BACKEND ENDPOINT: POST /api/dss/calculate
 * Menjalankan perhitungan Rank Sum + TOPSIS di sisi server.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CalculateRequestBody;

    if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
      return NextResponse.json(
        { error: "Minimal harus ada 1 kriteria untuk dihitung." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.alternatives) || body.alternatives.length === 0) {
      return NextResponse.json(
        { error: "Minimal harus ada 1 alternatif untuk dihitung." },
        { status: 400 }
      );
    }

    const result = runFullDss(body.criteria, body.alternatives, body.matrix ?? {});
    return NextResponse.json({ data: result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses perhitungan DSS";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
