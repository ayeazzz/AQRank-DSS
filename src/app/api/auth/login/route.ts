import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createSessionToken,
  getClearSessionCookieConfig,
  getSessionCookieConfig,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

interface LoginBody {
  email?: string;
  password?: string;
  rememberMe?: boolean;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginBody;
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const rememberMe = Boolean(body.rememberMe);

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, name, email, password_hash, created_at")
      .eq("email", email)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!user) {
      const res = NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
      res.cookies.set(getClearSessionCookieConfig());
      return res;
    }

    const isSeedDemo =
      user.password_hash === "demo_seed_password123" &&
      password === "password123";

    if (!isSeedDemo && !verifyPassword(password, user.password_hash)) {
      const res = NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
      res.cookies.set(getClearSessionCookieConfig());
      return res;
    }

    const nowIso = new Date().toISOString();

    // Upgrade password seed demo ke hash scrypt & simpan waktu login terakhir ke updated_at
    if (isSeedDemo) {
      await supabase
        .from("users")
        .update({
          password_hash: hashPassword(password),
          updated_at: nowIso,
        })
        .eq("user_id", user.user_id);
    } else {
      await supabase
        .from("users")
        .update({ updated_at: nowIso })
        .eq("user_id", user.user_id);
    }

    const token = createSessionToken(Number(user.user_id), rememberMe);
    const response = NextResponse.json({
      user: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
        lastLogin: nowIso,
      },
    });
    response.cookies.set(getSessionCookieConfig(token, rememberMe));
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses login";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
