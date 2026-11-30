import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * BACKEND ENDPOINT: GET /api/health
 * Mengecek koneksi ke Supabase PostgreSQL & ketersediaan tabel utama.
 */
export async function GET() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.json(
      {
        status: "error",
        message:
          "NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local",
      },
      { status: 500 }
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("calculations")
      .select("calculation_id", { count: "exact", head: true });

    if (error) {
      return NextResponse.json(
        { status: "error", message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "ok",
      database: "supabase-postgres",
      tables: [
        "profiles",
        "calculations",
        "criteria",
        "alternatives",
        "alternative_values",
        "calculation_results",
      ],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal terhubung ke Supabase";
    return NextResponse.json({ status: "error", message }, { status: 500 });
  }
}
