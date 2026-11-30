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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SignupBody;
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        {
          error:
            "Nama, email, dan kata sandi (minimal 8 karakter) wajib diisi.",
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
        institution: "",
        password_hash: passwordHash,
      })
      .select("user_id, name, email, institution, created_at")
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
          institution: created.institution ?? "",
          createdAt: created.created_at,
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
