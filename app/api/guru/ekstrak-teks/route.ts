import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

const MAKS_UKURAN = 4 * 1024 * 1024; // 4 MB

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return NextResponse.json({ error: "Pengaturan Supabase belum lengkap." }, { status: 500 });
  }

  // Hanya guru yang sedang login
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Belum masuk." }, { status: 401 });

  const supabase = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u } = await supabase.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  const { data: profil } = await supabase
    .from("profiles")
    .select("peran")
    .eq("id", u.user.id)
    .single();
  if (profil?.peran !== "guru") {
    return NextResponse.json({ error: "Khusus guru." }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File belum dipilih." }, { status: 400 });
  }
  if (file.size > MAKS_UKURAN) {
    return NextResponse.json({ error: "Ukuran file maksimal 4 MB." }, { status: 400 });
  }

  const nama = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    let teks = "";
    if (nama.endsWith(".docx")) {
      teks = (await mammoth.extractRawText({ buffer })).value;
    } else if (nama.endsWith(".pdf")) {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const hasil = await extractText(pdf, { mergePages: true });
      teks = hasil.text;
    } else {
      return NextResponse.json(
        { error: "Format harus PDF atau Word (.docx)." },
        { status: 400 }
      );
    }
    if (teks.trim().length < 10) {
      return NextResponse.json(
        { error: "Tidak ada teks yang terbaca. PDF hasil scan (gambar) tidak didukung." },
        { status: 422 }
      );
    }
    return NextResponse.json({ teks });
  } catch {
    return NextResponse.json({ error: "File tidak bisa dibaca." }, { status: 400 });
  }
}