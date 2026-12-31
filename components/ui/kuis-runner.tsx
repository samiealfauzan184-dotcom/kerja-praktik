"use client";

import LoadingAnimasi from "@/components/ui/loading-animasi";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle, CheckCircle2, Clock, Send, TriangleAlert,
} from "lucide-react";
import AntiCurang from "@/components/ui/anti-curang";
import SimpanDraf from "@/components/ui/simpan-draf";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Tipe = "pilihan_ganda" | "multi_pilih" | "benar_salah" | "isian" | "esai";
type Soal = { id: number; tipe: Tipe; pertanyaan: string; pilihan: string[]; poin: number; waktu: number; gambar?: string | null };
type Info = {
  judul: string; jumlah_soal: number; total_poin: number; total_detik: number;
  durasi_menit: number | null; sudah_mulai: boolean;
};
type Profil = { nama: string; kelas: string | null; jurusan: string | null; identitas: string | null };
type Jawaban = Record<string, number[] | string>;
type Hasil = { skor: number; benar: number; total: number; detail: { id: number; benar: boolean | null }[] };
type Fase = "memuat" | "siap" | "kerja" | "kirim" | "gagal" | "selesai" | "galat";

const HURUF = ["A", "B", "C", "D", "E", "F"];
const LABEL: Record<Tipe, string> = {
  pilihan_ganda: "Pilihan Ganda",
  multi_pilih: "Pilih Semua yang Benar",
  benar_salah: "Benar atau Salah",
  isian: "Isian Singkat",
  esai: "Esai",
};

const tombol =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold shadow-md transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
const hijau = cn(tombol, "bg-emerald-600 text-white");
const putih = cn(tombol, "border border-slate-200 bg-white text-slate-800");
const kartu = "rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60";

function format(detik: number) {
  const dua = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(detik / 3600);
  const m = Math.floor((detik % 3600) / 60);
  return (h > 0 ? `${h}:` : "") + `${dua(m)}:${dua(detik % 60)}`;
}

const terisi = (v: number[] | string | undefined) =>
  typeof v === "string" ? v.trim().length > 0 : !!v && v.length > 0;

export default function KuisRunner() {
  const router = useRouter();
  const params = useParams<{ kode: string }>();
  const kode = decodeURIComponent(params.kode ?? "").toUpperCase();

  const [fase, setFase] = useState<Fase>("memuat");
  const [pesan, setPesan] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [kuisId, setKuisId] = useState(0);
  const [soal, setSoal] = useState<Soal[]>([]);
  const [index, setIndex] = useState(0);
  const [jawaban, setJawaban] = useState<Jawaban>({});
  const [ragu, setRagu] = useState<number[]>([]);
  const [batas, setBatas] = useState(0);
  const [sisa, setSisa] = useState(0);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const sudahKirim = useRef(false);
  const kunciSimpan = useRef("");

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const sb = getSupabase();
        const { data } = await sb.auth.getUser();
        if (!data.user) return router.replace("/login");
        const [cek, p] = await Promise.all([
          sb.rpc("cek_kode", { p_kode: kode }),
          sb.from("profiles").select("nama, kelas, jurusan, identitas").eq("id", data.user.id).single(),
        ]);
        if (cek.error) throw new Error(cek.error.message);
        if (batal) return;
        setInfo(cek.data as Info);
        setProfil(p.data as Profil | null);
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

  const mulai = async () => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    setFase("memuat");
    const { data, error } = await getSupabase().rpc("mulai_kuis", { p_kode: kode });
    if (error) {
      setPesan(error.message);
      setFase("galat");
      return;
    }
    const d = data as { kuis_id: number; soal: Soal[]; sisa_detik: number | null };
    const detik = d.sisa_detik ?? d.soal.reduce((a, s) => a + s.waktu, 0);
    sudahKirim.current = false;
    setKuisId(d.kuis_id);
    kunciSimpan.current = `jawaban-${d.kuis_id}-${profil?.identitas ?? profil?.nama}`;
    try {
      setJawaban(JSON.parse(localStorage.getItem(kunciSimpan.current) ?? "{}"));
    } catch {}
    setSoal(d.soal);
    setIndex(0);
    setBatas(Date.now() + detik * 1000);
    setSisa(detik);
    setFase("kerja");
  };

  const kirim = useCallback(
    async (data: Jawaban) => {
      if (sudahKirim.current) return;
      sudahKirim.current = true;
      setKonfirmasi(false);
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
      try { localStorage.removeItem(kunciSimpan.current); } catch {}
      if (document.fullscreenElement) void document.exitFullscreen();
      const h = res as Hasil;
      const urutan = soal.map((s) => s.id);
      h.detail.sort((a, b) => urutan.indexOf(a.id) - urutan.indexOf(b.id));
      setHasil(h);
      setFase("selesai");
    },
    [kuisId, soal]
  );

  useEffect(() => {
    if (fase !== "kerja") return;
    const id = setInterval(() => setSisa(Math.max(0, Math.ceil((batas - Date.now()) / 1000))), 500);
    return () => clearInterval(id);
  }, [fase, batas]);

  useEffect(() => {
    if (!(fase === "kerja" && sisa <= 0)) return;
    const t = setTimeout(() => void kirim(jawaban), 0);
    return () => clearTimeout(t);
  }, [fase, sisa, jawaban, kirim]);

  useEffect(() => {
    if (fase !== "kerja" && fase !== "kirim") return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [fase]);

  useEffect(() => {
    if (fase !== "kerja") return;
    try { localStorage.setItem(kunciSimpan.current, JSON.stringify(jawaban)); } catch {}
  }, [fase, jawaban]);

  const s = soal[index];
  const dijawab = soal.filter((x) => terisi(jawaban[x.id])).length;
  const persen = soal.length ? Math.round((dijawab / soal.length) * 100) : 0;

  const pilih = (i: number) => {
    setJawaban((j) => {
      const lama = (j[s.id] as number[] | undefined) ?? [];
      const baru =
        s.tipe !== "multi_pilih" ? [i]
        : lama.includes(i) ? lama.filter((x) => x !== i)
        : [...lama, i].sort((a, b) => a - b);
      return { ...j, [s.id]: baru };
    });
  };

  const berikutnya = soal
    .map((_, i) => (index + 1 + i) % soal.length)
    .find((i) => i !== index && !terisi(jawaban[soal[i].id]));
  const lewati = () => {
    if (berikutnya !== undefined) setIndex(berikutnya);
  };

  const tandaiRagu = () =>
    setRagu((r) => (r.includes(s.id) ? r.filter((x) => x !== s.id) : [...r, s.id]));

  if (fase !== "kerja" || !s) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <div className={cn(kartu, "w-full max-w-xl p-8 text-center")}>
          {(fase === "memuat" || fase === "kirim") && (
            <LoadingAnimasi kecil teks={fase === "kirim" ? "Mengirim dan menilai jawabanmu..." : "Memuat kuis..."} />
          )}

          {(fase === "galat" || fase === "gagal") && (
            <>
              <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
              <p className="mt-3 font-semibold">{pesan}</p>
              <button
                type="button"
                onClick={() => (fase === "gagal" ? void kirim(jawaban) : router.push("/siswa"))}
                className={cn(hijau, "mt-6")}
              >
                {fase === "gagal" ? "Coba kirim lagi" : "Kembali ke dashboard"}
              </button>
            </>
          )}

          {fase === "siap" && info && (
            <>
              <h1 className="text-2xl font-bold">{info.judul}</h1>
              <p className="mt-2 text-sm text-slate-500">
                {info.jumlah_soal} soal &middot; {info.total_poin} poin &middot;{" "}
                {info.durasi_menit ? `${info.durasi_menit} menit` : format(info.total_detik)}
              </p>
              <ul className="mt-5 list-disc space-y-1 rounded-lg bg-amber-50 py-4 pl-8 pr-4 text-left text-sm text-amber-900">
                <li>Waktu berjalan setelah kamu menekan Mulai.</li>
                <li>Kamu boleh kembali ke soal sebelumnya.</li>
                <li>Kuis hanya bisa dikumpulkan satu kali.</li><li>Keluar halaman 3 kali membuat jawaban otomatis dikumpulkan.</li>
              </ul>
              <div className="mt-6 flex justify-between">
                <button type="button" onClick={() => router.push("/siswa")} className={putih}>Kembali</button>
                <button type="button" onClick={mulai} className={hijau}>
                  {info.sudah_mulai ? "Lanjutkan" : "Mulai"} 
                </button>
              </div>
            </>
          )}

          {fase === "selesai" && hasil && (
            <>
              <p className="text-sm text-slate-500">{hasil.detail.some((d) => d.benar === null) ? "Nilai sementara" : "Nilaimu"}</p>
              <p className="text-6xl font-extrabold text-emerald-600">{hasil.skor}</p>
              <p className="mt-2 text-sm text-slate-500">
                {hasil.benar} dari {hasil.total} soal otomatis dinilai benar
              </p>
              {hasil.detail.some((d) => d.benar === null) && (
                <p className="mt-3 text-xs text-slate-500">Soal esai akan dinilai oleh gurumu. Setelah dinilai, nilai akhirmu muncul di Riwayat Nilai.</p>
              )}
              <button type="button" onClick={() => router.push("/siswa")} className={cn(hijau, "mt-6")}>
                Kembali ke dashboard
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  const isRagu = ragu.includes(s.id);
  const terakhir = index === soal.length - 1;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b-[6px] border-yellow-400 bg-gradient-to-r from-emerald-900 to-emerald-600 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0">
              <h1 className="break-words text-lg font-extrabold uppercase">{info?.judul}</h1>
              <p className="text-sm text-white/80">
                {profil?.jurusan ?? "-"} &middot; Kelas {profil?.kelas ?? "-"}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-64">
            <p className="text-sm">Progres: {dijawab} dari {soal.length} Soal Terjawab ({persen}%)</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30">
              <div className="h-full rounded-full bg-yellow-400 transition-all" style={{ width: `${persen}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 font-bold">
            <Clock className="h-5 w-5" /> Sisa Waktu:
            <span className={cn("tabular-nums", sisa <= 60 ? "text-red-300" : "text-yellow-300")}>
              {format(sisa)}
            </span>
          </div>

          <p className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm hidden sm:block">
            {profil?.nama ?? "Siswa"} &middot; NISN: {profil?.identitas ?? "-"}
          </p>
        </div>
      </header>

      <main className="mx-auto grid grid-cols-1 max-w-7xl items-start gap-6 px-4 py-6 lg:grid-cols-[1fr_320px]">
        <section className={kartu}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-emerald-600 bg-emerald-50 px-3 py-1 font-bold text-emerald-800">
                SOAL {index + 1} DARI {soal.length}
              </span>
              <span className="text-slate-600">{LABEL[s.tipe]}</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{s.poin} Poin</span>
            </div>
            <span className="text-slate-600">
              Status: <b>{isRagu ? "Ragu-ragu" : terisi(jawaban[s.id]) ? "Sudah Dijawab" : "Sedang Dikerjakan"}</b>
            </span>
          </div>

          <div className="p-5">
            <h2 className="whitespace-pre-wrap break-words text-lg font-bold">{index + 1}. {s.pertanyaan}</h2>
            {s.gambar && (
              <img src={s.gambar} alt={`Foto soal ${index + 1}`} className="mt-4 max-h-96 max-w-full rounded-lg border border-slate-200 object-contain" />
            )}

            {s.tipe === "isian" || s.tipe === "esai" ? (
              <textarea
                key={s.id}
                rows={s.tipe === "esai" ? 7 : 2}
                value={(jawaban[s.id] as string | undefined) ?? ""}
                onChange={(e) => setJawaban((j) => ({ ...j, [s.id]: e.target.value }))}
                placeholder="Tulis jawabanmu di sini"
                className="mt-5 w-full rounded-lg border border-slate-200 p-4 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
              />
            ) : (
              <div className="mt-5 space-y-3">
                {s.pilihan.map((opt, i) => {
                  const aktif = ((jawaban[s.id] as number[] | undefined) ?? []).includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => pilih(i)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left text-sm shadow-sm transition",
                        aktif ? "border-emerald-600 bg-emerald-100" : "border-slate-200 bg-white hover:border-emerald-400"
                      )}
                    >
                      <span className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-bold",
                        aktif ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-slate-50"
                      )}>
                        {HURUF[i]}
                      </span>
                      <span className="min-w-0 flex-1 break-words">{opt}</span>
                      {aktif && <CheckCircle2 className="h-5 w-5 text-emerald-700" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 p-5">
            <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className={putih}>
               Sebelumnya
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                aria-pressed={isRagu}
                onClick={tandaiRagu}
                className={cn(tombol, "bg-yellow-400 text-slate-900", isRagu && "ring-2 ring-yellow-700")}
              >
                <TriangleAlert className="h-4 w-4" /> {isRagu ? "Batal Ragu" : "Ragu-ragu"}
              </button>
              <button type="button" onClick={lewati} disabled={berikutnya === undefined} className={putih}>
                Lewati
              </button>
              <button type="button" disabled={terakhir} onClick={() => setIndex(index + 1)} className={hijau}>
                Selanjutnya 
              </button>
            </div>
          </div>
        </section>

        <aside className={kartu}>
          <h2 className="border-b border-slate-200 p-5 font-extrabold text-emerald-900">NAVIGASI SOAL</h2>
          <div className="p-5">
            <div className="grid grid-cols-5 gap-3 lg:grid-cols-4">
              {soal.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`Soal ${i + 1}, ${ragu.includes(x.id) ? "ragu-ragu" : terisi(jawaban[x.id]) ? "sudah dijawab" : "belum dijawab"}`}
                  className={cn(
                    "h-12 rounded-lg border-2 text-lg font-bold",
                    ragu.includes(x.id) ? "border-yellow-400 bg-yellow-400 text-slate-900"
                      : terisi(jawaban[x.id]) ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white",
                    i === index && "ring-2 ring-emerald-900 ring-offset-2"
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
              <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-emerald-600" /> Sudah Dijawab</li>
              <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-yellow-400" /> Ragu-ragu</li>
              <li className="flex items-center gap-2"><span className="h-4 w-4 rounded border border-slate-300" /> Belum Dijawab</li>
            </ul>
          </div>
          <div className="border-t border-slate-200 p-5">
            <button
              type="button"
              onClick={() => setKonfirmasi(true)}
              className={cn(tombol, "w-full border-2 border-yellow-400 bg-emerald-900 text-white")}
            >
              <Send className="h-4 w-4" /> Selesai &amp; Kumpulkan
            </button>
          </div>
        </aside>
      </main>

      <SimpanDraf kuisId={kuisId} jawaban={jawaban} />
      <AntiCurang kuisId={kuisId} kunci={`curang-${kuisId}-${profil?.identitas ?? profil?.nama}`} onBatas={() => void kirim(jawaban)} />
      {konfirmasi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-label="Konfirmasi" className="w-full max-w-sm rounded-xl bg-white p-6">
            <h2 className="text-lg font-bold">Kumpulkan jawaban?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Belum dijawab: {soal.length - dijawab} soal. Ragu-ragu: {ragu.length} soal.
              Jawaban tidak bisa diubah setelah dikumpulkan.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setKonfirmasi(false)} className={putih}>Periksa lagi</button>
              <button type="button" onClick={() => void kirim(jawaban)} className={hijau}>Kumpulkan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}