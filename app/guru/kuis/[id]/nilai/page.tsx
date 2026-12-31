"use client";

import LoadingAnimasi from "@/components/ui/loading-animasi";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import PelanggaranKuis from "@/components/ui/pelanggaran-kuis";

type Soal = { id: number; pertanyaan: string; poin: number };
type Siswa = {
  hasil_id: number;
  nama: string;
  kelas: string | null;
  skor: number;
  dinilai: boolean;
  jawaban: Record<string, unknown>;
  nilai: Record<string, number>;
};
type Data = { judul: string; soal: Soal[]; siswa: Siswa[] };

function KartuSiswa({ s, soal, onSimpan }: { s: Siswa; soal: Soal[]; onSimpan: () => Promise<void> }) {
  const [poin, setPoin] = useState<Record<string, string>>(() =>
    Object.fromEntries(soal.map((q) => [q.id, String(s.nilai[q.id] ?? "")]))
  );
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState("");

  const lengkap = soal.every((q) => {
    const v = poin[q.id];
    return v !== "" && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= q.poin;
  });

  const simpan = async () => {
    setMenyimpan(true);
    setPesan("");
    const { data, error } = await getSupabase().rpc("simpan_nilai_esai", {
      p_hasil_id: s.hasil_id,
      p_nilai: Object.fromEntries(soal.map((q) => [q.id, Number(poin[q.id])])),
    });
    if (error) {
      setPesan(`Gagal menyimpan: ${error.message}`);
    } else {
      setPesan(`Tersimpan. Nilai akhir ${data}.`);
      await onSimpan();
    }
    setMenyimpan(false);
  };

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">
          {s.nama} <span className="text-sm font-normal text-slate-500">{s.kelas}</span>
        </h2>
        <p className="text-sm">
          {s.dinilai ? "Nilai akhir" : "Nilai sementara"}: <strong>{s.skor}</strong>
        </p>
      </div>

      {soal.map((q, i) => (
        <div key={q.id} className="mt-4 border-t border-slate-100 pt-4">
          <p className="whitespace-pre-wrap text-sm font-medium">
            {i + 1}. {q.pertanyaan}
          </p>
          <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm">
            {String(s.jawaban[q.id] ?? "").trim() || "Tidak dijawab"}
          </p>
          <label className="mt-2 flex items-center gap-2 text-sm">
            Poin
            <input
              type="number"
              min={0}
              max={q.poin}
              step={1}
              value={poin[q.id] ?? ""}
              onChange={(e) => setPoin((p) => ({ ...p, [q.id]: e.target.value }))}
              className="h-9 w-20 rounded-lg border border-emerald-200 px-2 outline-none focus:ring-4 focus:ring-emerald-100"
            />
            dari {q.poin}
          </label>
        </div>
      ))}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={simpan}
          disabled={!lengkap || menyimpan}
          className="h-10 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {menyimpan ? "Menyimpan..." : "Simpan nilai"}
        </button>
        <span role="status" className="text-sm text-slate-600">{pesan}</span>
      </div>
    </li>
  );
}

function NilaiEsai() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return router.replace("/login/guru");
    const { data, error } = await supabase.rpc("lihat_esai", { p_kuis_id: Number(id) });
    if (error) return setGalat(error.message);
    setData(data as Data);
  }, [id, router]);

  useEffect(() => {
    const t = setTimeout(() => void muat(), 0);
    return () => clearTimeout(t);
  }, [muat]);

  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-800">
      <div className="mx-auto max-w-3xl">
        <Link href="/guru" className="text-sm font-semibold text-emerald-700 hover:underline">
          Kembali ke dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-bold">Nilai esai{data ? `: ${data.judul}` : ""}</h1>
        <PelanggaranKuis kuisId={Number(id)} />

        {galat && <p role="alert" className="mt-4 text-sm text-red-700">{galat}</p>}
        {!data && !galat && <LoadingAnimasi kecil />}
        {data && data.soal.length === 0 && <p className="mt-4 text-sm">Kuis ini tidak punya soal esai.</p>}
        {data && data.soal.length > 0 && data.siswa.length === 0 && (
          <p className="mt-4 text-sm">Belum ada siswa yang mengerjakan.</p>
        )}

        {data && data.soal.length > 0 && (
          <ul className="mt-5 space-y-4">
            {data.siswa.map((s) => (
              <KartuSiswa key={s.hasil_id} s={s} soal={data.soal} onSimpan={muat} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

export default function NilaiEsaiPage() {
  return (
    <Suspense fallback={<LoadingAnimasi kecil />}>
      <NilaiEsai />
    </Suspense>
  );
}