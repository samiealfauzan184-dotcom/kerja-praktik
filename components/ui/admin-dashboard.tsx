"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  GraduationCap,
  LogOut,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type GuruRow = {
  id: string;
  nama: string;
  identitas: string | null;
  is_admin: boolean;
  created_at: string;
};
type Hasil = { email: string; ok: boolean; pesan?: string };

const TABS = [
  { id: "guru", label: "Daftar Guru", icon: Users },
  { id: "undang", label: "Undang Guru", icon: UserPlus },
] as const;
type TabId = (typeof TABS)[number]["id"];

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function AdminDashboard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [nama, setNama] = useState("");
  const [tab, setTab] = useState<TabId>("guru");
  const [guru, setGuru] = useState<GuruRow[]>([]);
  const [loadError, setLoadError] = useState("");

  // Form undang
  const [teks, setTeks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasil, setHasil] = useState<Hasil[]>([]);

  const muatGuru = useCallback(async () => {
    const { data, error: err } = await getSupabase()
      .from("profiles")
      .select("id, nama, identitas, is_admin, created_at")
      .eq("peran", "guru")
      .order("created_at", { ascending: false });
    if (err) {
      setLoadError("Gagal memuat daftar guru.");
      return;
    }
    setLoadError("");
    setGuru((data ?? []) as GuruRow[]);
  }, []);

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getUser();
        if (!data.user) return router.replace("/login/guru");
        const { data: p } = await supabase
          .from("profiles")
          .select("nama, is_admin")
          .eq("id", data.user.id)
          .single();
        if (!p?.is_admin) return router.replace("/guru");
        if (batal) return;
        setNama(p.nama);
        await muatGuru();
        if (!batal) setReady(true);
      } catch {
        router.replace("/login/guru");
      }
    })();
    return () => {
      batal = true;
    };
  }, [router, muatGuru]);

  const keluar = async () => {
    await getSupabase().auth.signOut();
    router.push("/");
  };

  const kirim = async () => {
    // Format tiap baris: email, nama, nip (nip boleh dikosongkan)
    const daftar = teks
      .split("\n")
      .map((b) => b.split(",").map((x) => x.trim()))
      .filter((p) => p[0])
      .map((p) => ({ email: p[0], nama: p[1] ?? "", nip: p[2] ?? "" }));

    if (daftar.length === 0) return setError("Isi minimal satu baris.");
    if (daftar.some((d) => !d.email.includes("@")))
      return setError("Ada baris yang emailnya tidak valid.");

    setLoading(true);
    setError("");
    setHasil([]);
    try {
      const { data } = await getSupabase().auth.getSession();
      const res = await fetch("/api/guru/undang", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ daftar }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "Gagal mengirim undangan.");
      else {
        setHasil(json.hasil as Hasil[]);
        await muatGuru();
      }
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Memuat dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/40">
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            Kuis<span className="text-emerald-600">SMK</span>
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              <ShieldCheck className="h-3 w-3" />
              Admin
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden truncate text-sm font-medium sm:block">{nama}</span>
            <button
              type="button"
              onClick={keluar}
              aria-label="Keluar"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 text-emerald-700 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola akun guru: lihat daftar dan undang guru baru.
          </p>
        </div>

        {loadError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError}
          </p>
        )}

        <nav aria-label="Menu admin" className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition",
                tab === t.id
                  ? "bg-emerald-500 text-white shadow-md shadow-emerald-200"
                  : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
              {t.id === "guru" && ` (${guru.length})`}
            </button>
          ))}
        </nav>

        {tab === "guru" && (
          <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-emerald-50/70 text-xs uppercase tracking-wide text-emerald-700">
                  <tr>
                    <th className="px-5 py-3 font-semibold">#</th>
                    <th className="px-5 py-3 font-semibold">Nama</th>
                    <th className="px-5 py-3 font-semibold">NIP</th>
                    <th className="px-5 py-3 font-semibold">Peran</th>
                    <th className="px-5 py-3 font-semibold">Dibuat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {guru.map((g, i) => (
                    <tr key={g.id} className="transition hover:bg-emerald-50/50">
                      <td className="px-5 py-3 text-muted-foreground">{i + 1}</td>
                      <td className="px-5 py-3 font-medium">{g.nama}</td>
                      <td className="px-5 py-3 text-muted-foreground">{g.identitas ?? "-"}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-semibold",
                            g.is_admin
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          )}
                        >
                          {g.is_admin ? "Admin" : "Guru"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{tanggal(g.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {guru.length === 0 && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                Belum ada guru.
              </p>
            )}
          </div>
        )}

        {tab === "undang" && (
          <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold tracking-tight">Undang Guru</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Satu guru per baris, format: <code>email, nama, nip</code> (NIP boleh
              dikosongkan). Maksimal 100 baris.
            </p>

            <textarea
              value={teks}
              onChange={(e) => {
                setTeks(e.target.value);
                setError("");
              }}
              rows={8}
              placeholder={
                "budi@gmail.com, Budi Santoso, 198001012005011001\nsiti@gmail.com, Siti Aminah"
              }
              className="mt-4 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2.5 font-mono text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
            />

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={kirim}
              disabled={loading}
              className="mt-4 h-11 rounded-full bg-emerald-500 px-8 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {loading ? "Mengirim..." : "Kirim Undangan"}
            </button>

            {hasil.length > 0 && (
              <ul className="mt-6 space-y-2">
                {hasil.map((h) => (
                  <li
                    key={h.email}
                    className="flex items-start gap-2 rounded-xl bg-emerald-50/60 px-3 py-2 text-sm"
                  >
                    {h.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    )}
                    <span>
                      <span className="font-medium">{h.email}</span>
                      {h.ok ? " terkirim" : `: ${h.pesan}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>
    </div>
  );
}