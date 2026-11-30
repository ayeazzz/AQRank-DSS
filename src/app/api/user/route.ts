import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUserId } from "@/lib/auth";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Belum login" }, { status: 401 });
    }

    const supabase = await createClient();
    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, name, email, institution, created_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!user) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      user: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
        institution: user.institution ?? "",
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengambil profil user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface UpdateUserBody {
  name?: string;
  email?: string;
  institution?: string;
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

    const body = (await request.json()) as UpdateUserBody;
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const institution = body.institution?.trim() ?? "";

    if (!name || !email) {
      return NextResponse.json(
        { error: "Nama dan email wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: dup } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .neq("user_id", userId)
      .maybeSingle();

    if (dup) {
      return NextResponse.json(
        { error: "Email sudah digunakan akun lain." },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("users")
      .update({
        name,
        email,
        institution,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      message: "Profil berhasil diperbarui di Supabase.",
      user: { userId, name, email, institution },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui profil";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
