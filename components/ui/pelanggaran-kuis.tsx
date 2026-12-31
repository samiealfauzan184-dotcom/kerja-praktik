"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Baris = { nama: string; kelas: string | null; jumlah: number; selesai: boolean };

export default function PelanggaranKuis({ kuisId }: { kuisId: number }) {
  const [baris, setBaris] = useState<Baris[] | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    let batal = false;
    getSupabase()
      .rpc("lihat_pelanggaran", { p_kuis_id: kuisId })
      .then(({ data, error }) => {
        if (batal) return;
        if (error) setGalat(error.message);
        else setBaris((data ?? []) as Baris[]);
      });
    return () => {
      batal = true;
    };
  }, [kuisId]);

  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Pelanggaran ujian</h2>
      {galat && <p role="alert" className="mt-2 text-sm text-red-700">{galat}</p>}
      {!baris && !galat && <p className="mt-2 text-sm">Memuat...</p>}
      {baris?.length === 0 && <p className="mt-2 text-sm text-slate-500">Belum ada pelanggaran tercatat.</p>}
      <ul className="mt-2 divide-y divide-slate-100">
        {baris?.map((b, i) => (
          <li key={i} className="flex justify-between gap-3 py-2 text-sm">
            <span>
              {b.nama} <span className="text-slate-500">{b.kelas}</span>
              {!b.selesai && <span className="ml-2 text-amber-700">(belum mengumpulkan)</span>}
            </span>
            <strong className={b.jumlah >= 3 ? "text-red-600" : ""}>{b.jumlah}x</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}