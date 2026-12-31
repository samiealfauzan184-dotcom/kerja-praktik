"use client";

import LoadingAnimasi from "@/components/ui/loading-animasi";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlignLeft,
  CheckCheck,
  CircleDot,
  Copy,
  PenLine,
  Plus,
  Save,
  Settings,
  Sparkles,
  ToggleLeft,
  Trash2,
  X,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import ImporKuis, { type SoalImpor } from "@/components/ui/impor-kuis"; 
import KodeKuis from "@/components/ui/kode-kuis"; import FotoSoal from "@/components/ui/foto-soal";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const JURUSAN = ["APHP", "TKJ", "TITL", "APAT", "ATPH"] as const;
type Jurusan = (typeof JURUSAN)[number];

const TIPE = {
  pilihan_ganda: { label: "Pilihan ganda", desc: "Satu jawaban benar", icon: CircleDot },
  multi_pilih: { label: "Multi-pilih", desc: "Lebih dari satu jawaban benar", icon: CheckCheck },
  benar_salah: { label: "Benar atau salah", desc: "Siswa menilai sebuah pernyataan", icon: ToggleLeft },
  isian: { label: "Isi bagian yang kosong", desc: "Siswa mengetik jawaban singkat", icon: PenLine },
  esai: { label: "Esai", desc: "Dinilai manual oleh guru", icon: AlignLeft },
} as const;
type Tipe = keyof typeof TIPE;

const GRUP: { judul: string; tipe: Tipe[] }[] = [
  { judul: "Pilihan", tipe: ["pilihan_ganda", "multi_pilih", "benar_salah"] },
  { judul: "Jawaban tertulis", tipe: ["isian", "esai"] },
];

type Soal = {
  uid: string; id?: number;
  tipe: Tipe;
  pertanyaan: string;
  pilihan: string[];
  kunci: number[];
  isian: string; gambar?: string | null;
  poin: number;
};

const HURUF = ["A", "B", "C", "D", "E", "F"];
const punyaPilihan = (t: Tipe) => t === "pilihan_ganda" || t === "multi_pilih";

function soalBaru(tipe: Tipe): Soal {
  return {
    uid: crypto.randomUUID(),
    tipe,
    pertanyaan: "",
    pilihan: punyaPilihan(tipe)
      ? ["", "", "", ""]
      : tipe === "benar_salah"
        ? ["Benar", "Salah"]
        : [],
    kunci: [],
    isian: "",
    poin: 10,
  };
}

function cekSoal(s: Soal): string | null {
  if (!s.pertanyaan.trim()) return "Pertanyaan wajib diisi.";
  if (punyaPilihan(s.tipe)) {
    if (s.pilihan.some((p) => !p.trim()))
      return "Semua pilihan harus diisi (hapus pilihan yang tidak dipakai).";
    if (s.kunci.length === 0) return "Tandai minimal satu jawaban yang benar.";
  }
  if (s.tipe === "benar_salah" && s.kunci.length !== 1)
    return "Pilih jawaban yang benar: Benar atau Salah.";
  if (s.tipe === "isian" && !s.isian.split(";").some((x) => x.trim()))
    return "Isi minimal satu jawaban yang benar.";
  return null;
}

/* Pratinjau kecil tiap jenis soal (muncul saat kursor diarahkan) */
function Pratinjau({ tipe }: { tipe: Tipe }) {
  const opsi = (teks: string, benar = false) => (
    <div
      key={teks}
      className={cn(
        "rounded-lg border px-3 py-2 text-xs font-medium",
        benar
          ? "border-emerald-500 bg-emerald-50 text-emerald-800"
          : "border-emerald-100 bg-white text-muted-foreground"
      )}
    >
      {teks}
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white">
        {tipe === "isian"
          ? "Perangkat penghubung komputer dalam LAN disebut ___"
          : tipe === "esai"
            ? "Jelaskan fungsi switch dalam jaringan."
            : tipe === "benar_salah"
              ? "IPv4 terdiri dari 32 bit."
              : "Perangkat penghubung komputer dalam LAN?"}
      </div>
      {tipe === "pilihan_ganda" && (
        <div className="grid grid-cols-2 gap-2">
          {[opsi("Router"), opsi("Switch", true), opsi("Printer"), opsi("Monitor")]}
        </div>
      )}
      {tipe === "multi_pilih" && (
        <div className="grid grid-cols-2 gap-2">
          {[opsi("Switch", true), opsi("Hub", true), opsi("Printer"), opsi("Monitor")]}
        </div>
      )}
      {tipe === "benar_salah" && (
        <div className="grid grid-cols-2 gap-2">{[opsi("Benar", true), opsi("Salah")]}</div>
      )}
      {tipe === "isian" && (
        <div className="rounded-lg border border-dashed border-emerald-300 bg-white px-3 py-3 text-xs text-muted-foreground">
          Siswa mengetik jawaban di sini...
        </div>
      )}
      {tipe === "esai" && (
        <div className="h-24 rounded-lg border border-dashed border-emerald-300 bg-white px-3 py-3 text-xs text-muted-foreground">
          Siswa menulis jawaban panjang, guru yang menilai...
        </div>
      )}
    </div>
  );
}

export default function KuisBuilder({ kuisId }: { kuisId?: number }) {
  const [terkunci, setTerkunci] = useState(false);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [judul, setJudul] = useState("");
  const [jurusan, setJurusan] = useState<Jurusan>("TKJ");
  const [soal, setSoal] = useState<Soal[]>([]);
  const [aktif, setAktif] = useState<string | null>(null);
  const [hover, setHover] = useState<Tipe>("pilihan_ganda");
  const [pengaturan, setPengaturan] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [impor, setImpor] = useState(false);
  const [durasi, setDurasi] = useState<number | null>(60); // menit
  const [kodeBaru, setKodeBaru] = useState<{ kode: string; sampai: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getUser();
        if (!data.user) return router.replace("/login/guru");
        const { data: profil } = await supabase
          .from("profiles")
          .select("peran")
          .eq("id", data.user.id)
          .single();
        if (profil?.peran !== "guru") return router.replace("/login/guru");
        if (kuisId) {
          const [k, q, p, h] = await Promise.all([
            supabase.from("kuis").select("judul, jurusan, durasi_menit").eq("id", kuisId).single(),
            supabase.from("soal").select("id, tipe, pertanyaan, pilihan, kunci, poin, gambar").eq("kuis_id", kuisId).order("urutan").order("id"),
            supabase.from("percobaan").select("kuis_id", { count: "exact", head: true }).eq("kuis_id", kuisId),
            supabase.from("hasil").select("kuis_id", { count: "exact", head: true }).eq("kuis_id", kuisId),
          ]);
          if (k.error || q.error) {
            window.alert("Gagal memuat kuis.");
            return router.replace("/guru");
          }
          setJudul(k.data.judul);
          setJurusan(k.data.jurusan as Jurusan);
          setDurasi(k.data.durasi_menit ?? 60);
          setSoal(
            q.data.map((s) => ({
              uid: crypto.randomUUID(),
              id: s.id,
              tipe: s.tipe as Tipe,
              pertanyaan: s.pertanyaan,
              pilihan: s.pilihan as string[],
              kunci: s.tipe === "isian" ? [] : (s.kunci as number[]),
              isian: s.tipe === "isian" ? (s.kunci as string[]).join("; ") : "",
              poin: s.poin,
              gambar: s.gambar,
            }))
          );
          setTerkunci((p.count ?? 0) + (h.count ?? 0) > 0);
        }
        setReady(true);
      } catch {
        router.replace("/login/guru");
      }
    })();
  }, [router, kuisId]);

  const soalAktif = soal.find((s) => s.uid === aktif);

  const ubah = (patch: Partial<Soal>) => {
    setError("");
    setSoal((list) => list.map((s) => (s.uid === aktif ? { ...s, ...patch } : s)));
  };

  const pilihTipe = (tipe: Tipe) => {
    const s = soalBaru(tipe);
    setSoal((list) => [...list, s]);
    setAktif(s.uid);
    setError("");
  };

  const hapusSoal = (uid: string) => {
    setSoal((list) => list.filter((s) => s.uid !== uid));
    if (aktif === uid) setAktif(null);
  };

  const duplikat = (uid: string) => {
    const i = soal.findIndex((s) => s.uid === uid);
    if (i < 0) return;
    const salin: Soal = {
      ...soal[i], id: undefined,
      uid: crypto.randomUUID(),
      pilihan: [...soal[i].pilihan],
      kunci: [...soal[i].kunci],
    };
    const baru = [...soal];
    baru.splice(i + 1, 0, salin);
    setSoal(baru);
    setAktif(salin.uid);
  };

  const setKunci = (i: number) => {
    if (!soalAktif) return;
    if (soalAktif.tipe === "multi_pilih") {
      ubah({
        kunci: soalAktif.kunci.includes(i)
          ? soalAktif.kunci.filter((k) => k !== i)
          : [...soalAktif.kunci, i],
      });
    } else {
      ubah({ kunci: [i] });
    }
  };

  const hapusPilihan = (i: number) => {
    if (!soalAktif) return;
    ubah({
      pilihan: soalAktif.pilihan.filter((_, n) => n !== i),
      kunci: soalAktif.kunci.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k)),
    });
  };
    const terapkanImpor = (hasil: { judul: string; soal: SoalImpor[] }) => {
    const baru: Soal[] = hasil.soal.map((s) => ({
      ...s,
      uid: crypto.randomUUID(),
    }));
    setSoal((list) => [...list, ...baru]);
    setAktif(baru[0]?.uid ?? null);
    if (!judul.trim() && hasil.judul) setJudul(hasil.judul);
    setError("");
    setImpor(false);
  };

  const simpan = async () => {
    if (!judul.trim()) {
      setPengaturan(true);
      return setError("Judul kuis wajib diisi.");
    }
    if (!durasi) {
      setPengaturan(true);
      return setError("Waktu ujian wajib diisi.");
    }
    for (let i = 0; i < soal.length; i++) {
      const msg = cekSoal(soal[i]);
      if (msg) {
        setAktif(soal[i].uid);
        return setError(`Soal ${i + 1}: ${msg}`);
      }
    }

    setSaving(true);
    setError("");
    const supabase = getSupabase();

        if (kuisId) {
      const { error: gagal } = await supabase.rpc("ubah_kuis", {
        p_kuis_id: kuisId,
        p_judul: judul.trim(),
        p_jurusan: jurusan,
        p_durasi: durasi,
        p_soal: soal.map((s) => ({
          id: s.id ?? null,
          tipe: s.tipe,
          pertanyaan: s.pertanyaan.trim(),
          pilihan: s.pilihan.map((p) => p.trim()),
          kunci:
            s.tipe === "isian"
              ? s.isian.split(";").map((x) => x.trim()).filter(Boolean)
              : s.tipe === "esai"
                ? []
                : [...s.kunci].sort((a, b) => a - b),
          poin: s.poin,
          gambar: s.gambar ?? null,
        })),
      });
      setSaving(false);
      if (gagal) return setError(`Gagal menyimpan: ${gagal.message}`);
      return router.push("/guru");
    }

    const { data: kuis, error: e1 } = await supabase
      .from("kuis")
      .insert({
        judul: judul.trim(),
        jurusan,
        status: "Aktif",
        durasi_menit: durasi,
      })
      .select("id, kode, kode_berlaku_sampai")
      .single();
    if (e1 || !kuis) {
      setSaving(false);
      return setError("Gagal menyimpan kuis. Coba lagi.");
    }

    const rows = soal.map((s, i) => ({
      kuis_id: kuis.id,
      urutan: i,
      tipe: s.tipe,
      pertanyaan: s.pertanyaan.trim(),
      pilihan: s.pilihan.map((p) => p.trim()),
      kunci:
        s.tipe === "isian"
          ? s.isian.split(";").map((x) => x.trim()).filter(Boolean)
          : s.tipe === "esai"
            ? []
            : [...s.kunci].sort((a, b) => a - b),
      poin: s.poin, gambar: s.gambar ?? null,
    }));

    const { error: e2 } = await supabase.from("soal").insert(rows);
    if (e2) {
      await supabase.from("kuis").delete().eq("id", kuis.id);
      setSaving(false);
      return setError("Gagal menyimpan soal. Coba lagi.");
    }
    setSaving(false);
    setKodeBaru({ kode: kuis.kode, sampai: kuis.kode_berlaku_sampai });
  };

  if (!ready) {
    return (
      <LoadingAnimasi />
    );
  }

  const field =
    "w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100";

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/40 dark:from-emerald-950/30 dark:via-background dark:to-background">
      {/* Bar atas */}
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/85 backdrop-blur dark:bg-background/80">
        <div className="flex flex-wrap items-center gap-2 px-3 py-3 sm:gap-3 sm:px-8">
          <button
            type="button"
            onClick={() => router.push("/guru")}
            aria-label="Kembali ke dashboard"
            className="flex h-10 px-4 text-sm font-semibold shrink-0 items-center justify-center rounded-xl border border-emerald-200 text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
          >Kembali</button>

          <button
            type="button"
            onClick={() => setPengaturan(true)}
            className="h-10 min-w-0 max-w-[40%] truncate rounded-xl border border-emerald-200 bg-white px-4 text-sm font-semibold transition hover:border-emerald-400 sm:max-w-xs"
          >
            {judul.trim() || "Kuis belum berjudul"}
          </button>

            <button
              type="button"
              onClick={() => setImpor(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Impor dari file</span>
            </button>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPengaturan(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>
            {soal.length === 0 && (
              <span className="hidden rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800 lg:inline">
                Tambahkan setidaknya satu pertanyaan
              </span>
            )}
            <OriginButton
              onClick={simpan}
              loading={saving}
              disabled={soal.length === 0}
              className="h-10 rounded-xl border-transparent bg-emerald-500 px-6 text-sm font-semibold text-white disabled:opacity-50 dark:bg-emerald-500 dark:text-white"
              fillClassName="bg-emerald-950 dark:bg-emerald-900"
            >
              <Save className="h-4 w-4" />
              {saving ? "Menyimpan..." : "Simpan"}
            </OriginButton>
          </div>
        </div>
      </header>

      <div className="mx-auto grid grid-cols-1 w-full max-w-6xl flex-1 gap-6 p-4 sm:p-8 lg:grid-cols-[260px_1fr]">
        {/* Daftar soal */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-3 text-sm font-semibold">Daftar soal ({soal.length})</h2>
          {soal.length === 0 && (
            <p className="rounded-xl border border-dashed border-emerald-200 p-4 text-center text-xs text-muted-foreground">
              Belum ada soal. Pilih jenis soal di sebelah untuk mulai.
            </p>
          )}
          <ol className="space-y-2">
            {soal.map((s, i) => {
              const Icon = TIPE[s.tipe].icon;
              const sedangAktif = aktif === s.uid;
              return (
                <li
                  key={s.uid}
                  className={cn(
                    "group flex items-center gap-1 rounded-xl border pr-1 transition",
                    sedangAktif
                      ? "border-emerald-400 bg-emerald-500 text-white shadow-md shadow-emerald-200"
                      : "border-emerald-100 bg-white hover:border-emerald-300 dark:bg-card"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setAktif(s.uid)}
                    aria-current={sedangAktif ? "true" : undefined}
                    className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left text-sm"
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                        sedangAktif ? "bg-white/25" : "bg-emerald-100 text-emerald-700"
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 text-[11px] opacity-80">
                        <Icon className="h-3 w-3" />
                        {TIPE[s.tipe].label}
                      </span>
                      <span className="block truncate font-medium">
                        {s.pertanyaan.trim() || "Belum ada pertanyaan"}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => duplikat(s.uid)}
                    aria-label={`Duplikat soal ${i + 1}`}
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition",
                      sedangAktif
                        ? "text-white/80 hover:bg-white/20"
                        : "text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
                    )}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => hapusSoal(s.uid)}
                    aria-label={`Hapus soal ${i + 1}`}
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition",
                      sedangAktif
                        ? "text-white/80 hover:bg-white/20"
                        : "text-muted-foreground hover:bg-red-50 hover:text-red-600"
                    )}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => setAktif(null)}
            className={cn(
              "mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2.5 text-sm font-semibold transition",
              aktif === null
                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            )}
          >
            <Plus className="h-4 w-4" />
            Tambah soal
          </button>
        </aside>

        {/* Area utama */}
        <section className="min-w-0 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-8 dark:bg-card">
          {terkunci && (
            <p className="mb-5 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              Sudah ada siswa yang mengerjakan. Hanya judul, jurusan, waktu, teks soal, teks pilihan, dan foto yang bisa diubah.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          {!soalAktif ? (
            /* Pilih jenis soal + pratinjau */
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Jenis soal</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Arahkan kursor ke salah satu jenis untuk melihat pratinjau.
              </p>

              <div className="mt-6 grid gap-8 md:grid-cols-[1fr_1fr]">
                <div className="space-y-6">
                  {GRUP.map((g) => (
                    <div key={g.judul}>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
                        {g.judul}
                      </h3>
                      <ul className="space-y-2">
                        {g.tipe.map((t) => {
                          const Icon = TIPE[t].icon;
                          return (
                            <li key={t}>
                              <button
                                type="button"
                                onClick={() => pilihTipe(t)}
                                onMouseEnter={() => setHover(t)}
                                onFocus={() => setHover(t)}
                                className={cn(
                                  "group flex w-full items-center gap-4 rounded-2xl border p-3 text-left transition",
                                  hover === t
                                    ? "border-emerald-400 bg-emerald-50 shadow-md shadow-emerald-100"
                                    : "border-emerald-100"
                                )}
                              >
                                <span
                                  className={cn(
                                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition",
                                    hover === t
                                      ? "bg-emerald-500 text-white"
                                      : "bg-emerald-100 text-emerald-600"
                                  )}
                                >
                                  <Icon className="h-5 w-5" />
                                </span>
                                <span>
                                  <span className="block font-semibold">{TIPE[t].label}</span>
                                  <span className="block text-xs text-muted-foreground">
                                    {TIPE[t].desc}
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="hidden rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5 md:block">
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-600">
                    Pratinjau: {TIPE[hover].label}
                  </p>
                  <Pratinjau tipe={hover} />
                </div>
              </div>
            </div>
          ) : (
            /* Editor soal */
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
                {(() => {
                  const Icon = TIPE[soalAktif.tipe].icon;
                  return <Icon className="h-4 w-4" />;
                })()}
                {TIPE[soalAktif.tipe].label}
              </div>

              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Pertanyaan</span>
                <textarea
                  value={soalAktif.pertanyaan}
                  onChange={(e) => ubah({ pertanyaan: e.target.value })}
                  rows={3}
                  placeholder="Tulis pertanyaanmu di sini"
                  className={cn(field, "py-2.5")}
                />
              </label>

              <FotoSoal key={soalAktif.uid} url={soalAktif.gambar ?? null} onUbah={(gambar) => ubah({ gambar })} />
              {punyaPilihan(soalAktif.tipe) && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">
                    Pilihan jawaban{" "}
                    <span className="font-normal text-muted-foreground">
                      (klik huruf untuk menandai jawaban benar)
                    </span>
                  </p>
                  <ul className="space-y-2">
                    {soalAktif.pilihan.map((p, i) => {
                      const benar = soalAktif.kunci.includes(i);
                      return (
                        <li key={i} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setKunci(i)}
                            aria-pressed={benar}
                            aria-label={`Jawaban benar: ${HURUF[i]}`}
                            className={cn(
                              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition",
                              benar
                                ? "bg-emerald-500 text-white shadow-md shadow-emerald-200"
                                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                            )}
                          >
                            {HURUF[i]}
                          </button>
                          <input
                            value={p}
                            onChange={(e) =>
                              ubah({
                                pilihan: soalAktif.pilihan.map((x, n) =>
                                  n === i ? e.target.value : x
                                ),
                              })
                            }
                            placeholder={`Pilihan ${HURUF[i]}`}
                            className={cn(field, "h-11")}
                          />
                          {soalAktif.pilihan.length > 2 && (
                            <button
                              type="button"
                              onClick={() => hapusPilihan(i)}
                              aria-label={`Hapus pilihan ${HURUF[i]}`}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {soalAktif.pilihan.length < 6 && (
                    <button
                      type="button"
                      onClick={() => ubah({ pilihan: [...soalAktif.pilihan, ""] })}
                      className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 px-4 py-1.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Tambah pilihan
                    </button>
                  )}
                </div>
              )}

              {soalAktif.tipe === "benar_salah" && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">Jawaban yang benar</p>
                  <div className="grid grid-cols-2 gap-3">
                    {soalAktif.pilihan.map((p, i) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => ubah({ kunci: [i] })}
                        aria-pressed={soalAktif.kunci[0] === i}
                        className={cn(
                          "h-16 rounded-2xl border-2 text-lg font-bold transition",
                          soalAktif.kunci[0] === i
                            ? "border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-200"
                            : "border-emerald-100 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {soalAktif.tipe === "isian" && (
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium">Jawaban yang diterima</span>
                  <input
                    value={soalAktif.isian}
                    onChange={(e) => ubah({ isian: e.target.value })}
                    placeholder="Contoh: Switch; Network Switch"
                    className={cn(field, "h-11")}
                  />
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Pisahkan dengan titik koma (;) jika ada lebih dari satu jawaban yang dianggap benar.
                  </span>
                </label>
              )}

              {soalAktif.tipe === "esai" && (
                <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  Soal esai tidak punya kunci jawaban. Siswa mengetik jawaban panjang dan
                  kamu yang menilainya.
                </p>
              )}

              <div className="grid gap-4 border-t border-emerald-100 pt-5 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium">Poin</span>
                  <select
                    value={soalAktif.poin}
                    onChange={(e) => ubah({ poin: Number(e.target.value) })}
                    className={cn(field, "h-11")}
                  >
                    {[5, 10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n} poin
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </section>
              {impor && (
        <ImporKuis onTutup={() => setImpor(false)} onSelesai={terapkanImpor} />
      )}
      </div>
            {kodeBaru && (
        <KodeKuis
          judul={judul.trim()}
          awal={kodeBaru}
          onTutup={() => router.push("/guru")}
        />
      )}

      {/* Jendela Pengaturan */}
      {pengaturan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPengaturan(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pengaturan kuis"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl dark:bg-card"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Pengaturan kuis</h2>
              <button
                type="button"
                onClick={() => setPengaturan(false)}
                aria-label="Tutup"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-5 block text-sm">
              <span className="mb-1.5 block font-medium">Judul kuis</span>
              <input
                autoFocus
                value={judul}
                onChange={(e) => {
                  setJudul(e.target.value);
                  setError("");
                }}
                placeholder="Contoh: Dasar Jaringan Komputer"
                className={cn(field, "h-11")}
              />
            </label>

            <div className="mt-4 text-sm">
              <span className="mb-1.5 block font-medium">Jurusan</span>
              <div className="flex flex-wrap gap-2">
                {JURUSAN.map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJurusan(j)}
                    aria-pressed={jurusan === j}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-medium transition",
                      jurusan === j
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                    )}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>
              <div className="mt-4 text-sm">
              <span className="mb-1.5 block font-medium">Batas waktu ujian</span>
              <div className="flex flex-wrap gap-2">
                {[30, 45, 60, 90, 120].map((m) => (
                  <button
                    key={m ?? "tanpa"}
                    type="button"
                    onClick={() => setDurasi(m)}
                    aria-pressed={durasi === m}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-medium transition",
                      durasi === m
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                    )}
                  >
                    {m === null ? "Tanpa batas" : `${m} menit`}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={600}
                value={durasi ?? ""}
                onChange={(e) =>
                  setDurasi(
                    e.target.value === ""
                      ? null
                      : Math.min(600, Math.max(1, Math.round(Number(e.target.value))))
                  )
                }
                placeholder="Atau ketik menit lain"
                className={cn(field, "mt-2 h-11")}
              />
              <span className="mt-1 block text-xs text-muted-foreground">
                Waktu dihitung per siswa sejak menekan Mulai. Setelah habis, jawaban
                otomatis dikirim dan kuis tidak bisa diakses lagi.
              </span>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setPengaturan(false)}
                className="h-10 rounded-full bg-emerald-500 px-6 text-sm font-semibold text-white transition hover:bg-emerald-600"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
