import { NextResponse } from "next/server";
import { getClearSessionCookieConfig } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ message: "Berhasil keluar" });
  response.cookies.set(getClearSessionCookieConfig());
  return response;
}
