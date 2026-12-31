"use client";

import LoadingAnimasi from "@/components/ui/loading-animasi";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  Download,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import Logo from "@/components/ui/logo-sekolah";
import KodeKuis from "@/components/ui/kode-kuis";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";

/* Dashboard guru, terhubung ke Supabase.
 * Data berasal dari view ringkasan_kuis dan ringkasan_siswa (supabase/schema.sql). */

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
  { id: "ringkasan", label: "Dashboard", icon: LayoutDashboard },
  { id: "kuis", label: "Kuis", icon: ClipboardList },
  { id: "siswa", label: "Siswa", icon: Users },
] as const;
type TabId = (typeof TABS)[number]["id"];

const STATUS_STYLE: Record<Status, string> = {
  Aktif: "bg-emerald-100 text-emerald-700",
  Draf: "bg-amber-100 text-amber-700",
  Selesai: "bg-slate-100 text-slate-600",
};

const kartu =
  "rounded-xl border border-slate-200 bg-white shadow-sm";

function nilaiColor(n: number) {
  if (n >= 80) return "text-emerald-600";
  if (n >= 70) return "text-amber-600";
  return "text-red-600";
}

function semesterAktif(d = new Date()) {
  const y = d.getFullYear();
  return d.getMonth() + 1 >= 7
    ? { nama: "Semester Ganjil", tahun: `${y}/${y + 1}` }
    : { nama: "Semester Genap", tahun: `${y - 1}/${y}` };
}

const tanggalPendek = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

/* Kurva halus melalui titik-titik */
function kurva(p: [number, number][]) {
  if (p.length === 0) return "";
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

function Sparkline({ data }: { data: number[] }) {
  const id = useId().replace(/:/g, "");
  if (data.length < 2) return null;
  const W = 96;
  const H = 44;
  const P = 3;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map(
    (v, i) =>
      [
        P + (i * (W - 2 * P)) / (data.length - 1),
        H - P - ((v - min) / span) * (H - 2 * P),
      ] as [number, number]
  );
  const garis = kurva(pts);
  const area = `${garis} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-11 w-24 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10b981" stopOpacity="0.25" />
          <stop offset="1" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={garis} fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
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

type TitikTren = { label: string; judul: string; nilai: number };

function TrenChart({ data }: { data: TitikTren[] }) {
  const id = useId().replace(/:/g, "");
  const W = 760;
  const H = 250;
  const L = 44;
  const R = 16;
  const T = 14;
  const B = 32;
  const iw = W - L - R;
  const ih = H - T - B;
  const x = (i: number) => (data.length === 1 ? L + iw / 2 : L + (i * iw) / (data.length - 1));
  const y = (v: number) => T + ih - (v / 100) * ih;
  const pts = data.map((d, i) => [x(i), y(d.nilai)] as [number, number]);
  const garis = kurva(pts);
  const area = pts.length
    ? `${garis} L${pts[pts.length - 1][0]},${T + ih} L${pts[0][0]},${T + ih} Z`
    : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Grafik rata-rata nilai per kuis">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10b981" stopOpacity="0.22" />
          <stop offset="1" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line
            x1={L}
            x2={W - R}
            y1={y(v)}
            y2={y(v)}
            className="stroke-emerald-100"
            strokeDasharray={v === 0 ? undefined : "4 4"}
          />
          <text x={L - 10} y={y(v) + 4} textAnchor="end" fontSize="11" className="fill-muted-foreground">
            {v}
          </text>
        </g>
      ))}
      {pts.length > 1 && (
        <>
          <path d={area} fill={`url(#${id})`} />
          <path d={garis} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.nilai)} r="5" fill="#fff" stroke="#10b981" strokeWidth="2.5">
            <title>{`${d.judul}: ${d.nilai}`}</title>
          </circle>
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" className="fill-muted-foreground">
            {d.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Donut({ persen }: { persen: number }) {
  const id = useId().replace(/:/g, "");
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex h-44 w-44 items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#34d399" />
            <stop offset="1" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={r} fill="none" className="stroke-emerald-100" strokeWidth="14" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(c * persen) / 100} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold tracking-tight">{persen}%</span>
        <span className="text-[11px] text-muted-foreground">Sudah mengerjakan</span>
      </div>
    </div>
  );
}

export default function GuruDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("ringkasan");

  const [ready, setReady] = useState(false);
  const [namaGuru, setNamaGuru] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [kuis, setKuis] = useState<Kuis[]>([]);
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loadError, setLoadError] = useState("");
  const [kodeAktif, setKodeAktif] = useState<Kuis | null>(null);

  const [filterJurusan, setFilterJurusan] = useState<Jurusan | "Semua">("Semua");
  const [grafikJurusan, setGrafikJurusan] = useState<Jurusan | "Semua">("Semua");
  const [cariKuis, setCariKuis] = useState("");
  const [cariSiswa, setCariSiswa] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const muatData = useCallback(async () => {
    const supabase = getSupabase();
    const [k, s] = await Promise.all([
      supabase.from("ringkasan_kuis").select("*").order("created_at", { ascending: false }),
      supabase.from("ringkasan_siswa").select("*").order("rata_rata", { ascending: false }),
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
        setIsAdmin(Boolean(profil.is_admin));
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

  const stat = useMemo(() => {
    const dinilai = kuis.filter((k) => k.peserta > 0);
    const rata = dinilai.length
      ? Math.round(dinilai.reduce((a, k) => a + k.rata_rata, 0) / dinilai.length)
      : 0;
    const sudah = siswa.filter((s) => s.kuis_selesai > 0).length;
    return {
      total: kuis.length,
      aktif: kuis.filter((k) => k.status === "Aktif").length,
      draf: kuis.filter((k) => k.status === "Draf").length,
      selesai: kuis.filter((k) => k.status === "Selesai").length,
      siswa: siswa.length,
      sudah,
      dinilai: dinilai.length,
      rata,
      perJurusan: JURUSAN.map((j) => siswa.filter((s) => s.jurusan === j).length),
      jurusanKuis: JURUSAN.filter((j) => kuis.some((k) => k.jurusan === j)),
      partisipasi: siswa.length ? Math.round((sudah / siswa.length) * 100) : 0,
    };
  }, [kuis, siswa]);

  const urutLama = useMemo(
    () =>
      kuis
        .filter((k) => k.peserta > 0)
        .slice()
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [kuis]
  );

  const dataTren = useMemo<TitikTren[]>(
    () =>
      urutLama
        .filter((k) => grafikJurusan === "Semua" || k.jurusan === grafikJurusan)
        .slice(-10)
        .map((k) => ({
          label: k.judul.length > 10 ? `${k.judul.slice(0, 9)}..` : k.judul,
          judul: k.judul,
          nilai: k.rata_rata,
        })),
    [urutLama, grafikJurusan]
  );

  const sparkKuis = useMemo(() => urutLama.slice(-8).map((k) => k.rata_rata), [urutLama]);
  const sparkSiswa = useMemo(
    () => siswa.filter((s) => s.kuis_selesai > 0).slice(0, 12).map((s) => s.rata_rata),
    [siswa]
  );

  const kuisTersaring = kuis.filter(
    (k) =>
      (filterJurusan === "Semua" || k.jurusan === filterJurusan) &&
      k.judul.toLowerCase().includes(cariKuis.trim().toLowerCase())
  );

  const siswaTersaring = siswa.filter((s) => {
    const q = cariSiswa.trim().toLowerCase();
    return !q || s.nama.toLowerCase().includes(q) || (s.kelas ?? "").toLowerCase().includes(q);
  });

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
    if (!window.confirm(`Hapus kuis "${k.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return;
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

  const unduhLaporan = () => {
    const baris: (string | number)[][] = [
      ["Nama", "Kelas", "Jurusan", "Kuis Selesai", "Rata-rata"],
      ...siswa.map((s) => [s.nama, s.kelas ?? "", s.jurusan ?? "", s.kuis_selesai, s.rata_rata]),
    ];
    const csv = baris
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-nilai-siswa.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const cariAktif = tab === "siswa" ? cariSiswa : cariKuis;
  const ubahCari = (v: string) => {
    if (tab === "siswa") return setCariSiswa(v);
    setCariKuis(v);
    if (tab === "ringkasan" && v.trim()) setTab("kuis");
  };

  if (!ready) {
    return (
      <LoadingAnimasi />
    );
  }

  const semester = semesterAktif();
  const hariIni = new Date().toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const inisial = namaGuru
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
            <p className="text-lg font-bold uppercase">Dashboard Guru</p>
            <p className="text-sm text-emerald-100">SMKN P 1 Sukaraja</p>
          </div>
          <div className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm">
            {namaGuru}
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

          <nav aria-label="Menu dashboard" className="flex flex-1 flex-col gap-1 p-3">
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
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => router.push("/guru/kuis/baru")}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Plus className="h-4 w-4" />
              Buat Kuis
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
            <p className="mt-2 text-center text-xs text-muted-foreground">KuisSMK &bull; Portal Guru</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Bar atas */}
          <header className={cn(kartu, "flex items-center gap-3 px-3 py-3 sm:px-4")}>
            <div className="relative min-w-0 flex-1 sm:max-w-xl">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={cariAktif}
                onChange={(e) => ubahCari(e.target.value)}
                placeholder={tab === "siswa" ? "Cari nama atau kelas siswa..." : "Cari judul kuis..."}
                aria-label="Pencarian"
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
                    {inisial || "G"}
                  </span>
                  <span className="hidden min-w-0 leading-tight sm:block">
                    <span className="block max-w-[160px] truncate text-sm font-semibold">{namaGuru}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      {isAdmin ? "Guru \u2022 Administrator" : "Guru"}
                    </span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-2 w-52 overflow-hidden rounded-xl border border-emerald-100 bg-white p-1.5 shadow-lg"
                  >
                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => router.push("/admin")}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-emerald-50"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        Dashboard Admin
                      </button>
                    )}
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
          <nav aria-label="Menu dashboard" className="flex flex-wrap gap-2 lg:hidden">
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
              </button>
            ))}
            <button
              type="button"
              onClick={() => router.push("/guru/kuis/baru")}
              className="flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200"
            >
              <Plus className="h-4 w-4" />
              Buat Kuis
            </button>
          </nav>

          {kodeAktif && (
            <KodeKuis
              key={kodeAktif.id}
              judul={kodeAktif.judul}
              awal={{ kode: kodeAktif.kode, sampai: kodeAktif.kode_berlaku_sampai }}
              onTutup={() => setKodeAktif(null)}
              onPerbarui={(baru) => perbaruiKode(kodeAktif.id, baru)}
            />
          )}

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
                    Dashboard Guru &bull; KuisSMK
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    SMKN P 1 SUKARAJA
                  </h1>
                  <p className="mt-1 text-sm text-white/85">
                    Halo, {namaGuru} &bull; {stat.aktif} kuis aktif &bull; {stat.siswa} siswa
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => router.push("/guru/kuis/baru")}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-600"
                    >
                      <Plus className="h-4 w-4" />
                      Buat Kuis
                    </button>
                    <button
                      type="button"
                      onClick={unduhLaporan}
                      disabled={siswa.length === 0}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/40 bg-white/15 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      Unduh Laporan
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
                        <p className="text-sm text-muted-foreground">Siswa Terdaftar</p>
                        <p className="text-2xl font-bold">{stat.siswa}</p>
                      </div>
                    </div>
                    <MiniBars data={stat.perJurusan} />
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    {stat.sudah} siswa sudah mengerjakan kuis
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <ClipboardList className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Kuis</p>
                        <p className="text-2xl font-bold">{stat.total}</p>
                      </div>
                    </div>
                    <Sparkline data={sparkKuis} />
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    {stat.aktif} Aktif &bull; {stat.draf} Draf &bull; {stat.selesai} Selesai
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <TrendingUp className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm text-muted-foreground">Rata-rata Nilai</p>
                        <p className="text-2xl font-bold">{stat.rata}</p>
                      </div>
                    </div>
                    <Sparkline data={sparkSiswa} />
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                    Dari {stat.dinilai} kuis yang sudah dikerjakan
                  </p>
                </div>

                <div className={cn(kartu, "p-4")}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Award className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm text-muted-foreground">Cakupan Jurusan</p>
                      <p className="text-2xl font-bold">{stat.jurusanKuis.length} Jurusan</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {stat.jurusanKuis.length === 0 ? (
                      <span className="text-xs text-muted-foreground">Belum ada kuis</span>
                    ) : (
                      stat.jurusanKuis.map((j) => (
                        <span
                          key={j}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                        >
                          {j}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
                <section className={cn(kartu, "p-5")}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-semibold">Tren Rata-rata Nilai per Kuis</h2>
                    <select
                      value={grafikJurusan}
                      onChange={(e) => setGrafikJurusan(e.target.value as Jurusan | "Semua")}
                      aria-label="Filter jurusan grafik"
                      className="h-9 rounded-lg border border-emerald-100 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                    >
                      <option value="Semua">Semua Jurusan</option>
                      {JURUSAN.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  {dataTren.length === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">
                      Belum ada data nilai.
                    </p>
                  ) : (
                    <div className="mt-3">
                      <TrenChart data={dataTren} />
                    </div>
                  )}
                </section>

                <section className={cn(kartu, "flex flex-col items-center p-5")}>
                  <h2 className="self-start font-semibold">Partisipasi Siswa</h2>
                  <div className="mt-4">
                    <Donut persen={stat.partisipasi} />
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Sudah: {stat.sudah} &bull; Belum: {stat.siswa - stat.sudah}
                  </p>
                </section>
              </div>

              <section className={cn(kartu, "overflow-hidden")}>
                <div className="flex items-center justify-between px-5 py-4">
                  <h2 className="font-semibold">Kuis Terbaru</h2>
                  <button
                    type="button"
                    onClick={() => setTab("kuis")}
                    className="text-sm font-semibold text-emerald-600 hover:underline"
                  >
                    Lihat Semua
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full sm:min-w-[560px] text-left text-sm">
                    <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                      <tr>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Kuis</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Jurusan</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Dibuat</th>
                        <th className="px-2 py-2.5 sm:px-5 font-semibold">Status</th>
                        <th className="px-2 py-2.5 sm:px-5 text-right font-semibold">Peserta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-50">
                      {kuis.slice(0, 5).map((k) => (
                        <tr key={k.id} className="transition hover:bg-emerald-50/40">
                          <td className="px-2 py-3 sm:px-5 font-medium">{k.judul}</td>
                          <td className="px-2 py-3 sm:px-5 text-muted-foreground">{k.jurusan}</td>
                          <td className="px-2 py-3 sm:px-5 text-muted-foreground">{tanggalPendek(k.created_at)}</td>
                          <td className="px-2 py-3 sm:px-5">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                STATUS_STYLE[k.status]
                              )}
                            >
                              {k.status}
                            </span>
                          </td>
                          <td className="px-2 py-3 sm:px-5 text-right">{k.peserta}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {kuis.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">Belum ada kuis.</p>
                )}
              </section>
            </>
          )}

          {/* ????????? Kuis ????????? */}
          {tab === "kuis" && (
            <>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                      )}
                    >
                      {j}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/guru/kuis/baru")}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border-2 border-yellow-400 bg-emerald-900 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
                >
                  <Plus className="h-4 w-4" />
                  Buat Kuis
                </button>
              </div>

              {kuisTersaring.length === 0 ? (
                <p className="rounded-xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
                  Tidak ada kuis yang cocok.
                </p>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                  {kuisTersaring.map((k) => (
                    <li
                      key={k.id}
                      className={cn(kartu, "p-5 transition hover:-translate-y-0.5 hover:shadow-md")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold tracking-widest text-emerald-600">{k.jurusan}</p>
                          <h3 className="mt-0.5 font-semibold leading-snug">{k.judul}</h3>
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
                          <dd className="font-semibold">{k.peserta ? k.rata_rata : "-"}</dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">{tanggalPendek(k.created_at)}</span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => router.push(`/guru/kuis/${k.id}/edit`)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                          >
                            Edit
                          </button>
                          {k.peserta > 0 && (
                            <button
                              type="button"
                              onClick={() => router.push(`/guru/kuis/${k.id}/nilai`)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                            >
                              <PenLine className="h-3.5 w-3.5" />
                              Nilai Esai
                            </button>
                          )}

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

          {/* ????????? Siswa ????????? */}
          {tab === "siswa" && (
            <section className={cn(kartu, "overflow-hidden")}>
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="font-semibold">Daftar Siswa</h2>
                <button
                  type="button"
                  onClick={unduhLaporan}
                  disabled={siswa.length === 0}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Unduh CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full sm:min-w-[560px] text-left text-sm">
                  <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                    <tr>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">#</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">Nama</th>
                      <th className="px-2 py-2.5 sm:px-5 font-semibold">Kelas</th>
                      <th className="px-2 py-2.5 sm:px-5 text-center font-semibold">Kuis Selesai</th>
                      <th className="px-2 py-2.5 sm:px-5 text-right font-semibold">Rata-rata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-50">
                    {siswaTersaring.map((s, i) => (
                      <tr key={s.id} className="transition hover:bg-emerald-50/40">
                        <td className="px-2 py-3 sm:px-5 text-muted-foreground">{i + 1}</td>
                        <td className="px-2 py-3 sm:px-5 font-medium">{s.nama}</td>
                        <td className="px-2 py-3 sm:px-5 text-muted-foreground">{s.kelas ?? "-"}</td>
                        <td className="px-2 py-3 sm:px-5 text-center">{s.kuis_selesai}</td>
                        <td className={cn("px-2 py-3 sm:px-5 text-right font-bold", nilaiColor(s.rata_rata))}>
                          {s.rata_rata}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {siswaTersaring.length === 0 && (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  {siswa.length === 0 ? "Belum ada siswa yang terdaftar." : "Tidak ada siswa yang cocok."}
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
