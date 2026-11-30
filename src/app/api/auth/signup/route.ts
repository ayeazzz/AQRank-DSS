import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createSessionToken,
  getSessionCookieConfig,
  hashPassword,
} from "@/lib/auth";

interface SignupBody {
  name?: string;
  email?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SignupBody;
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Nama, email, dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (!PASSWORD_REGEX.test(password)) {
      return NextResponse.json(
        {
          error:
            "Kata sandi minimal 8 karakter dan harus mengandung kombinasi huruf dan angka.",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const { data: created, error } = await supabase
      .from("users")
      .insert({
        name,
        email,
        password_hash: passwordHash,
      })
      .select("user_id, name, email, created_at, updated_at")
      .single();

    if (error || !created) {
      return NextResponse.json(
        { error: error?.message ?? "Gagal mendaftarkan akun" },
        { status: 500 }
      );
    }

    const token = createSessionToken(Number(created.user_id));
    const response = NextResponse.json(
      {
        user: {
          userId: created.user_id,
          name: created.name,
          email: created.email,
          createdAt: created.created_at,
          lastLogin: created.updated_at,
        },
      },
      { status: 201 }
    );
    response.cookies.set(getSessionCookieConfig(token));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mendaftarkan akun";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
