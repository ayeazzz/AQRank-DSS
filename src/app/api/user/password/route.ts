import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUserId, hashPassword, verifyPassword } from "@/lib/auth";

interface UpdatePasswordBody {
  currentPassword?: string;
  newPassword?: string;
}

const HAS_LETTER_AND_NUMBER = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

async function checkCurrentPassword(userId: number, currentPassword: string) {
  const supabase = await createClient();
  const { data: user, error } = await supabase
    .from("users")
    .select("user_id, password_hash")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !user) {
    return { found: false as const, valid: false as const, user: null, supabase };
  }

  const isSeedDemo =
    user.password_hash === "demo_seed_password123" &&
    currentPassword === "password123";

  const valid = isSeedDemo || verifyPassword(currentPassword, user.password_hash);
  return { found: true as const, valid, user, supabase };
}

/**
 * POST /api/user/password
 * Mengecek secara real-time apakah kata sandi saat ini cocok dengan database.
 */
export async function POST(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json(
        { valid: false, error: "Sesi login tidak ditemukan" },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { currentPassword?: string };
    const currentPassword = body.currentPassword ?? "";
    if (!currentPassword) {
      return NextResponse.json({ valid: false });
    }

    const { found, valid } = await checkCurrentPassword(userId, currentPassword);
    if (!found) {
      return NextResponse.json(
        { valid: false, error: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ valid });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memeriksa kata sandi";
    return NextResponse.json({ valid: false, error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/user/password
 * Memperbarui kata sandi dengan validasi ketat:
 * 1. Kata sandi saat ini wajib cocok dengan database
 * 2. Kata sandi baru minimal 8 karakter & wajib kombinasi huruf dan angka
 * 3. Kata sandi baru tidak boleh sama dengan kata sandi saat ini
 */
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

    if (!currentPassword) {
      return NextResponse.json(
        { error: "Kata sandi saat ini wajib diisi." },
        { status: 400 }
      );
    }

    if (!HAS_LETTER_AND_NUMBER.test(newPassword)) {
      return NextResponse.json(
        {
          error:
            "Kata sandi baru minimal 8 karakter dan harus mengandung kombinasi huruf dan angka.",
        },
        { status: 400 }
      );
    }

    const { found, valid, user, supabase } = await checkCurrentPassword(
      userId,
      currentPassword
    );

    if (!found || !user) {
      return NextResponse.json(
        { error: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!valid) {
      return NextResponse.json(
        { error: "Kata sandi saat ini tidak sesuai." },
        { status: 400 }
      );
    }

    if (
      newPassword === currentPassword ||
      verifyPassword(newPassword, user.password_hash)
    ) {
      return NextResponse.json(
        { error: "Kata sandi baru tidak boleh sama dengan kata sandi saat ini." },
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
      message: "Kata sandi berhasil diperbarui",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui kata sandi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
