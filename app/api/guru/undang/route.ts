import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type Item = { email: string; nama: string; nip?: string };

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local" },
      { status: 500 }
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Pastikan pemanggil adalah ADMIN yang sedang login
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Belum masuk." }, { status: 401 });

  const { data: pengguna } = await admin.auth.getUser(token);
  if (!pengguna.user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  const { data: profil } = await admin
    .from("profiles")
    .select("is_admin")
    .eq("id", pengguna.user.id)
    .single();
  if (!profil?.is_admin) {
    return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  }

  // 2. Baca daftar yang akan diundang
  const body = (await request.json().catch(() => null)) as { daftar?: Item[] } | null;
  const daftar = (Array.isArray(body?.daftar) ? body.daftar : [])
    .filter((i) => typeof i?.email === "string" && i.email.includes("@"))
    .slice(0, 100);
  if (daftar.length === 0) {
    return NextResponse.json({ error: "Daftar kosong." }, { status: 400 });
  }

  const origin = new URL(request.url).origin;
  const hasil: { email: string; ok: boolean; pesan?: string }[] = [];

  // 3. Undang satu per satu, lalu jadikan guru
  for (const item of daftar) {
    const email = item.email.trim().toLowerCase();
    const nama = String(item.nama ?? "").trim() || "Tanpa nama";
    const nip = String(item.nip ?? "").trim() || null;

    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${origin}/atur-sandi`,
      data: { nama },
    });
    if (error || !data.user) {
      hasil.push({ email, ok: false, pesan: error?.message ?? "Gagal mengundang." });
      continue;
    }

    const { error: e2 } = await admin
      .from("profiles")
      .update({ peran: "guru", nama, ...(nip && { identitas: nip }) })
      .eq("id", data.user.id)
      .select("id")
      .single();
    hasil.push(
      e2
        ? { email, ok: false, pesan: `Terundang, tapi gagal jadi guru: ${e2.message}` }
        : { email, ok: true }
    );
  }

  return NextResponse.json({ hasil });
}