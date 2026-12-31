import type { ReactNode } from "react";

export const tombol = {
  utama: "rounded-lg border-2 border-yellow-400 bg-emerald-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50",
  hijau: "rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50",
  kuning: "rounded-lg bg-yellow-400 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-yellow-300 disabled:opacity-50",
  putih: "rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50",
};

export function HalamanSekolah({ judul, keterangan, kanan, children }: {
  judul: string;
  keterangan?: string;
  kanan?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b-[6px] border-yellow-400 bg-linear-to-r from-emerald-900 to-emerald-600 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-bold uppercase">{judul}</h1>
            {keterangan && <p className="text-sm text-emerald-100">{keterangan}</p>}
          </div>
          {kanan && (
            <div className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm">
              {kanan}
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-7">{children}</main>
    </div>
  );
}

export function Kartu({ judul, aksi, children }: {
  judul?: string;
  aksi?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      {(judul || aksi) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold uppercase text-emerald-900">{judul}</h2>
          {aksi}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
