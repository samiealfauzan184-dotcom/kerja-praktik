"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  LogOut,
  PenLine,
  TrendingUp,
  X,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";

const JURUSAN = ["APHP", "TKJ", "TITL", "APAT", "ATPH"] as const;
type Jurusan = (typeof JURUSAN)[number];

type Riwayat = {
  id: number;
  judul: string;
  jurusan: Jurusan;
  skor: number;
  benar: number;
  total: number;
  dikerjakan_at: string;
};

type Profil = {
  nama: string;
  peran: string;
  kelas: string | null;
  jurusan: Jurusan | null;
};

function nilaiColor(n: number) {
  if (n >= 80) return "text-emerald-600";
  if (n >= 70) return "text-amber-600";
  return "text-red-600";
}

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const field =
  "h-11 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100";

export default function SiswaDashboard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  const [loadError, setLoadError] = useState("");

  // Kode kuis
  const [kode, setKode] = useState("");
  const [kodeError, setKodeError] = useState("");
  const [cek, setCek] = useState(false);

  // Modal profil
  const [modal, setModal] = useState(false);
  const [kelasInput, setKelasInput] = useState("");
  const [jurusanInput, setJurusanInput] = useState<Jurusan | "">("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const muatRiwayat = useCallback(async () => {
    const { data, error } = await getSupabase().rpc("riwayat_siswa");
    if (error) {
      setLoadError(
        "Gagal memuat riwayat. Pastikan supabase/kode-akses.sql sudah dijalankan."
      );
      return;
    }
    setLoadError("");
    setRiwayat((data ?? []) as Riwayat[]);
  }, []);

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getUser();
        if (!data.user) return router.replace("/login");

        const { data: p } = await supabase
          .from("profiles")
          .select("nama, peran, kelas, jurusan")
          .eq("id", data.user.id)
          .single();
        if (!p) {
          await supabase.auth.signOut();
          return router.replace("/login");
        }
        if (p.peran === "guru") return router.replace("/guru");
        if (batal) return;
        setProfil(p as Profil);
        await muatRiwayat();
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
  }, [router, muatRiwayat]);

  const keluar = async () => {
    await getSupabase().auth.signOut();
    router.push("/");
  };

  const masukKode = async (e: FormEvent) => {
    e.preventDefault();
    if (kode.length < 4) return setKodeError("Masukkan kode kuis dari gurumu.");
    setCek(true);
    setKodeError("");
    const { error } = await getSupabase().rpc("cek_kode", { p_kode: kode });
    setCek(false);
    if (error) return setKodeError(error.message);
    router.push(`/siswa/kuis/${encodeURIComponent(kode)}`);
  };

  const bukaModal = () => {
    setKelasInput(profil?.kelas ?? "");
    setJurusanInput(profil?.jurusan ?? "");
    setFormError("");
    setModal(true);
  };

  const simpanProfil = async (e: FormEvent) => {
    e.preventDefault();
    if (!kelasInput.trim()) return setFormError("Kelas wajib diisi.");
    if (!jurusanInput) return setFormError("Pilih jurusanmu.");
    setSaving(true);
    const { error } = await getSupabase().rpc("perbarui_profil", {
      p_kelas: kelasInput.trim(),
      p_jurusan: jurusanInput,
    });
    setSaving(false);
    if (error) return setFormError("Gagal menyimpan profil. Coba lagi.");
    setProfil((p) =>
      p ? { ...p, kelas: kelasInput.trim(), jurusan: jurusanInput } : p
    );
    setModal(false);
  };

  const stat = useMemo(() => {
    const skor = riwayat.map((r) => r.skor);
    return {
      selesai: riwayat.length,
      rata: skor.length
        ? Math.round(skor.reduce((a, b) => a + b, 0) / skor.length)
        : 0,
      terbaik: skor.length ? Math.max(...skor) : 0,
    };
  }, [riwayat]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Memuat dashboard...
      </div>
    );
  }

  const profilLengkap = Boolean(profil?.kelas && profil?.jurusan);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/40 dark:from-emerald-950/30 dark:via-background dark:to-background">
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/80 backdrop-blur dark:bg-background/80">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="hidden sm:inline">
              Kuis<span className="text-emerald-600">SMK</span>
            </span>
          </Link>

          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={bukaModal}
              aria-label="Ubah profil"
              className="group flex min-w-0 items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-1.5 text-left transition hover:border-emerald-400"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{profil?.nama}</span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {profilLengkap ? `${profil?.kelas} · ${profil?.jurusan}` : "Lengkapi profil"}
                </span>
              </span>
              <PenLine className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            </button>
            <button
              type="button"
              onClick={keluar}
              aria-label="Keluar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 text-emerald-700 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Halo, {profil?.nama.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Masukkan kode dari gurumu untuk mulai mengerjakan kuis.
          </p>
        </div>

        {loadError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError}
          </p>
        )}

        {!profilLengkap && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-800">
              Lengkapi kelas dan jurusanmu supaya guru bisa mengenali kamu di daftar siswa.
            </p>
            <button
              type="button"
              onClick={bukaModal}
              className="h-10 shrink-0 rounded-full bg-amber-500 px-5 text-sm font-semibold text-white transition hover:bg-amber-600"
            >
              Lengkapi sekarang
            </button>
          </div>
        )}

        {/* Masukkan kode */}
        <form
          onSubmit={masukKode}
          noValidate
          className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-lg shadow-emerald-100/60 sm:p-8 dark:bg-card"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold">Masukkan kode kuis</h2>
              <p className="text-xs text-muted-foreground">
                Kode dibagikan gurumu dan hanya berlaku 15 menit.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={kode}
              onChange={(e) => {
                setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                setKodeError("");
              }}
              placeholder="K7M2QX"
              aria-label="Kode kuis"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className={cn(
                field,
                "h-14 text-center font-mono text-2xl font-bold uppercase tracking-[0.3em] placeholder:font-normal placeholder:tracking-[0.3em] sm:flex-1"
              )}
            />
            <OriginButton
              type="submit"
              loading={cek}
              className="h-14 rounded-xl border-transparent bg-emerald-500 px-8 text-base font-semibold text-white dark:bg-emerald-500 dark:text-white"
              fillClassName="bg-emerald-950 dark:bg-emerald-900"
            >
              {cek ? "Memeriksa..." : "Lanjut"}
              {!cek && <ArrowRight className="h-4 w-4" />}
            </OriginButton>
          </div>

          {kodeError && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {kodeError}
            </p>
          )}
        </form>

        {/* Statistik */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Kuis Selesai", value: stat.selesai, icon: CheckCircle2 },
            { label: "Rata-rata", value: stat.rata, icon: TrendingUp },
            { label: "Terbaik", value: stat.terbaik, icon: Award },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5 dark:bg-card"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground sm:text-sm">{c.label}</p>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <c.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold">{c.value}</p>
            </div>
          ))}
        </div>

        {/* Riwayat */}
        <section>
          <h2 className="mb-3 font-semibold">Riwayat Nilai</h2>
          {riwayat.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
              Kamu belum mengerjakan kuis apa pun.
            </p>
          ) : (
            <ul className="space-y-3">
              {riwayat.map((k) => (
                <li
                  key={k.id}
                  className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm dark:bg-card"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold tracking-widest text-emerald-600">
                      {k.jurusan}
                    </p>
                    <h3 className="truncate font-semibold">{k.judul}</h3>
                    <p className="text-xs text-muted-foreground">
                      {k.benar}/{k.total} benar · {tanggal(k.dikerjakan_at)}
                    </p>
                  </div>
                  <span className={cn("text-3xl font-bold", nilaiColor(k.skor))}>
                    {k.skor}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setModal(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Profil siswa"
            onClick={(e) => e.stopPropagation()}
            onSubmit={simpanProfil}
            noValidate
            className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl dark:bg-card"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Profil siswa</h2>
              <button
                type="button"
                onClick={() => setModal(false)}
                aria-label="Tutup"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-5 block text-sm">
              <span className="mb-1.5 block font-medium">Kelas</span>
              <input
                autoFocus
                value={kelasInput}
                onChange={(e) => {
                  setKelasInput(e.target.value);
                  setFormError("");
                }}
                placeholder="Contoh: XI TKJ 1"
                className={field}
              />
            </label>

            <div className="mt-4 text-sm">
              <span className="mb-1.5 block font-medium">Jurusan</span>
              <div className="flex flex-wrap gap-2">
                {JURUSAN.map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => {
                      setJurusanInput(j);
                      setFormError("");
                    }}
                    aria-pressed={jurusanInput === j}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-medium transition",
                      jurusanInput === j
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                    )}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {formError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(false)}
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
                Simpan
              </OriginButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}