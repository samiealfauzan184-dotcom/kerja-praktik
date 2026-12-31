"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  GraduationCap,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import Logo from "@/components/ui/logo-sekolah";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import AdminLanding from "@/components/ui/admin-landing";

type GuruRow = {
  id: string;
  nama: string;
  identitas: string | null;
  is_admin: boolean;
  created_at: string;
};
type Hasil = { email: string; ok: boolean; pesan?: string };

const TABS = [
  { id: "ringkasan", label: "Dashboard", icon: LayoutDashboard },
  { id: "guru", label: "Daftar Guru", icon: Users },
  { id: "undang", label: "Undang Guru", icon: UserPlus },
  { id: "landing", label: "Konten Landing", icon: LayoutTemplate },
] as const;
type TabId = (typeof TABS)[number]["id"];

const kartu =
  "rounded-xl border border-slate-200 bg-white shadow-sm";

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function semesterAktif(d = new Date()) {
  const y = d.getFullYear();
  return d.getMonth() + 1 >= 7
    ? { nama: "Semester Ganjil", tahun: `${y}/${y + 1}` }
    : { nama: "Semester Genap", tahun: `${y - 1}/${y}` };
}

function MiniBars({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex h-11 w-24 shrink-0 items-end gap-1.5" aria-hidden="true">
      {data.map((v, i) => (
        <span
          key={i}
          className="flex-1 rounded-sm bg-emerald-500"
          style={{ height: `${Math.max(12, (v / max) * 100)}%`, opacity: v ? 1 : 0.25 }}
        />
      ))}
    </div>
  );
}

function Peran({ admin }: { admin: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        admin ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
      )}
    >
      {admin ? "Admin" : "Guru"}
    </span>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [nama, setNama] = useState("");
  const [tab, setTab] = useState<TabId>("ringkasan");
  const [guru, setGuru] = useState<GuruRow[]>([]);
  const [loadError, setLoadError] = useState("");
  const [cari, setCari] = useState("");
  const [waktu, setWaktu] = useState<number | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
        if (!batal) {
          setWaktu(Date.now());
          setReady(true);
        }
      } catch {
        router.replace("/login/guru");
      }
    })();
    return () => {
      batal = true;
    };
  }, [router, muatGuru]);

  // Tutup menu profil saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!menuOpen) return;
    const klik = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", klik);
    document.addEventListener("keydown", tombol);
    return () => {
      document.removeEventListener("mousedown", klik);
      document.removeEventListener("keydown", tombol);
    };
  }, [menuOpen]);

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

  const stat = useMemo(() => {
    const sekarang = new Date(waktu ?? 0);
    const batas = new Date(sekarang.getTime() - 30 * 24 * 60 * 60 * 1000);
    // jumlah guru yang dibuat per bulan, 6 bulan terakhir
    const perBulan = Array.from({ length: 6 }, (_, i) => {
      const awal = new Date(sekarang.getFullYear(), sekarang.getMonth() - (5 - i), 1);
      const akhir = new Date(sekarang.getFullYear(), sekarang.getMonth() - (5 - i) + 1, 1);
      return guru.filter((g) => {
        const t = new Date(g.created_at);
        return t >= awal && t < akhir;
      }).length;
    });
    return {
      total: guru.length,
      admin: guru.filter((g) => g.is_admin).length,
      biasa: guru.filter((g) => !g.is_admin).length,
      baru: waktu ? guru.filter((g) => new Date(g.created_at) >= batas).length : 0,
      perBulan,
    };
  }, [guru, waktu]);

  const guruTersaring = guru.filter((g) => {
    const q = cari.trim().toLowerCase();
    return !q || g.nama.toLowerCase().includes(q) || (g.identitas ?? "").toLowerCase().includes(q);
  });

  const ubahCari = (v: string) => {
    setCari(v);
    if (v.trim() && tab !== "guru") setTab("guru");
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Memuat dashboard...
      </div>
    );
  }

  const semester = semesterAktif();
  const hariIni = new Date().toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const inisial = nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-800">
      <header className="border-b-[6px] border-yellow-400 bg-linear-to-r from-emerald-900 to-emerald-600 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p className="text-lg font-bold uppercase">Panel Administrator</p>
            <p className="text-sm text-emerald-100">SMKN P 1 Sukaraja</p>
          </div>
          <div className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm">
            {nama}
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl gap-5 px-4 py-6">
        {/* Sidebar desktop */}
        <aside
          className={cn(
            kartu,
            "sticky top-6 hidden h-[calc(100dvh-3rem)] w-56 shrink-0 flex-col lg:flex"
          )}
        >
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
            <Logo
              src="/logo-smkn-1-sukaraja.jpg"
              alt="Lambang SMKN Pertanian 1 Sukaraja"
              width={48}
              height={48}
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">SMKN P 1 SUKARAJA</p>
              <p className="truncate text-xs text-muted-foreground">Kabupaten Sukabumi</p>
            </div>
          </div>

          <nav aria-label="Menu admin" className="flex flex-1 flex-col gap-1 p-3">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                  tab === t.id
                    ? "bg-emerald-600 font-bold text-white"
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <t.icon className="h-4 w-4" />
                <span className="flex-1 text-left">{t.label}</span>
                {t.id === "guru" && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {guru.length}
                  </span>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => router.push("/guru")}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <ClipboardList className="h-4 w-4" />
              Dashboard Guru
            </button>
          </nav>

          <div className="border-t border-slate-100 p-3">
            <button
              type="button"
              onClick={keluar}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
            <p className="mt-2 text-center text-xs text-muted-foreground">KuisSMK &bull; Portal Admin</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Bar atas */}
          <header className={cn(kartu, "flex items-center gap-3 px-3 py-3 sm:px-4")}>
            <div className="relative min-w-0 flex-1 sm:max-w-xl">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={cari}
                onChange={(e) => ubahCari(e.target.value)}
                placeholder="Cari nama atau NIP guru..."
                aria-label="Cari guru"
                className="h-10 w-full rounded-xl border border-emerald-100 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
              />
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-3 rounded-xl bg-emerald-50/70 px-3 py-1.5 md:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <Clock className="h-4 w-4" />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-semibold">
                    {semester.nama} {semester.tahun}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">Tahun Ajaran Aktif</span>
                </span>
              </div>

              <div className="hidden items-center gap-2 rounded-xl border border-emerald-100 px-3 py-2 text-sm font-medium text-slate-700 lg:flex">
                <CalendarDays className="h-4 w-4 text-emerald-600" />
                {hariIni}
              </div>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-white px-2.5 py-1.5 text-left transition hover:border-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                    {inisial || "A"}
                  </span>
                  <span className="hidden min-w-0 leading-tight sm:block">
                    <span className="block max-w-[160px] truncate text-sm font-semibold">{nama}</span>
                    <span className="block text-[11px] text-muted-foreground">Administrator</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-2 w-52 overflow-hidden rounded-xl border border-emerald-100 bg-white p-1.5 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => router.push("/guru")}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-emerald-50"
                    >
                      <GraduationCap className="h-4 w-4 text-emerald-600" />
                      Dashboard Guru
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={keluar}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Menu HP/tablet */}
          <nav aria-label="Menu admin" className="flex flex-wrap gap-2 lg:hidden">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition",
                  tab === t.id
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-emerald-700 ring-1 ring-emerald-200"
                )}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
                {t.id === "guru" && ` (${guru.length})`}
              </button>
            ))}
          </nav>

          {loadError && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {loadError}
            </p>
          )}

          {/* ????????? Dashboard ????????? */}
          {tab === "ringkasan" && (
            <>
              <section className="relative overflow-hidden rounded-xl border-2 border-yellow-400 bg-emerald-900 px-6 py-6 text-white shadow-sm">
                <ShieldCheck
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 -top-4 h-56 w-56 text-white/15"
                />
                <div className="relative">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/80">
                    Panel Administrator &bull; KuisSMK
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    SMKN P 1 SUKARAJA
                  </h1>
                  <p className="mt-1 text-sm text-white/85">
                    Halo, {nama} &bull; {stat.total} akun guru terdaftar
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("undang")}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-600"
                    >
                      <UserPlus className="h-4 w-4" />
                      Undang Guru
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("landing")}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/40 bg-white/15 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <LayoutTemplate className="h-4 w-4" />
                      Konten Landing
                    </button>
                  </div>
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Akun Guru</p>
                        <p className="text-2xl font-bold">{stat.total}</p>
                      </div>
                    </div>
                    <MiniBars data={stat.perBulan} />
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    Penambahan 6 bulan terakhir
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm text-muted-foreground">Administrator</p>
                      <p className="text-2xl font-bold">{stat.admin}</p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    Akun dengan akses penuh
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <GraduationCap className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm text-muted-foreground">Guru</p>
                      <p className="text-2xl font-bold">{stat.biasa}</p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    Mengelola kuis dan nilai siswa
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <UserPlus className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm text-muted-foreground">Baru 30 Hari</p>
                      <p className="text-2xl font-bold">{stat.baru}</p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    Guru yang baru ditambahkan
                  </p>
                </div>
              </div>

              <section className={cn(kartu, "overflow-hidden")}>
                <div className="flex items-center justify-between px-5 py-4">
                  <h2 className="font-semibold">Guru Terbaru</h2>
                  <button
                    type="button"
                    onClick={() => setTab("guru")}
                    className="text-sm font-semibold text-emerald-600 hover:underline"
                  >
                    Lihat Semua
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full sm:min-w-[520px] text-left text-sm">
                    <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                      <tr>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Nama</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">NIP</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Peran</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Dibuat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-50">
                      {guru.slice(0, 5).map((g) => (
                        <tr key={g.id} className="transition hover:bg-emerald-50/40">
                          <td className="px-2 py-3 sm:px-5 font-medium">{g.nama}</td>
                          <td className="px-2 py-3 sm:px-5 text-muted-foreground">{g.identitas ?? "-"}</td>
                          <td className="px-2 py-3 sm:px-5">
                            <Peran admin={g.is_admin} />
                          </td>
                          <td className="px-2 py-3 sm:px-5 text-muted-foreground">{tanggal(g.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {guru.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">Belum ada guru.</p>
                )}
              </section>
            </>
          )}

          {/* ????????? Daftar guru ????????? */}
          {tab === "guru" && (
            <section className={cn(kartu, "overflow-hidden")}>
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="font-semibold">Daftar Guru ({guruTersaring.length})</h2>
                <button
                  type="button"
                  onClick={() => setTab("undang")}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border-2 border-yellow-400 bg-emerald-900 px-4 text-sm font-bold text-white transition hover:bg-emerald-800"
                >
                  <UserPlus className="h-4 w-4" />
                  Undang Guru
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full sm:min-w-[520px] text-left text-sm">
                  <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                    <tr>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">#</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">Nama</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">NIP</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">Peran</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">Dibuat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-50">
                    {guruTersaring.map((g, i) => (
                      <tr key={g.id} className="transition hover:bg-emerald-50/40">
                        <td className="px-2 py-3 sm:px-5 text-muted-foreground">{i + 1}</td>
                        <td className="px-2 py-3 sm:px-5 font-medium">{g.nama}</td>
                        <td className="px-2 py-3 sm:px-5 text-muted-foreground">{g.identitas ?? "-"}</td>
                        <td className="px-2 py-3 sm:px-5">
                          <Peran admin={g.is_admin} />
                        </td>
                        <td className="px-2 py-3 sm:px-5 text-muted-foreground">{tanggal(g.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {guruTersaring.length === 0 && (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  {guru.length === 0 ? "Belum ada guru." : "Tidak ada guru yang cocok."}
                </p>
              )}
            </section>
          )}

          {/* ????????? Undang guru ????????? */}
          {tab === "undang" && (
            <section className={cn(kartu, "p-6 sm:p-8")}>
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
                className="mt-4 h-11 rounded-lg border-2 border-yellow-400 bg-emerald-900 px-8 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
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
            </section>
          )}

          {/* ????????? Konten landing ????????? */}
          {tab === "landing" && (
            <section className={cn(kartu, "p-5 sm:p-6")}>
              <AdminLanding />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
