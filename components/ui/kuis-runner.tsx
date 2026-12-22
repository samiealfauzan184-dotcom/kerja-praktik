"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Timer,
  XCircle,
} from "lucide-react";
import { OriginButton } from "@/components/ui/origin-button";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Tipe = "pilihan_ganda" | "multi_pilih" | "benar_salah" | "isian" | "esai";

type SoalKerja = {
  id: number;
  tipe: Tipe;
  pertanyaan: string;
  pilihan: string[];
  poin: number;
  waktu: number; // detik
};

type Info = {
  judul: string;
  jumlah_soal: number;
  total_poin: number;
  total_detik: number;
  durasi_menit: number | null;
  sudah_mulai: boolean;
};

type Jawaban = Record<string, number[] | string>;

type Hasil = {
  skor: number;
  benar: number;
  total: number;
  detail: { id: number; benar: boolean | null }[];
};

type Fase = "memuat" | "siap" | "kerja" | "kirim" | "gagal" | "selesai" | "galat";

const HURUF = ["A", "B", "C", "D", "E", "F"];

const LABEL: Record<Tipe, string> = {
  pilihan_ganda: "Pilihan ganda",
  multi_pilih: "Pilih semua yang benar",
  benar_salah: "Benar atau salah",
  isian: "Isian singkat",
  esai: "Esai",
};

const dua = (n: number) => String(n).padStart(2, "0");

function format(detik: number) {
  const h = Math.floor(detik / 3600);
  const m = Math.floor((detik % 3600) / 60);
  const s = detik % 60;
  return h > 0 ? `${h}:${dua(m)}:${dua(s)}` : `${m}:${dua(s)}`;
}

export default function KuisRunner() {
  const router = useRouter();
  const params = useParams<{ kode: string }>();
  const kode = decodeURIComponent(params.kode ?? "").toUpperCase();

  const [fase, setFase] = useState<Fase>("memuat");
  const [pesan, setPesan] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [kuisId, setKuisId] = useState(0);
  const [soal, setSoal] = useState<SoalKerja[]>([]);
  const [index, setIndex] = useState(0);
  const [jawaban, setJawaban] = useState<Jawaban>({});
  const [sisa, setSisa] = useState(0); // per soal
  const [batasTotal, setBatasTotal] = useState<number | null>(null);
  const [sisaTotal, setSisaTotal] = useState<number | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const sudahKirim = useRef(false);

  const soalIni = soal[index];

  // Cek kode (belum memulai waktu)
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getUser();
        if (!data.user) return router.replace("/login");

        const { data: res, error } = await supabase.rpc("cek_kode", { p_kode: kode });
        if (error) throw new Error(error.message);
        if (batal) return;
        setInfo(res as Info);
        setFase("siap");
      } catch (e) {
        if (batal) return;
        setPesan(e instanceof Error ? e.message : "Gagal memuat kuis.");
        setFase("galat");
      }
    })();
    return () => {
      batal = true;
    };
  }, [kode, router]);

  // Tombol Mulai: server mencatat waktu mulai dan mengirim soal tanpa kunci
  const mulai = async () => {
    setFase("memuat");
    const { data, error } = await getSupabase().rpc("mulai_kuis", { p_kode: kode });
    if (error) {
      setPesan(error.message);
      setFase("galat");
      return;
    }
    const d = data as {
      kuis_id: number;
      soal: SoalKerja[];
      sisa_detik: number | null;
    };
    sudahKirim.current = false;
    setKuisId(d.kuis_id);
    setSoal(d.soal);
    setIndex(0);
    setSisa(d.soal[0].waktu);
    setBatasTotal(d.sisa_detik === null ? null : Date.now() + d.sisa_detik * 1000);
    setSisaTotal(d.sisa_detik);
    setFase("kerja");
  };

  const kirim = useCallback(
    async (data: Jawaban) => {
      if (sudahKirim.current) return;
      sudahKirim.current = true;
      setFase("kirim");
      const { data: res, error } = await getSupabase().rpc("kirim_jawaban", {
        p_kuis_id: kuisId,
        p_jawaban: data,
      });
      if (error) {
        sudahKirim.current = false;
        setPesan(error.message);
        setFase("gagal");
        return;
      }
      const h = res as Hasil;
      const urutan = soal.map((s) => s.id);
      h.detail.sort((a, b) => urutan.indexOf(a.id) - urutan.indexOf(b.id));
      setHasil(h);
      setFase("selesai");
    },
    [kuisId, soal]
  );

  const lanjut = useCallback(() => {
    if (index >= soal.length - 1) {
      void kirim(jawaban);
      return;
    }
    const next = index + 1;
    setIndex(next);
    setSisa(soal[next].waktu);
  }, [index, soal, jawaban, kirim]);

  // Hitung mundur per soal
  useEffect(() => {
    if (fase !== "kerja" || !soal[index]) return;
    const batas = Date.now() + soal[index].waktu * 1000;
    const id = setInterval(() => {
      setSisa(Math.max(0, Math.ceil((batas - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(id);
  }, [fase, index, soal]);

  // Waktu soal habis -> otomatis lanjut
  useEffect(() => {
    if (fase === "kerja" && sisa <= 0) lanjut();
  }, [fase, sisa, lanjut]);

  // Hitung mundur total waktu ujian
  useEffect(() => {
    if (fase !== "kerja" || batasTotal === null) return;
    const id = setInterval(() => {
      setSisaTotal(Math.max(0, Math.ceil((batasTotal - Date.now()) / 1000)));
    }, 500);
    return () => clearInterval(id);
  }, [fase, batasTotal]);

  // Waktu ujian habis -> kirim jawaban yang sudah ada
  useEffect(() => {
    if (fase === "kerja" && sisaTotal !== null && sisaTotal <= 0) {
      void kirim(jawaban);
    }
  }, [fase, sisaTotal, jawaban, kirim]);

  // Peringatan jika halaman ditutup saat kuis berjalan
  useEffect(() => {
    if (fase !== "kerja" && fase !== "kirim") return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [fase]);

  const pilih = (i: number) => {
    if (!soalIni) return;
    setJawaban((j) => {
      const sekarang = (j[soalIni.id] as number[] | undefined) ?? [];
      if (soalIni.tipe === "multi_pilih") {
        const next = sekarang.includes(i)
          ? sekarang.filter((x) => x !== i)
          : [...sekarang, i];
        return { ...j, [soalIni.id]: next.sort((a, b) => a - b) };
      }
      return { ...j, [soalIni.id]: [i] };
    });
  };

  const isi = (teks: string) => {
    if (!soalIni) return;
    setJawaban((j) => ({ ...j, [soalIni.id]: teks }));
  };

  const totalPoin = useMemo(() => info?.total_poin ?? 0, [info]);

  const kartu =
    "rounded-[2rem] border border-emerald-100 bg-white/90 p-6 shadow-2xl shadow-emerald-200/60 backdrop-blur sm:p-8 dark:bg-card";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-emerald-50 px-4 py-10 dark:from-emerald-950 dark:via-background dark:to-emerald-950">
      <div
        className="pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgb(16 185 129 / 0.25) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 w-full max-w-2xl">
        {fase === "memuat" && (
          <p className="text-center text-sm text-muted-foreground">Memuat kuis...</p>
        )}

        {fase === "galat" && (
          <div className={cn(kartu, "text-center")}>
            <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
            <p className="mt-3 font-semibold">{pesan}</p>
            <OriginButton
              onClick={() => router.push("/siswa")}
              className="mt-6 h-11 rounded-full px-6 text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke dashboard
            </OriginButton>
          </div>
        )}

        {/* ───────── Pengantar ───────── */}
        {fase === "siap" && info && (
          <div className={kartu}>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Kuis
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{info.judul}</h1>

            <dl className="mt-6 grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-xl bg-emerald-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Soal</dt>
                <dd className="text-lg font-bold">{info.jumlah_soal}</dd>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Total poin</dt>
                <dd className="text-lg font-bold">{totalPoin}</dd>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Batas waktu</dt>
                <dd className="text-lg font-bold">
                  {info.durasi_menit ? `${info.durasi_menit} mnt` : "Tanpa batas"}
                </dd>
              </div>
            </dl>

            <ul className="mt-6 space-y-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              {info.durasi_menit && (
                <li>
                  • Waktu {info.durasi_menit} menit mulai berjalan saat kamu menekan
                  Mulai. Setelah habis, jawabanmu otomatis dikirim.
                </li>
              )}
              <li>• Setiap soal punya batas waktu sendiri.</li>
              <li>• Soal tidak bisa diulang atau dikembalikan.</li>
              <li>• Kuis hanya bisa dikerjakan satu kali.</li>
            </ul>

            <div className="mt-6 flex justify-between gap-3">
              <button
                type="button"
                onClick={() => router.push("/siswa")}
                className="h-11 rounded-full px-5 text-sm font-medium text-muted-foreground transition hover:bg-emerald-50"
              >
                Kembali
              </button>
              <OriginButton
                onClick={mulai}
                className="h-11 rounded-full border-transparent bg-emerald-500 px-8 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                fillClassName="bg-emerald-950 dark:bg-emerald-900"
              >
                {info.sudah_mulai ? "Lanjutkan" : "Mulai"}
                <ArrowRight className="h-4 w-4" />
              </OriginButton>
            </div>
          </div>
        )}

        {/* ───────── Mengerjakan ───────── */}
        {fase === "kerja" && soalIni && (
          <div className={kartu}>
            {sisaTotal !== null && (
              <div
                className={cn(
                  "mb-4 flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold tabular-nums",
                  sisaTotal <= 60
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-700"
                )}
              >
                <Timer className="h-4 w-4" />
                Sisa waktu ujian {format(sisaTotal)}
              </div>
            )}

            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="rounded-full bg-emerald-500 px-3 py-1 text-white">
                {LABEL[soalIni.tipe]}
              </span>
              <span className="text-muted-foreground">
                Soal {index + 1} dari {soal.length} · {soalIni.poin} poin
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-emerald-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-400 transition-all duration-500"
                style={{ width: `${(index / soal.length) * 100}%` }}
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span
                className={cn(
                  "inline-flex w-20 items-center gap-1.5 text-sm font-bold tabular-nums",
                  sisa <= 5 ? "text-red-600" : "text-emerald-700"
                )}
              >
                <Clock className="h-4 w-4" />
                {format(sisa)}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-emerald-100">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300 ease-linear",
                    sisa <= 5 ? "bg-red-500" : "bg-emerald-500"
                  )}
                  style={{ width: `${(sisa / soalIni.waktu) * 100}%` }}
                />
              </div>
            </div>

            <h2 className="mt-6 whitespace-pre-wrap text-lg font-semibold leading-snug">
              {soalIni.pertanyaan}
            </h2>

            <div className="mt-5">
              {(soalIni.tipe === "pilihan_ganda" ||
                soalIni.tipe === "multi_pilih" ||
                soalIni.tipe === "benar_salah") && (
                <div className="space-y-3">
                  {soalIni.pilihan.map((opt, i) => {
                    const dipilih = (
                      (jawaban[soalIni.id] as number[] | undefined) ?? []
                    ).includes(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => pilih(i)}
                        aria-pressed={dipilih}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                          dipilih
                            ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                            : "border-emerald-100 bg-white hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50 hover:shadow-md dark:bg-background"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold",
                            soalIni.tipe === "multi_pilih" ? "rounded-lg" : "rounded-full",
                            dipilih
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-100 text-emerald-700"
                          )}
                        >
                          {soalIni.tipe === "benar_salah" ? i + 1 : HURUF[i]}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {dipilih && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                      </button>
                    );
                  })}
                  {soalIni.tipe === "multi_pilih" && (
                    <p className="text-xs text-muted-foreground">
                      Boleh memilih lebih dari satu jawaban.
                    </p>
                  )}
                </div>
              )}

              {soalIni.tipe === "isian" && (
                <input
                  autoFocus
                  value={(jawaban[soalIni.id] as string | undefined) ?? ""}
                  onChange={(e) => isi(e.target.value)}
                  placeholder="Ketik jawabanmu"
                  className="h-12 w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                />
              )}

              {soalIni.tipe === "esai" && (
                <textarea
                  autoFocus
                  rows={6}
                  value={(jawaban[soalIni.id] as string | undefined) ?? ""}
                  onChange={(e) => isi(e.target.value)}
                  placeholder="Tulis jawabanmu di sini"
                  className="w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                />
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <OriginButton
                onClick={lanjut}
                className="h-11 rounded-full border-transparent bg-emerald-500 px-7 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                fillClassName="bg-emerald-950 dark:bg-emerald-900"
              >
                {index === soal.length - 1 ? "Selesai & Kirim" : "Lanjut"}
                <ArrowRight className="h-4 w-4" />
              </OriginButton>
            </div>
          </div>
        )}

        {fase === "kirim" && (
          <div className={cn(kartu, "text-center")}>
            <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
            <p className="mt-4 text-sm font-medium">Mengirim dan menilai jawabanmu...</p>
          </div>
        )}

        {fase === "gagal" && (
          <div className={cn(kartu, "text-center")}>
            <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
            <p className="mt-3 font-semibold">Jawabanmu belum terkirim</p>
            <p className="mt-1 text-sm text-muted-foreground">{pesan}</p>
            <OriginButton
              onClick={() => void kirim(jawaban)}
              className="mt-6 h-11 rounded-full border-transparent bg-emerald-500 px-6 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
              fillClassName="bg-emerald-950 dark:bg-emerald-900"
            >
              Coba kirim lagi
            </OriginButton>
          </div>
        )}

        {/* ───────── Hasil ───────── */}
        {fase === "selesai" && hasil && (
          <div className={cn(kartu, "text-center")}>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-lime-400 text-white shadow-lg">
              <Award className="h-10 w-10" />
            </div>
            <p className="mt-5 text-sm text-muted-foreground">Nilaimu</p>
            <p className="text-6xl font-extrabold tracking-tight text-emerald-600">
              {hasil.skor}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {hasil.benar} dari {hasil.total} soal otomatis dinilai benar
            </p>

            <ul className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-8">
              {hasil.detail.map((d, i) => (
                <li
                  key={d.id}
                  title={
                    d.benar === null
                      ? "Menunggu penilaian guru"
                      : d.benar
                        ? "Benar"
                        : "Salah"
                  }
                  className={cn(
                    "flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-bold",
                    d.benar === null
                      ? "bg-slate-100 text-slate-600"
                      : d.benar
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-50 text-red-600"
                  )}
                >
                  {i + 1}
                  {d.benar === null ? (
                    <Clock className="h-3 w-3" />
                  ) : d.benar ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                </li>
              ))}
            </ul>

            {hasil.detail.some((d) => d.benar === null) && (
              <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Soal esai (ikon jam) akan dinilai oleh gurumu dan belum dihitung
                dalam nilai ini.
              </p>
            )}

            <OriginButton
              onClick={() => router.push("/siswa")}
              className="mt-8 h-11 rounded-full border-transparent bg-emerald-500 px-8 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
              fillClassName="bg-emerald-950 dark:bg-emerald-900"
            >
              Kembali ke dashboard
            </OriginButton>
          </div>
        )}
      </div>
    </main>
  );
}