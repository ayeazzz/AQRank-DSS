import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/**
 * BACKEND ENDPOINT: GET /api/health
 * Mengecek apakah koneksi ke database MySQL/MariaDB (`airqual`) berjalan dengan baik.
 */
export async function GET() {
  try {
    const [rows] = await db.query<RowDataPacket[]>("SHOW TABLES");
    const tables = rows.map((row) => Object.values(row)[0] as string);

    return NextResponse.json({
      status: "ok",
      database: process.env.DB_NAME ?? "airqual",
      tables,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal terhubung ke database";

    return NextResponse.json(
      {
        status: "error",
        message,
      },
      { status: 500 }
    );
  }
}
