import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import {
  runFullDss,
  type AlternativeInput,
  type CriterionInput,
  type DecisionMatrix,
} from "@/lib/dss";
import type { Calculation } from "@/types/database";

type CalculationSummaryRow = Calculation &
  RowDataPacket & {
    alternatives_count: number;
    criteria_count: number;
    top_alternative_name: string | null;
    top_score: number | null;
  };

/**
 * BACKEND ENDPOINT: GET /api/calculations
 * Mengambil riwayat perhitungan DSS dari tabel `calculations` di database MySQL `airqual`.
 */
export async function GET() {
  try {
    const [rows] = await db.query<CalculationSummaryRow[]>(`
      SELECT
        c.calculation_id,
        c.user_id,
        c.title,
        c.status,
        c.created_at,
        c.updated_at,
        (SELECT COUNT(*) FROM alternatives a WHERE a.calculation_id = c.calculation_id) AS alternatives_count,
        (SELECT COUNT(*) FROM criteria cr WHERE cr.calculation_id = c.calculation_id) AS criteria_count,
        (
          SELECT a.name
          FROM calculation_results r
          JOIN alternatives a ON a.alternative_id = r.alternative_id
          WHERE r.calculation_id = c.calculation_id AND r.final_rank = 1
          LIMIT 1
        ) AS top_alternative_name,
        (
          SELECT r.preference_score
          FROM calculation_results r
          WHERE r.calculation_id = c.calculation_id AND r.final_rank = 1
          LIMIT 1
        ) AS top_score
      FROM calculations c
      ORDER BY c.created_at DESC
    `);

    return NextResponse.json({ data: rows });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengambil data calculations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface SaveCalculationBody {
  title: string;
  userId?: number;
  /** Hanya 'selesai' atau 'arsip' (arsip = data disimpan tapi belum selesai sampai perhitungan akhir) */
  status?: "selesai" | "arsip";
  criteria: CriterionInput[];
  alternatives: AlternativeInput[];
  matrix: DecisionMatrix;
}

/**
 * BACKEND ENDPOINT: POST /api/calculations
 * Menyimpan data ke 6 tabel database MySQL `airqual`:
 * 1. users (pakai user aktif / default)
 * 2. calculations (status: 'selesai' | 'arsip')
 * 3. criteria
 * 4. alternatives
 * 5. alternative_values
 * 6. calculation_results (hanya jika status === 'selesai'; langkah TOPSIS & label prioritas dihitung ulang sistem)
 */
export async function POST(request: Request) {
  const connection = await db.getConnection();
  try {
    const body = (await request.json()) as SaveCalculationBody;
    const title = body.title?.trim() || "Analisis Prioritas Polusi Udara";
    const status: "selesai" | "arsip" =
      body.status === "arsip" ? "arsip" : "selesai";

    const dssResult = runFullDss(
      body.criteria ?? [],
      body.alternatives ?? [],
      body.matrix ?? {}
    );

    await connection.beginTransaction();

    let userId = body.userId;
    if (!userId) {
      const [users] = await connection.query<RowDataPacket[]>(
        "SELECT user_id FROM users ORDER BY user_id ASC LIMIT 1"
      );
      if (users.length > 0) {
        userId = Number(users[0].user_id);
      } else {
        const [newUser] = await connection.query<ResultSetHeader>(
          "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
          ["Dr. Aditya", "dr.aditya@email.com", "demo_hash_placeholder"]
        );
        userId = newUser.insertId;
      }
    }

    const [calcRes] = await connection.query<ResultSetHeader>(
      "INSERT INTO calculations (user_id, title, status) VALUES (?, ?, ?)",
      [userId, title, status]
    );
    const calculationId = calcRes.insertId;

    // 3. Simpan criteria
    const criterionIdMap = new Map<string, number>();
    for (const crit of dssResult.rankSum.items) {
      const [critRes] = await connection.query<ResultSetHeader>(
        "INSERT INTO criteria (calculation_id, code, name, attribute, rank_order, rank_sum_weight) VALUES (?, ?, ?, ?, ?, ?)",
        [
          calculationId,
          crit.code,
          crit.name,
          crit.attribute,
          crit.rankOrder,
          Number(crit.weight.toFixed(6)),
        ]
      );
      criterionIdMap.set(crit.id, critRes.insertId);
    }

    // 4. Simpan alternatives
    const alternativeIdMap = new Map<string, number>();
    for (const alt of body.alternatives ?? []) {
      const [altRes] = await connection.query<ResultSetHeader>(
        "INSERT INTO alternatives (calculation_id, code, name) VALUES (?, ?, ?)",
        [calculationId, alt.code, alt.name]
      );
      alternativeIdMap.set(alt.id, altRes.insertId);
    }

    // 5. Simpan alternative_values
    for (const alt of body.alternatives ?? []) {
      const dbAltId = alternativeIdMap.get(alt.id);
      if (!dbAltId) continue;
      for (const crit of dssResult.rankSum.items) {
        const dbCritId = criterionIdMap.get(crit.id);
        if (!dbCritId) continue;
        const val = dssResult.topsis.decisionMatrix[alt.id]?.[crit.id] ?? 0;
        await connection.query(
          "INSERT INTO alternative_values (alternative_id, criterion_id, value) VALUES (?, ?, ?)",
          [dbAltId, dbCritId, val]
        );
      }
    }

    // 6. Simpan calculation_results HANYA jika status === 'selesai'
    // Status prioritas tidak disimpan — diturunkan langsung dari final_rank
    if (status === "selesai") {
      for (const rankItem of dssResult.topsis.rankings) {
        const dbAltId = alternativeIdMap.get(rankItem.alternativeId);
        if (!dbAltId) continue;
        await connection.query(
          "INSERT INTO calculation_results (calculation_id, alternative_id, preference_score, final_rank) VALUES (?, ?, ?, ?)",
          [
            calculationId,
            dbAltId,
            Number(rankItem.preferenceScore.toFixed(6)),
            rankItem.rank,
          ]
        );
      }
    }

    await connection.commit();

    return NextResponse.json(
      {
        message:
          status === "selesai"
            ? "Perhitungan selesai disimpan ke database airqual"
            : "Data disimpan sebagai arsip ke database airqual",
        calculationId,
        status,
        data: dssResult,
      },
      { status: 201 }
    );
  } catch (error) {
    await connection.rollback();
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan perhitungan";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    connection.release();
  }
}
