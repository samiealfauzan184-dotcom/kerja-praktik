"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

type Fase = "cek" | "siap" | "tidak";

export default function AturSandi() {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>("cek");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState("");

  // Supabase otomatis membaca token dari URL (#access_token=...) dan membuat sesi
      useEffect(() => {
    const supabase = getSupabase();
    let batal = false;

    (async () => {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

      // Kalau Supabase menolak link, tampilkan alasannya
      const alasan = hash.get("error_description");
      if (alasan) {
        if (!batal) setFase("tidak");
        return;
      }

      // Buat sesi langsung dari token di URL
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });
        if (!batal) setFase(error ? "tidak" : "siap");
        return;
      }

      // Tanpa token di URL: cek apakah sudah ada sesi
      const { data } = await supabase.auth.getSession();
      if (!batal) setFase(data.session ? "siap" : "tidak");
    })();

    return () => {
      batal = true;
    };
  }, []);
 
  const simpan = async (e: FormEvent) => {
    e.preventDefault();
    if (sandi.length < 8) return setError("Kata sandi minimal 8 karakter.");
    if (sandi !== ulang) return setError("Kata sandi dan konfirmasinya belum sama.");
    setLoading(true);
    setError("");
    const supabase = getSupabase();
    const { error: err } = await supabase.auth.updateUser({ password: sandi });
    if (err) {
      setLoading(false);
      return setError(err.message);
    }
    const { data } = await supabase.auth.getUser();
    const { data: profil } = await supabase
      .from("profiles")
      .select("peran, is_admin")
      .eq("id", data.user?.id ?? "")
      .single();

    router.replace(
      profil?.is_admin ? "/admin" : profil?.peran === "guru" ? "/guru" : "/siswa"
    );
  };

  const field =
    "h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 via-white to-emerald-50 px-4">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 shadow-2xl shadow-emerald-200/60">
        {fase === "cek" && (
          <p className="text-center text-sm text-muted-foreground">Memeriksa undangan...</p>
        )}

        {fase === "tidak" && (
          <div className="text-center">
            <h1 className="text-xl font-bold">Link tidak valid</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Link undangan sudah kedaluwarsa atau sudah dipakai. Minta undangan baru.
            </p>
              {detail && <p className="mt-2 text-xs text-red-600">{detail}</p>}
          </div>
          
        )}

        {fase === "siap" && (
          <form onSubmit={simpan} noValidate className="space-y-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold">Terima Undangan</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Buat kata sandi untuk akunmu.
              </p>
            </div>
            <input
              type="password"
              placeholder="Kata sandi baru"
              autoComplete="new-password"
              value={sandi}
              onChange={(e) => {
                setSandi(e.target.value);
                setError("");
              }}
              className={field}
            />
            <input
              type="password"
              placeholder="Ulangi kata sandi"
              autoComplete="new-password"
              value={ulang}
              onChange={(e) => {
                setUlang(e.target.value);
                setError("");
              }}
              className={field}
            />
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-emerald-500 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {loading ? "Menyimpan..." : "Simpan & Masuk"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}