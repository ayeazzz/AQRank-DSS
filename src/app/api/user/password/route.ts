import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUserId, hashPassword, verifyPassword } from "@/lib/auth";

interface UpdatePasswordBody {
  currentPassword?: string;
  newPassword?: string;
}

export async function PATCH(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Sesi login tidak ditemukan" },
        { status: 401 }
      );
    }

    const body = (await request.json()) as UpdatePasswordBody;
    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 8 karakter." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: user, error: fetchErr } = await supabase
      .from("users")
      .select("user_id, password_hash")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchErr || !user) {
      return NextResponse.json(
        { error: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    const isSeedDemo =
      user.password_hash === "demo_seed_password123" &&
      currentPassword === "password123";

    if (!isSeedDemo && !verifyPassword(currentPassword, user.password_hash)) {
      return NextResponse.json(
        { error: "Kata sandi saat ini tidak sesuai." },
        { status: 400 }
      );
    }

    const { error: updateErr } = await supabase
      .from("users")
      .update({
        password_hash: hashPassword(newPassword),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    return NextResponse.json({
      message: "Kata sandi berhasil diperbarui di Supabase.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui kata sandi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
