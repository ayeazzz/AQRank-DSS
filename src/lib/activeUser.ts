import { createClient } from "@/lib/supabase/server";
import { getSessionUserId } from "@/lib/auth";

/**
 * Mengambil user_id dari cookie sesi; jika belum login, fallback ke user pertama di `public.users`
 * (atau membuat user default Dr. Aditya jika tabel `users` masih kosong).
 */
export async function resolveActiveUserId(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<number> {
  const sessionUserId = await getSessionUserId();
  if (sessionUserId !== null) {
    return sessionUserId;
  }

  const { data: existing } = await supabase
    .from("users")
    .select("user_id")
    .order("user_id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return Number(existing.user_id);
  }

  const { data: created, error } = await supabase
    .from("users")
    .insert({
      name: "Dr. Aditya",
      email: "dr.aditya@email.com",
      institution: "Dinas Lingkungan Hidup",
      password_hash: "demo_seed_password123",
    })
    .select("user_id")
    .single();

  if (error || !created) {
    throw new Error(error?.message ?? "Gagal menyiapkan user default");
  }

  return Number(created.user_id);
}
