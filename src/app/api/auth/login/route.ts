import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createSessionToken,
  getSessionCookieConfig,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginBody;
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, name, email, institution, password_hash, created_at")
      .eq("email", email)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!user) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const isSeedDemo =
      user.password_hash === "demo_seed_password123" &&
      password === "password123";

    if (!isSeedDemo && !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    // Upgrade password seed demo ke hash scrypt saat pertama kali login
    if (isSeedDemo) {
      await supabase
        .from("users")
        .update({ password_hash: hashPassword(password) })
        .eq("user_id", user.user_id);
    }

    const token = createSessionToken(Number(user.user_id));
    const response = NextResponse.json({
      user: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
        institution: user.institution ?? "",
        createdAt: user.created_at,
      },
    });
    response.cookies.set(getSessionCookieConfig(token));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses login";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
