"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  ClipboardList,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import KodeKuis from "@/components/ui/kode-kuis";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";

/* ─────────────────────────────────────────────────────────────
 * Dashboard guru, terhubung ke Supabase.
 * Data berasal dari view ringkasan_kuis dan ringkasan_siswa
 * (lihat supabase/schema.sql).
 * ───────────────────────────────────────────────────────────── */

const JURUSAN = ["APHP", "TKJ", "TITL", "APAT", "ATPH"] as const;
type Jurusan = (typeof JURUSAN)[number];
type Status = "Aktif" | "Draf" | "Selesai";

type Kuis = {
  id: number;
  judul: string;
  jurusan: Jurusan;
  status: Status;
  soal: number;
  peserta: number;
  rata_rata: number; // 0 jika belum ada peserta
  created_at: string;
    kode: string;
  kode_berlaku_sampai: string;
  durasi_menit: number | null;
};

type Siswa = {
  id: string;
  nama: string;
  kelas: string | null;
  jurusan: Jurusan | null;
  kuis_selesai: number;
  rata_rata: number;
};

const TABS = [
  { id: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { id: "kuis", label: "Kuis", icon: ClipboardList },
  { id: "siswa", label: "Siswa", icon: Users },
] as const;
type TabId = (typeof TABS)[number]["id"];

const STATUS_STYLE: Record<Status, string> = {
  Aktif: "bg-emerald-100 text-emerald-700",
  Draf: "bg-amber-100 text-amber-700",
  Selesai: "bg-slate-100 text-slate-600",
};

function nilaiColor(n: number) {
  if (n >= 80) return "text-emerald-600";
  if (n >= 70) return "text-amber-600";
  return "text-red-600";
}

export default function GuruDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("ringkasan");

  // Data dari database
  const [ready, setReady] = useState(false);
  const [namaGuru, setNamaGuru] = useState("");
  const [kuis, setKuis] = useState<Kuis[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loadError, setLoadError] = useState("");
  const [kodeAktif, setKodeAktif] = useState<Kuis | null>(null);

  // Filter halaman Kuis
  const [filterJurusan, setFilterJurusan] = useState<Jurusan | "Semua">("Semua");
  const [cariKuis, setCariKuis] = useState("");

  // Form kuis baru
  const [formOpen, setFormOpen] = useState(false);
  const [judul, setJudul] = useState("");
  const [jurusan, setJurusan] = useState<Jurusan>("TKJ");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Pencarian halaman Siswa
  const [cariSiswa, setCariSiswa] = useState("");

  const muatData = useCallback(async () => {
    const supabase = getSupabase();
    const [k, s] = await Promise.all([
      supabase
        .from("ringkasan_kuis")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("ringkasan_siswa")
        .select("*")
        .order("rata_rata", { ascending: false }),
    ]);
    if (k.error || s.error) {
      setLoadError("Gagal memuat data dari database.");
      return;
    }
    setLoadError("");
    setKuis((k.data ?? []) as Kuis[]);
    setSiswa((s.data ?? []) as Siswa[]);
  }, []);

  // Cek login + peran guru, lalu muat data
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getUser();
        if (!data.user) return router.replace("/login/guru");

        const { data: profil } = await supabase
          .from("profiles")
          .select("nama, peran, is_admin")
          .eq("id", data.user.id)
          .single();
        if (profil?.peran !== "guru") {
          await supabase.auth.signOut();
          return router.replace("/login/guru");
        }
        if (batal) return;
        setNamaGuru(profil.nama);
        await muatData();
        if (!batal) setReady(true);
      } catch {
        if (!batal) {
          setLoadError("Tidak bisa terhubung ke server.");
          setReady(true);
        }
      }
    })();
    return () => {
      batal = true;
    };
  }, [router, muatData]);

  const keluar = async () => {
    await getSupabase().auth.signOut();
    router.push("/");
  };

  const stat = useMemo(() => {
    const dinilai = kuis.filter((k) => k.peserta > 0);
    const rata = dinilai.length
      ? Math.round(
          dinilai.reduce((a, k) => a + k.rata_rata, 0) / dinilai.length
        )
      : 0;
    return {
      totalKuis: kuis.length,
      aktif: kuis.filter((k) => k.status === "Aktif").length,
      siswa: siswa.length,
      rata,
    };
  }, [kuis, siswa]);

  const kuisTersaring = kuis.filter(
    (k) =>
      (filterJurusan === "Semua" || k.jurusan === filterJurusan) &&
      k.judul.toLowerCase().includes(cariKuis.trim().toLowerCase())
  );

  const siswaTersaring = siswa.filter((s) => {
    const q = cariSiswa.trim().toLowerCase();
    return (
      !q ||
      s.nama.toLowerCase().includes(q) ||
      (s.kelas ?? "").toLowerCase().includes(q)
    );
  });

  const tambahKuis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return setFormError("Judul kuis wajib diisi.");
    setSaving(true);
    const { error } = await getSupabase()
      .from("kuis")
      .insert({ judul: judul.trim(), jurusan });
    setSaving(false);
    if (error) return setFormError("Gagal menyimpan kuis. Coba lagi.");
    setJudul("");
    setFormError("");
    setFormOpen(false);
    await muatData();
  };

  const ubahStatus = async (k: Kuis) => {
    if (k.status === "Selesai") return;
    const { error } = await getSupabase()
      .from("kuis")
      .update({ status: k.status === "Aktif" ? "Draf" : "Aktif" })
      .eq("id", k.id);
    if (error) return setLoadError("Gagal mengubah status kuis.");
    await muatData();
  };

  const hapusKuis = async (k: Kuis) => {
    if (!window.confirm(`Hapus kuis "${k.judul}"? Tindakan ini tidak bisa dibatalkan.`))
      return;
    const { error } = await getSupabase().from("kuis").delete().eq("id", k.id);
    if (error) return setLoadError("Gagal menghapus kuis.");
    await muatData();
  };
    const perbaruiKode = async (kuisId: number, kodeBaru: boolean) => {
    const { data, error } = await getSupabase().rpc("buka_kode", {
      p_kuis_id: kuisId,
      p_kode_baru: kodeBaru,
    });
    if (error || !data) {
      setLoadError("Gagal membuka kode kuis.");
      return null;
    }
    await muatData();
    return data as { kode: string; sampai: string };
  };

  const tanggal = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  const grafik = kuis.filter((k) => k.peserta > 0);
  const siswaTop = siswa.slice(0, 5);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Memuat dashboard...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/40 dark:from-emerald-950/30 dark:via-background dark:to-background">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-emerald-100 bg-white/80 p-5 backdrop-blur lg:flex dark:bg-card/60">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          Kuis<span className="text-emerald-600">SMK</span>
        </Link>

        <nav aria-label="Menu dashboard" className="mt-10 flex flex-col gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                tab === t.id
                  ? "bg-emerald-500 text-white shadow-md shadow-emerald-200"
                  : "text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={keluar}
          className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bar atas */}
        <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/80 backdrop-blur dark:bg-background/80">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">
                Dashboard Guru
              </p>
              <h1 className="truncate text-base font-bold sm:text-lg">
                Halo, {namaGuru}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <OriginButton
                className="h-10 rounded-full border-transparent bg-emerald-500 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                fillClassName="bg-emerald-950 dark:bg-emerald-900"
                onClick={() => {
                  router.push("/guru/kuis/baru");
                }}
              >
                <Plus className="h-4 w-4" />
                Buat Kuis
              </OriginButton>
              <button
                type="button"
                onClick={keluar}
                aria-label="Keluar"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 text-emerald-700 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Menu HP/tablet */}
          <nav
            aria-label="Menu dashboard"
            className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition",
                  tab === t.id
                    ? "bg-emerald-500 text-white"
                    : "bg-emerald-50 text-emerald-700"
                )}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </nav>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-8">
          {loadError && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {loadError}
            </p>
          )}

          {/* ───────── Ringkasan ───────── */}
          {tab === "ringkasan" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Total Kuis", value: stat.totalKuis, icon: ClipboardList },
                  { label: "Kuis Aktif", value: stat.aktif, icon: TrendingUp },
                  { label: "Jumlah Siswa", value: stat.siswa, icon: Users },
                  { label: "Rata-rata Nilai", value: stat.rata, icon: Award },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="group rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-100 dark:bg-card"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">{c.label}</p>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition group-hover:rotate-6">
                        <c.icon className="h-5 w-5" />
                      </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold">{c.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-5">
                {/* Grafik batang */}
                <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm xl:col-span-3 dark:bg-card">
                  <h2 className="font-semibold">Rata-rata Nilai per Kuis</h2>
                  <p className="text-sm text-muted-foreground">
                    Hanya kuis yang sudah dikerjakan siswa.
                  </p>
                  {grafik.length === 0 ? (
                    <p className="mt-8 text-center text-sm text-muted-foreground">
                      Belum ada data nilai.
                    </p>
                  ) : (
                    <ul className="mt-6 flex h-56 items-end gap-3 sm:gap-5">
                      {grafik.map((k) => (
                        <li
                          key={k.id}
                          className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                          title={`${k.judul}: ${k.rata_rata}`}
                        >
                          <span className="text-xs font-semibold text-emerald-700">
                            {k.rata_rata}
                          </span>
                          <div
                            className="w-full max-w-14 rounded-t-xl bg-gradient-to-t from-emerald-500 to-lime-400 transition-all duration-500 group-hover:from-emerald-600 group-hover:to-lime-500"
                            style={{ height: `${k.rata_rata * 0.75}%` }}
                          />
                          <span className="w-full truncate text-center text-[11px] text-muted-foreground">
                            {k.jurusan}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Siswa teratas */}
                <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm xl:col-span-2 dark:bg-card">
                  <h2 className="font-semibold">Siswa Teratas</h2>
                  <ol className="mt-4 space-y-3">
                    {siswaTop.map((s, i) => (
                      <li key={s.id} className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                            i === 0
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          )}
                        >
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{s.nama}</p>
                          <p className="text-xs text-muted-foreground">{s.kelas ?? "-"}</p>
                        </div>
                        <span className={cn("text-sm font-bold", nilaiColor(s.rata_rata))}>
                          {s.rata_rata}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </>
          )}

          {/* ───────── Kuis ───────── */}
          {tab === "kuis" && (
            <>
              {formOpen && (
                <form
                  onSubmit={tambahKuis}
                  noValidate
                  className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-lg shadow-emerald-100 dark:bg-card"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold">Kuis Baru</h2>
                    <button
                      type="button"
                      aria-label="Tutup formulir"
                      onClick={() => {
                        setFormOpen(false);
                        setFormError("");
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-6">
                    <label className="block text-sm sm:col-span-4">
                      <span className="mb-1.5 block font-medium">Judul kuis</span>
                      <input
                        value={judul}
                        onChange={(e) => setJudul(e.target.value)}
                        placeholder="Contoh: Dasar Jaringan Komputer"
                        className="h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                      />
                    </label>
                    <label className="block text-sm sm:col-span-2">
                      <span className="mb-1.5 block font-medium">Jurusan</span>
                      <select
                        value={jurusan}
                        onChange={(e) => setJurusan(e.target.value as Jurusan)}
                        className="h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                      >
                        {JURUSAN.map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {formError && (
                    <p role="alert" className="mt-3 text-sm text-red-600">
                      {formError}
                    </p>
                  )}

                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormOpen(false);
                        setFormError("");
                      }}
                      className="h-10 rounded-full px-5 text-sm font-medium text-muted-foreground transition hover:bg-emerald-50"
                    >
                      Batal
                    </button>
                    <OriginButton
                      type="submit"
                      loading={saving}
                      className="h-10 rounded-full border-transparent bg-emerald-500 px-6 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                      fillClassName="bg-emerald-950 dark:bg-emerald-900"
                    >
                      Simpan sebagai Draf
                    </OriginButton>
                  </div>
                </form>
              )}

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={cariKuis}
                    onChange={(e) => setCariKuis(e.target.value)}
                    placeholder="Cari judul kuis"
                    aria-label="Cari judul kuis"
                    className="h-11 w-full rounded-xl border border-emerald-100 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["Semua", ...JURUSAN] as const).map((j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() => setFilterJurusan(j)}
                      aria-pressed={filterJurusan === j}
                      className={cn(
                        "rounded-full px-4 py-1.5 text-sm font-medium transition",
                        filterJurusan === j
                          ? "bg-emerald-500 text-white"
                          : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                      )}
                    >
                      {j}
                    </button>
                  ))}
                </div>
              </div>

              {kuisTersaring.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
                  Tidak ada kuis yang cocok.
                </p>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                  {kuisTersaring.map((k) => (
                    <li
                      key={k.id}
                      className="group rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-100 dark:bg-card"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold tracking-widest text-emerald-600">
                            {k.jurusan}
                          </p>
                          <h3 className="mt-0.5 font-semibold leading-snug">
                            {k.judul}
                          </h3>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                            STATUS_STYLE[k.status]
                          )}
                        >
                          {k.status}
                        </span>
                      </div>

                      <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="rounded-xl bg-emerald-50/70 p-2">
                          <dt className="text-xs text-muted-foreground">Soal</dt>
                          <dd className="font-semibold">{k.soal}</dd>
                        </div>
                        <div className="rounded-xl bg-emerald-50/70 p-2">
                          <dt className="text-xs text-muted-foreground">Peserta</dt>
                          <dd className="font-semibold">{k.peserta}</dd>
                        </div>
                        <div className="rounded-xl bg-emerald-50/70 p-2">
                          <dt className="text-xs text-muted-foreground">Rata-rata</dt>
                          <dd className="font-semibold">
                            {k.peserta ? k.rata_rata : "-"}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {tanggal(k.created_at)}
                        </span>
                        <div className="flex gap-2">
                                                    <button
                            type="button"
                            onClick={() => setKodeAktif(k)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Kode
                          </button>
                          {k.status !== "Selesai" && (
                            <button
                              type="button"
                              onClick={() => ubahStatus(k)}
                              className="rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                            >
                              {k.status === "Aktif" ? "Jadikan Draf" : "Aktifkan"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => hapusKuis(k)}
                            aria-label={`Hapus kuis ${k.judul}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {/* ───────── Siswa ───────── */}
          {tab === "siswa" && (
            <>
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={cariSiswa}
                  onChange={(e) => setCariSiswa(e.target.value)}
                  placeholder="Cari nama atau kelas"
                  aria-label="Cari siswa"
                  className="h-11 w-full rounded-xl border border-emerald-100 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm dark:bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-emerald-50/70 text-xs uppercase tracking-wide text-emerald-700">
                      <tr>
                        <th className="px-5 py-3 font-semibold">#</th>
                        <th className="px-5 py-3 font-semibold">Nama</th>
                        <th className="px-5 py-3 font-semibold">Kelas</th>
                        <th className="px-5 py-3 text-center font-semibold">Kuis Selesai</th>
                        <th className="px-5 py-3 text-right font-semibold">Rata-rata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-50">
                      {siswaTersaring.map((s, i) => (
                        <tr key={s.id} className="transition hover:bg-emerald-50/50">
                          <td className="px-5 py-3 text-muted-foreground">{i + 1}</td>
                          <td className="px-5 py-3 font-medium">{s.nama}</td>
                          <td className="px-5 py-3 text-muted-foreground">{s.kelas ?? "-"}</td>
                          <td className="px-5 py-3 text-center">{s.kuis_selesai}</td>
                          <td className={cn("px-5 py-3 text-right font-bold", nilaiColor(s.rata_rata))}>
                            {s.rata_rata}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {siswaTersaring.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">
                    Belum ada siswa yang terdaftar.
                  </p>
                )}
              </div>
            </>
          )}
            {kodeAktif && (
            <KodeKuis
              key={kodeAktif.id}
              judul={kodeAktif.judul}
              awal={{ kode: kodeAktif.kode, sampai: kodeAktif.kode_berlaku_sampai }}
              onTutup={() => setKodeAktif(null)}
              onPerbarui={(baru) => perbaruiKode(kodeAktif.id, baru)}
            />
          )}
        </main>
      </div>
    </div>
  );
}