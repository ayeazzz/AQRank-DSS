import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUserId } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const calculationId = Number(id);
  if (!Number.isInteger(calculationId) || calculationId <= 0) {
    return NextResponse.json(
      { error: "ID perhitungan tidak valid" },
      { status: 400 }
    );
  }

  try {
    const sessionUserId = await getSessionUserId();
    if (sessionUserId === null) {
      return NextResponse.json({ error: "Belum login" }, { status: 401 });
    }

    const supabase = await createClient();

    const { data: calculation, error: calcErr } = await supabase
      .from("calculations")
      .select("calculation_id, user_id, title, status, created_at")
      .eq("calculation_id", calculationId)
      .maybeSingle();

    if (calcErr || !calculation) {
      return NextResponse.json(
        { error: "Perhitungan tidak ditemukan" },
        { status: 404 }
      );
    }

    if (Number(calculation.user_id) !== sessionUserId) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke perhitungan ini" },
        { status: 403 }
      );
    }

    const [{ data: criteriaRows }, { data: altRows }] = await Promise.all([
      supabase
        .from("criteria")
        .select("criterion_id, code, name, attribute, rank_order")
        .eq("calculation_id", calculationId)
        .order("rank_order", { ascending: true }),
      supabase
        .from("alternatives")
        .select("alternative_id, code, name")
        .eq("calculation_id", calculationId)
        .order("alternative_id", { ascending: true }),
    ]);

    const altIds = (altRows ?? []).map((a) => a.alternative_id);
    const { data: valRows } =
      altIds.length > 0
        ? await supabase
            .from("alternative_values")
            .select("alternative_id, criterion_id, value")
            .in("alternative_id", altIds)
        : { data: [] };

    const criteria = (criteriaRows ?? []).map((c) => ({
      id: `db_c_${c.criterion_id}`,
      code: c.code,
      name: c.name,
      unit: "",
      attribute: c.attribute as "benefit" | "cost",
      rankOrder: Number(c.rank_order),
    }));

    const alternatives = (altRows ?? []).map((a) => ({
      id: `db_a_${a.alternative_id}`,
      code: a.code,
      name: a.name,
    }));

    const matrix: Record<string, Record<string, number>> = {};
    for (const a of alternatives) {
      matrix[a.id] = {};
      for (const c of criteria) {
        matrix[a.id][c.id] = 0;
      }
    }
    for (const v of valRows ?? []) {
      const aKey = `db_a_${v.alternative_id}`;
      const cKey = `db_c_${v.criterion_id}`;
      if (matrix[aKey]) {
        matrix[aKey][cKey] = Number(v.value);
      }
    }

    return NextResponse.json({
      data: {
        calculationId: calculation.calculation_id,
        title: calculation.title,
        status: calculation.status,
        createdAt: calculation.created_at,
        criteria,
        alternatives,
        matrix,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil detail perhitungan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const calculationId = Number(id);
  if (!Number.isInteger(calculationId) || calculationId <= 0) {
    return NextResponse.json(
      { error: "ID perhitungan tidak valid" },
      { status: 400 }
    );
  }

  try {
    const sessionUserId = await getSessionUserId();
    if (sessionUserId === null) {
      return NextResponse.json({ error: "Belum login" }, { status: 401 });
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("calculations")
      .delete()
      .eq("calculation_id", calculationId)
      .eq("user_id", sessionUserId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      message: "Perhitungan berhasil dihapus",
      calculationId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus perhitungan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
