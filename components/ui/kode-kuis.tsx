"use client";

import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw, Timer, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Kode = { kode: string; sampai: string };

function format(detik: number) {
  const m = Math.floor(detik / 60);
  const s = detik % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function KodeKuis({
  judul,
  awal,
  onTutup,
  onPerbarui,
}: {
  judul: string;
  awal: Kode;
  onTutup: () => void;
  /** Kalau diisi, muncul tombol untuk membuka kode lagi / membuat kode baru */
  onPerbarui?: (kodeBaru: boolean) => Promise<Kode | null>;
}) {
  const [data, setData] = useState<Kode>(awal);
  const [now, setNow] = useState(() => Date.now());
  const [disalin, setDisalin] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const sisa = Math.max(
    0,
    Math.floor((new Date(data.sampai).getTime() - now) / 1000)
  );
  const habis = sisa === 0;

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(data.kode);
      setDisalin(true);
      setTimeout(() => setDisalin(false), 1500);
    } catch {
      /* diabaikan: kode tetap terlihat di layar */
    }
  };

  const perbarui = async (kodeBaru: boolean) => {
    if (!onPerbarui) return;
    setSibuk(true);
    const hasil = await onPerbarui(kodeBaru);
    if (hasil) setData(hasil);
    setSibuk(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onTutup}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kode kuis"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 text-center shadow-2xl dark:bg-card"
      >
        <div className="flex items-start justify-between gap-3 text-left">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Kode kuis
            </p>
            <h2 className="truncate text-lg font-bold">{judul}</h2>
          </div>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          className={cn(
            "mt-6 select-all font-mono text-5xl font-extrabold tracking-[0.25em]",
            habis ? "text-muted-foreground line-through" : "text-emerald-600"
          )}
        >
          {data.kode}
        </p>

        <div
          className={cn(
            "mx-auto mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold",
            habis ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
          )}
        >
          <Timer className="h-4 w-4" />
          {habis ? "Kode sudah kedaluwarsa" : `Berlaku ${format(sisa)} lagi`}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Bagikan kode ini ke siswa. Kode hanya bisa dipakai untuk masuk selama 15 menit.
          Siswa yang sudah menekan Mulai tetap bisa menyelesaikan kuisnya.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={salin}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            {disalin ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {disalin ? "Tersalin" : "Salin kode"}
          </button>
          {onPerbarui && (
            <>
              <button
                type="button"
                disabled={sibuk}
                onClick={() => perbarui(false)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 px-5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                Buka 15 menit lagi
              </button>
              <button
                type="button"
                disabled={sibuk}
                onClick={() => perbarui(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 px-5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
              >
                Kode baru
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onTutup}
          className="mt-4 text-sm font-medium text-muted-foreground transition hover:text-emerald-700"
        >
          Selesai
        </button>
      </div>
    </div>
  );
}