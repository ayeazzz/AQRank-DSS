import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Endpoint seed sudah dinonaktifkan." },
    { status: 410 }
  );
}
