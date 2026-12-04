"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  LogOut,
  PenLine,
  Play,
  TrendingUp,
  X,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";

const JURUSAN = ["APHP", "TKJ", "TITL", "APAT", "ATPH"] as const;
type Jurusan = (typeof JURUSAN)[number];

type KuisSiswa = {
  id: number;
  judul: string;
  jurusan: Jurusan;
  status: "Aktif" | "Draf" | "Selesai";
  created_at: string;
  jumlah_soal: number;
  total_waktu: number; // detik
  sudah: boolean;
  skor: number | null;
  benar: number | null;
  total: number | null;
  dikerjakan_at: string | null;
};

type Profil = {
  nama: string;
  peran: string;
  kelas: string | null;
  jurusan: Jurusan | null;
};

const TABS = [
  { id: "tersedia", label: "Kuis Tersedia", icon: ClipboardList },
  { id: "riwayat", label: "Riwayat Nilai", icon: Award },
] as const;
type TabId = (typeof TABS)[number]["id"];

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
  const [kuis, setKuis] = useState<KuisSiswa[]>([]);
  const [loadError, setLoadError] = useState("");

  const [tab, setTab] = useState<TabId>("tersedia");
  const [filter, setFilter] = useState<Jurusan | "Semua">("Semua");

  // Modal profil
  const [modal, setModal] = useState(false);
  const [kelasInput, setKelasInput] = useState("");
  const [jurusanInput, setJurusanInput] = useState<Jurusan | "">("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const muatKuis = useCallback(async () => {
    const { data, error } = await getSupabase().rpc("kuis_untuk_siswa");
    if (error) {
      setLoadError(
        "Gagal memuat kuis. Pastikan supabase/siswa.sql sudah dijalankan."
      );
      return;
    }
    setLoadError("");
    setKuis((data ?? []) as KuisSiswa[]);
  }, []);

  // Cek login + peran siswa, lalu muat data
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
        await muatKuis();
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
  }, [router, muatKuis]);

  const keluar = async () => {
    await getSupabase().auth.signOut();
    router.push("/");
  };

  const bukaModal = () => {
    setKelasInput(profil?.kelas ?? "");
    setJurusanInput(profil?.jurusan ?? "");
    setFormError("");
    setModal(true);
  };

  const simpanProfil = async (e: React.FormEvent) => {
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
    const selesai = kuis.filter((k) => k.sudah);
    const skor = selesai.map((k) => k.skor ?? 0);
    return {
      belum: kuis.filter((k) => !k.sudah && k.status === "Aktif").length,
      selesai: selesai.length,
      rata: skor.length
        ? Math.round(skor.reduce((a, b) => a + b, 0) / skor.length)
        : 0,
      terbaik: skor.length ? Math.max(...skor) : 0,
    };
  }, [kuis]);

  const tersedia = kuis.filter(
    (k) =>
      !k.sudah &&
      k.status === "Aktif" &&
      (filter === "Semua" || k.jurusan === filter)
  );
  const riwayat = kuis
    .filter((k) => k.sudah)
    .sort(
      (a, b) =>
        new Date(b.dikerjakan_at ?? 0).getTime() -
        new Date(a.dikerjakan_at ?? 0).getTime()
    );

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
      {/* Bar atas */}
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/80 backdrop-blur dark:bg-background/80">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight"
          >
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
              className="group flex min-w-0 items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-1.5 text-left transition hover:border-emerald-400"
              aria-label="Ubah profil"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {profil?.nama}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {profilLengkap
                    ? `${profil?.kelas} · ${profil?.jurusan}`
                    : "Lengkapi profil"}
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

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Halo, {profil?.nama.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kerjakan kuis dari gurumu dan pantau nilaimu di sini.
          </p>
        </div>

        {loadError && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {!profilLengkap && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-800">
              Lengkapi kelas dan jurusanmu supaya guru bisa mengenali kamu di
              daftar siswa.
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

        {/* Statistik */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Perlu Dikerjakan", value: stat.belum, icon: ClipboardList },
            { label: "Kuis Selesai", value: stat.selesai, icon: CheckCircle2 },
            { label: "Rata-rata Nilai", value: stat.rata, icon: TrendingUp },
            { label: "Nilai Terbaik", value: stat.terbaik, icon: Award },
          ].map((c) => (
            <div
              key={c.label}
              className="group rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-100 sm:p-5 dark:bg-card"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {c.label}
                </p>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition group-hover:rotate-6">
                  <c.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold">{c.value}</p>
            </div>
          ))}
        </div>

        {/* Tab */}
        <nav aria-label="Menu dashboard" className="flex gap-2">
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
            </button>
          ))}
        </nav>

        {/* ───────── Kuis tersedia ───────── */}
        {tab === "tersedia" && (
          <>
            <div className="flex flex-wrap gap-2">
              {(["Semua", ...JURUSAN] as const).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setFilter(j)}
                  aria-pressed={filter === j}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition",
                    filter === j
                      ? "bg-emerald-500 text-white"
                      : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                  )}
                >
                  {j}
                </button>
              ))}
            </div>

            {tersedia.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-muted-foreground">
                Belum ada kuis yang perlu dikerjakan.
              </p>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {tersedia.map((k) => (
                  <li
                    key={k.id}
                    className="group flex flex-col rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-100 dark:bg-card"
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
                      {profil?.jurusan === k.jurusan && (
                        <span className="shrink-0 rounded-full bg-lime-100 px-3 py-1 text-xs font-semibold text-lime-700">
                          Jurusanmu
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <ClipboardList className="h-4 w-4" />
                        {k.jumlah_soal} soal
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />±{" "}
                        {Math.max(1, Math.ceil(k.total_waktu / 60))} menit
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {tanggal(k.created_at)}
                      </span>
                      <OriginButton
                        onClick={() => router.push(`/siswa/kuis/${k.id}`)}
                        className="h-10 rounded-full border-transparent bg-emerald-500 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                        fillClassName="bg-emerald-950 dark:bg-emerald-900"
                      >
                        <Play className="h-4 w-4" />
                        Mulai Kuis
                      </OriginButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* ───────── Riwayat nilai ───────── */}
        {tab === "riwayat" &&
          (riwayat.length === 0 ? (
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
                      {k.benar}/{k.total} benar
                      {k.dikerjakan_at && ` · ${tanggal(k.dikerjakan_at)}`}
                    </p>
                  </div>
                  <span
                    className={cn("text-3xl font-bold", nilaiColor(k.skor ?? 0))}
                  >
                    {k.skor}
                  </span>
                </li>
              ))}
            </ul>
          ))}
      </main>

      {/* Modal profil */}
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