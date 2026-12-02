import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUserId } from "@/lib/auth";
import {
  runFullDss,
  type AlternativeInput,
  type CriterionInput,
  type DecisionMatrix,
} from "@/lib/dss";

/**
 * BACKEND ENDPOINT: GET /api/calculations
 * Mengambil riwayat perhitungan DSS milik user yang sedang login.
 */
export async function GET() {
  try {
    const sessionUserId = await getSessionUserId();
    if (sessionUserId === null) {
      return NextResponse.json({ error: "Belum login" }, { status: 401 });
    }

    const supabase = await createClient();
    const { data: calcs, error } = await supabase
      .from("calculations")
      .select(
        `
        calculation_id,
        user_id,
        title,
        status,
        created_at,
        updated_at,
        alternatives(alternative_id, code, name),
        criteria(criterion_id),
        calculation_results(alternative_id, preference_score, final_rank)
      `
      )
      .eq("user_id", sessionUserId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = (calcs ?? []).map((c) => {
      const alts = (c.alternatives ?? []) as Array<{
        alternative_id: number;
        code: string;
        name: string;
      }>;
      const crits = (c.criteria ?? []) as Array<{ criterion_id: number }>;
      const results = (c.calculation_results ?? []) as Array<{
        alternative_id: number;
        preference_score: number;
        final_rank: number;
      }>;

      // Prioritas Utama = nilai Ci (preference_score) terendah / final_rank terbesar
      const top =
        results.length > 0
          ? results.reduce((lowest, cur) =>
              Number(cur.preference_score) < Number(lowest.preference_score)
                ? cur
                : lowest
            )
          : undefined;
      const topAlt = top
        ? alts.find((a) => a.alternative_id === top.alternative_id)
        : undefined;

      return {
        calculation_id: c.calculation_id,
        user_id: c.user_id,
        title: c.title,
        status: c.status,
        created_at: c.created_at,
        updated_at: c.updated_at,
        alternatives_count: alts.length,
        criteria_count: crits.length,
        top_alternative_name: topAlt ? `${topAlt.code} · ${topAlt.name}` : null,
        top_score: top ? Number(top.preference_score) : null,
      };
    });

    return NextResponse.json({ data: rows });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengambil data calculations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface SaveCalculationBody {
  title: string;
  status?: "selesai" | "arsip";
  replaceCalculationId?: number;
  criteria: CriterionInput[];
  alternatives: AlternativeInput[];
  matrix: DecisionMatrix;
}

/**
 * BACKEND ENDPOINT: POST /api/calculations
 * Menyimpan perhitungan secara atomik melalui RPC `save_calculation_tx` di Supabase.
 */
export async function POST(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (userId === null) {
      return NextResponse.json(
        { error: "Sesi login tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const supabase = await createClient();

    const body = (await request.json()) as SaveCalculationBody;
    const title = body.title?.trim() ?? "";
    const replaceId =
      typeof body.replaceCalculationId === "number" &&
      Number.isFinite(body.replaceCalculationId)
        ? body.replaceCalculationId
        : null;

    if (!title) {
      return NextResponse.json(
        { error: "Judul analisis wajib diisi." },
        { status: 400 }
      );
    }

    // Cek judul duplikat untuk user yang sama (abaikan arsip yang sedang dilanjutkan)
    let dupQuery = supabase
      .from("calculations")
      .select("calculation_id")
      .eq("user_id", userId)
      .ilike("title", title)
      .limit(1);

    if (replaceId !== null) {
      dupQuery = dupQuery.neq("calculation_id", replaceId);
    }

    const { data: dupTitle } = await dupQuery.maybeSingle();

    if (dupTitle) {
      return NextResponse.json(
        {
          error:
            "Judul analisis tersebut sudah ada. Gunakan judul lain yang berbeda.",
        },
        { status: 409 }
      );
    }

    // Jika sedang melanjutkan arsip, hapus versi arsip lama agar ter-update bersih tanpa duplikat
    if (replaceId !== null) {
      await supabase
        .from("calculations")
        .delete()
        .eq("calculation_id", replaceId)
        .eq("user_id", userId);
    }

    const status: "selesai" | "arsip" =
      body.status === "arsip" ? "arsip" : "selesai";

    // Validasi batas maksimum sesuai kolom numeric(12,4) PostgreSQL (maks 99.999.999,9999)
    const MAX_NUMERIC_VALUE = 99_999_999;
    for (const altRow of Object.values(body.matrix ?? {})) {
      for (const val of Object.values(altRow ?? {})) {
        if (typeof val === "number" && Math.abs(val) > MAX_NUMERIC_VALUE) {
          return NextResponse.json(
            {
              error:
                "Nilai penilaian melebihi batas maksimum yang diizinkan (maksimal 99.999.999).",
            },
            { status: 400 }
          );
        }
      }
    }

    const dssResult = runFullDss(
      body.criteria ?? [],
      body.alternatives ?? [],
      body.matrix ?? {}
    );

    const pCriteria = dssResult.rankSum.items.map((crit) => ({
      client_id: crit.id,
      code: crit.code,
      name: crit.name,
      attribute: crit.attribute,
      rank_order: crit.rankOrder,
      rank_sum_weight: Number(crit.weight.toFixed(6)),
    }));

    const pAlternatives = (body.alternatives ?? []).map((alt) => ({
      client_id: alt.id,
      code: alt.code,
      name: alt.name,
    }));

    const pValues: Array<{
      alt_client_id: string;
      crit_client_id: string;
      value: number;
    }> = [];
    for (const alt of body.alternatives ?? []) {
      for (const crit of dssResult.rankSum.items) {
        pValues.push({
          alt_client_id: alt.id,
          crit_client_id: crit.id,
          value: dssResult.topsis.decisionMatrix[alt.id]?.[crit.id] ?? 0,
        });
      }
    }

    const pResults =
      status === "selesai"
        ? dssResult.topsis.rankings.map((r) => ({
            alt_client_id: r.alternativeId,
            preference_score: Number(r.preferenceScore.toFixed(6)),
            final_rank: r.rank,
          }))
        : [];

    const { data: calculationId, error } = await supabase.rpc(
      "save_calculation_tx",
      {
        p_user_id: userId,
        p_title: title,
        p_status: status,
        p_criteria: pCriteria,
        p_alternatives: pAlternatives,
        p_values: pValues,
        p_results: pResults,
      }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        message:
          status === "selesai"
            ? "Perhitungan selesai disimpan ke Supabase"
            : "Data disimpan sebagai arsip ke Supabase",
        calculationId,
        status,
        data: dssResult,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan perhitungan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
