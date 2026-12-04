"use client";

import { Quote } from "lucide-react";
import { useKonten } from "@/lib/konten";

export default function Sambutan() {
  const { situs } = useKonten();
  const nama = situs.nama_kepsek;
  const paragraf = situs.sambutan
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section id="sambutan" className="scroll-mt-20 border-b-4 border-black bg-white py-20 text-black sm:scroll-mt-24 lg:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-5">
        <div className="relative mx-auto w-full max-w-sm lg:col-span-2">
          <div className="absolute -bottom-4 -right-4 h-full w-full bg-lime-300" />

          <div className="relative aspect-[4/5] overflow-hidden border-4 border-black bg-emerald-500">
            {situs.foto_kepsek ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={situs.foto_kepsek} alt={nama} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm font-black uppercase text-black/70">
                Foto Kepala Sekolah
              </div>
            )}
          </div>

          <div className="absolute -bottom-8 left-1/2 w-[85%] -translate-x-1/2 border-4 border-black bg-black px-5 py-3 text-center text-white">
            <p className="font-black uppercase">{nama}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-lime-300">
              Kepala SMKN Pertanian 1 Sukaraja
            </p>
          </div>
        </div>

        <div className="lg:col-span-3">
          <span className="inline-block bg-black px-4 py-1.5 text-xs font-black uppercase tracking-widest text-lime-300">
            Sambutan Kepala Sekolah
          </span>
          <h2 className="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-6xl">
            Tumbuh Bersama,{" "}
            <span className="inline-block -rotate-1 bg-lime-300 px-2">Berkarya untuk Negeri</span>
          </h2>

          <div className="relative mt-10 border-4 border-black bg-white p-6 shadow-[8px_8px_0_0_#000] sm:p-8">
            <Quote className="absolute -top-5 left-6 h-10 w-10 border-2 border-black bg-lime-300 p-2" />
            <div className="space-y-4 font-medium text-black/85">
              {paragraf.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <p className="font-black text-black">
                Wassalamu&apos;alaikum warahmatullahi wabarakatuh.
              </p>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <div className="h-1 w-14 bg-black" />
            <div>
              <p className="font-black uppercase">{nama}</p>
              <p className="text-sm font-bold text-black/70">Kepala Sekolah</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
