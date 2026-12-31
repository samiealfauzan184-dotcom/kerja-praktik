"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Award, BadgeCheck, Calendar, Clock, LockKeyhole, LogOut,
  PenLine, Star, TrendingDown, TrendingUp, TriangleAlert, X,
} from "lucide-react";
import Logo from "@/components/ui/logo-sekolah";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";

const JURUSAN = ["APHP", "TKJ", "TITL", "APAT", "ATPH"] as const;
const TABS = ["Beranda", "Kuis Saya", "Riwayat Nilai", "Papan Peringkat", "Bantuan"] as const;
const LOGO = "/logo-smkn-1-sukaraja.jpg";

type Riwayat = {
  id: number; judul: string; jurusan: string; skor: number;
  benar: number; total: number; dikerjakan_at: string; sementara: boolean;
};
type Profil = { nama: string; peran: string; kelas: string | null; jurusan: string | null };
type Peringkat = { posisi: number; nama: string; rata: number; saya: boolean };

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

const rerata = (a: number[]) =>
  a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;

const panel = "rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5";
const fokus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600";

function status(n: number) {
  if (n >= 80) return { teks: "Sangat baik", warna: "text-emerald-700", latar: "bg-emerald-50 border-emerald-200" };
  if (n >= 70) return { teks: "Cukup", warna: "text-amber-700", latar: "bg-amber-50 border-amber-200" };
  return { teks: "Butuh evaluasi", warna: "text-red-600", latar: "bg-red-50 border-red-200" };
}

import { useSyncExternalStore } from "react";

let waktuBuka = 0;
const ambilWaktu = () => (waktuBuka ||= Date.now());
const tanpaLangganan = () => () => {};

export default function SiswaDashboard() {
  const router = useRouter();
  const sekarang = useSyncExternalStore(tanpaLangganan, ambilWaktu, () => 0);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Beranda");
  const [profil, setProfil] = useState<Profil | null>(null);
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  const [peringkat, setPeringkat] = useState<Peringkat[]>([]);
  const [loadError, setLoadError] = useState("");
  const [kode, setKode] = useState("");
  const [kodeError, setKodeError] = useState("");
  const [cek, setCek] = useState(false);
  const [modal, setModal] = useState(false);
  const [kelas, setKelas] = useState("");
  const [jurusan, setJurusan] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const muatPeringkat = useCallback(async () => {
    const { data } = await getSupabase().rpc("peringkat_kelas");
    setPeringkat((data ?? []) as Peringkat[]);
  }, []);

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const sb = getSupabase();
        const { data } = await sb.auth.getUser();
        if (!data.user) return router.replace("/login");
        const { data: p } = await sb
          .from("profiles")
          .select("nama, peran, kelas, jurusan")
          .eq("id", data.user.id)
          .single();
        if (!p) {
          await sb.auth.signOut();
          return router.replace("/login");
        }
        if (p.peran === "guru") return router.replace("/guru");
        const [r] = await Promise.all([sb.rpc("riwayat_siswa"), muatPeringkat()]);
        if (batal) return;
        setProfil(p as Profil);
        if (r.error) setLoadError("Gagal memuat riwayat nilai. Muat ulang halaman ini.");
        setRiwayat(
          ((r.data ?? []) as Riwayat[]).sort((a, b) => b.dikerjakan_at.localeCompare(a.dikerjakan_at))
        );
      } catch {
        if (!batal) setLoadError("Tidak bisa terhubung ke server.");
      }
      if (!batal) setReady(true);
    })();
    return () => {
      batal = true;
    };
  }, [router, muatPeringkat]);

  const keluar = async () => {
    await getSupabase().auth.signOut();
    router.push("/");
  };

  const masukKode = async (e: FormEvent) => {
    e.preventDefault();
    if (kode.length < 4) return setKodeError("Kode minimal 4 karakter.");
    setCek(true);
    setKodeError("");
    const { error } = await getSupabase().rpc("cek_kode", { p_kode: kode });
    setCek(false);
    if (error) return setKodeError(error.message);
    router.push(`/siswa/kuis/${encodeURIComponent(kode)}`);
  };

  const bukaModal = () => {
    setKelas(profil?.kelas ?? "");
    setJurusan(profil?.jurusan ?? "");
    setFormError("");
    setModal(true);
  };

  const simpanProfil = async (e: FormEvent) => {
    e.preventDefault();
    if (!kelas.trim() || !jurusan) return setFormError("Isi kelas dan pilih jurusan.");
    setSaving(true);
    const { error } = await getSupabase().rpc("perbarui_profil", {
      p_kelas: kelas.trim(),
      p_jurusan: jurusan,
    });
    setSaving(false);
    if (error) return setFormError("Gagal menyimpan profil. Coba lagi.");
    setProfil((p) => (p ? { ...p, kelas: kelas.trim(), jurusan } : p));
    setModal(false);
    await muatPeringkat();
  };

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-slate-500">
        Memuat dashboard...
      </div>
    );
  }

  const skor = riwayat.map((r) => r.skor);
  const rata = rerata(skor);
  const selisih = skor.length > 1 ? rata - rerata(skor.slice(1)) : 0;
  const baru = riwayat.filter((r) => sekarang - Date.parse(r.dikerjakan_at) < 7 * 864e5).length;
  const posisi = peringkat.find((p) => p.saya)?.posisi;
  const nama = profil?.nama ?? "Siswa";
  const inisial = nama.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const Tren = selisih < 0 ? TrendingDown : TrendingUp;

  const banner = (
    <form
      onSubmit={masukKode}
      noValidate
      className="relative isolate grid items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b4d1c] via-[#167a2c] to-[#4fae32] p-6 text-white shadow-xl shadow-green-900/20 sm:p-8 lg:grid-cols-2"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-green-400 via-green-300 to-green-400" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full border-[32px] border-green-300/15" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-64 w-64 rounded-full bg-green-300/15 blur-3xl" />

      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0b4d1c]">
          <LockKeyhole className="h-3.5 w-3.5" /> Kode kuis
        </p>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Masukkan <span className="text-lime-200">kode kuis</span>
        </h2>
        <p className="mt-1 text-sm text-white/90">Kode dibagikan gurumu dan hanya berlaku 15 menit.</p>
        <p
          aria-live="polite"
          className={cn(
            "mt-4 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium",
            kodeError ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-900"
          )}
        >
          <TriangleAlert className="h-4 w-4 shrink-0" />
          {kodeError || "Masukkan kode kuis dari gurumu."}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-white/25 bg-white/10 p-3 shadow-inner backdrop-blur-sm sm:flex-row">
        <input
          value={kode}
          onChange={(e) => {
            setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
            setKodeError("");
          }}
          placeholder="K7M2QX"
          aria-label="Kode kuis"
          autoComplete="off"
          spellCheck={false}
          className="h-14 w-full min-w-0 shrink-0 rounded-xl border-2 border-white/60 bg-green-950/30 text-center text-2xl font-bold tracking-[0.35em] text-white outline-none transition placeholder:text-white/40 focus:border-green-300 focus:ring-4 focus:ring-green-300/30 sm:flex-1 sm:shrink"
        />
        <button
          type="submit"
          disabled={cek}
          className={cn("group inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-white px-8 font-bold text-green-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-green-50 active:translate-y-0 disabled:opacity-60", fokus)}
        >
          {cek ? "Memeriksa..." : "Lanjut"}
          {!cek && <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />}
        </button>
      </div>
    </form>
  );

  const daftar = (items: Riwayat[], ringkas: boolean) => (
    <section className={panel}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Riwayat Nilai</h2>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          {riwayat.length} tes selesai
          {ringkas && (
            <button type="button" onClick={() => setTab("Riwayat Nilai")} className={cn("rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-800 hover:bg-emerald-50", fokus)}>
              Lihat Semua
            </button>
          )}
        </div>
      </div>
      {items.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-500">
          Belum ada nilai. Masukkan kode dari gurumu untuk mengerjakan kuis pertama.
        </p>
      )}
      <ul className="space-y-2">
        {items.map((k, i) => {
          const s = status(k.skor);
          return i === 0 ? (
            <li key={k.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:gap-4 sm:p-4">
              <div className="min-w-0">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{k.jurusan}</span>
                <h3 className="mt-2 break-words font-bold">{k.judul}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{k.benar}/{k.total} benar</span>
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{tanggal(k.dikerjakan_at)}</span>
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className={cn("rounded-xl border px-3 py-1 text-2xl font-bold sm:text-3xl", s.latar, s.warna)}>{k.skor}</span>
                <span className={cn("text-xs font-medium", k.sementara ? "text-amber-700" : s.warna)}>{k.sementara ? "Nilai sementara" : s.teks}</span>
              </div>
            </li>
          ) : (
            <li key={k.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <p className="min-w-0 break-words sm:truncate">
                <b className="block sm:inline">{k.jurusan} · {k.judul}</b>
                <span className="text-slate-500"><span className="hidden sm:inline"> · </span>{k.benar}/{k.total} benar · {tanggal(k.dikerjakan_at)}</span>
              </p>
              <span className="shrink-0 text-right"><b className={cn("block text-base", k.sementara ? "text-amber-700" : s.warna)}>{k.skor}</b>{k.sementara && <span className="block text-[11px] text-amber-700">Nilai sementara</span>}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="min-h-dvh bg-gradient-to-b from-white to-emerald-50/70 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav aria-label="Menu siswa" className="order-last flex w-full gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-full border border-slate-200 bg-slate-50 p-1 xl:order-none xl:w-auto">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                aria-current={tab === t ? "page" : undefined}
                className={cn("shrink-0 rounded-full px-4 py-2 xl:py-1.5 text-sm font-medium", fokus, tab === t ? "bg-emerald-600 text-white" : "text-slate-700 hover:bg-emerald-100")}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="flex w-full min-w-0 items-center justify-between gap-2 xl:w-auto">
            <button type="button" onClick={bukaModal} aria-label="Ubah profil" className={cn("flex min-w-0 flex-1 items-center gap-2.5 xl:flex-none rounded-xl border border-slate-200 px-3 py-1.5 text-left hover:border-emerald-400", fokus)}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{inisial}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate sm:max-w-40 text-sm font-semibold">{nama}</span>
                <span className="block text-[11px] text-slate-500">
                  {profil?.kelas ? `${profil.kelas} · ${profil.jurusan}` : "Lengkapi profil"}
                </span>
              </span>
              <PenLine className="h-4 w-4 shrink-0" />
            </button>
            <button type="button" onClick={keluar} aria-label="Keluar" className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 hover:bg-red-50 hover:text-red-600", fokus)}>
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-5 sm:space-y-6 sm:py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {tab === "Beranda" ? `Halo, ${nama.split(" ")[0]}` : tab}
          </h1>
          {tab === "Beranda" && (
            <p className="mt-1 text-sm text-slate-600">Masukkan kode dari gurumu untuk mulai mengerjakan kuis.</p>
          )}
        </div>

        {loadError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}

        {(tab === "Beranda" || tab === "Kuis Saya") && banner}

        {tab === "Beranda" && (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <div className={cn(panel, "flex items-center gap-4 bg-emerald-50")}>
                <BadgeCheck className="h-11 w-11 shrink-0 text-emerald-600" />
                <div className="flex-1">
                  <p className="text-3xl font-bold">{skor.length}</p>
                  <p className="text-sm text-slate-600">Kuis Selesai</p>
                </div>
                <span className="self-end rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">{baru} dalam 7 hari</span>
              </div>
              <div className={cn(panel, "flex items-center gap-4 bg-emerald-50")}>
                <Tren className="h-11 w-11 shrink-0 text-emerald-600" />
                <div className="flex-1">
                  <p className="text-3xl font-bold">{rata}</p>
                  <p className="text-sm text-slate-600">Rata-rata Nilai</p>
                </div>
                {selisih !== 0 && (
                  <span className="self-end rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">
                    {selisih > 0 ? `Naik ${selisih}` : `Turun ${-selisih}`} poin
                  </span>
                )}
              </div>
              <div className={cn(panel, "flex items-center gap-4 border-amber-200 bg-amber-50")}>
                <Award className="h-11 w-11 shrink-0 text-amber-500" />
                <div className="flex-1">
                  <p className="text-3xl font-bold">{skor.length ? Math.max(...skor) : 0}</p>
                  <p className="text-sm text-slate-600">Nilai Terbaik</p>
                </div>
                {posisi && (
                  <div className="text-center text-xs font-semibold text-amber-800">
                    <div className="mb-1 flex justify-center text-amber-500">
                      {[0, 1, 2].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                    </div>
                    Peringkat kelas #{posisi}
                  </div>
                )}
              </div>
            </div>
            {daftar(riwayat.slice(0, 3), true)}
          </>
        )}

        {tab === "Riwayat Nilai" && daftar(riwayat, false)}

        {tab === "Papan Peringkat" && (
          <section className={panel}>
            {peringkat.length === 0 ? (
              <p className="text-sm text-slate-500">
                Peringkat belum tersedia. Lengkapi kelasmu dan kerjakan minimal satu kuis.
              </p>
            ) : (
              <ol className="divide-y divide-slate-100">
                {peringkat.map((p, i) => (
                  <li key={i} className={cn("flex justify-between gap-3 px-3 py-3 text-sm", p.saya && "rounded-lg bg-emerald-50 font-bold")}>
                    <span className="min-w-0 break-words">{p.posisi}. {p.nama}</span>
                    <span>{p.rata}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {tab === "Bantuan" && (
          <section className={cn(panel, "max-w-2xl space-y-3 text-sm text-slate-700")}>
            <p><b>Kode tidak bisa dipakai?</b> Kode berlaku 15 menit. Minta gurumu membuka kode lagi.</p>
            <p><b>Halaman tertutup saat mengerjakan?</b> Masukkan kode yang sama selama masih berlaku. Waktu ujian tetap berjalan.</p>
            <p><b>Nilai esai belum muncul?</b> Soal esai dinilai manual oleh guru. Sebelum dinilai, nilaimu bertanda &ldquo;Nilai sementara&rdquo;.</p>
          </section>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setModal(false)}>
          <form role="dialog" aria-modal="true" aria-label="Profil siswa" noValidate onSubmit={simpanProfil} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6">
            <div className="flex justify-between">
              <h2 className="text-lg font-bold">Profil siswa</h2>
              <button type="button" onClick={() => setModal(false)} aria-label="Tutup"><X className="h-5 w-5" /></button>
            </div>
            <label className="block text-sm font-medium">
              Kelas
              <input autoFocus value={kelas} onChange={(e) => setKelas(e.target.value)} placeholder="Contoh: X TKJ B" className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-base sm:text-sm outline-none focus:border-emerald-500" />
            </label>
            <label className="block text-sm font-medium">
              Jurusan
              <select value={jurusan} onChange={(e) => setJurusan(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm">
                <option value="">Pilih jurusan</option>
                {JURUSAN.map((j) => <option key={j}>{j}</option>)}
              </select>
            </label>
            {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
            <button type="submit" disabled={saving} className={cn("h-11 w-full rounded-xl bg-emerald-600 font-semibold text-white disabled:opacity-60", fokus)}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}