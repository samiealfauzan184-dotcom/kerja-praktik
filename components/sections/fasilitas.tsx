"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Monitor, Pause, Play } from "lucide-react";
import { IKON, useKonten } from "@/lib/konten";

const AUTOPLAY_MS = 4500;

export default function Fasilitas() {
  const { fasilitas: daftar } = useKonten();
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const total = daftar.length;

  const scrollToIndex = useCallback((index: number) => {
    const track = trackRef.current;
    const el = track?.children[index] as HTMLElement | undefined;
    if (!track || !el) return;
    track.scrollTo({ left: el.offsetLeft, behavior: "smooth" });
  }, []);

  const next = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    scrollToIndex(atEnd ? 0 : Math.min(active + 1, total - 1));
  }, [active, scrollToIndex, total]);

  const prev = useCallback(() => {
    scrollToIndex(active === 0 ? total - 1 : active - 1);
  }, [active, scrollToIndex, total]);

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    if (atEnd) {
      setActive(total - 1);
      return;
    }
    let nearest = 0;
    let min = Infinity;
    Array.from(track.children).forEach((child, i) => {
      const d = Math.abs((child as HTMLElement).offsetLeft - track.scrollLeft);
      if (d < min) {
        min = d;
        nearest = i;
      }
    });
    setActive(nearest);
  }, [total]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing || hovered || reducedMotion || total === 0) return;
    const id = setTimeout(next, AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [playing, hovered, reducedMotion, active, next, total]);

  const autoplayOn = playing && !hovered && !reducedMotion;

  if (total === 0) return null;

  const kontrol =
    "flex h-12 w-12 touch-manipulation items-center justify-center border-2 border-black shadow-[3px_3px_0_0_#000] transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";

  return (
    <section
      id="fasilitas"
      className="relative scroll-mt-20 overflow-hidden border-b-4 border-black bg-lime-300 py-20 text-black sm:scroll-mt-24 lg:py-28"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-end md:justify-between md:text-left">
          <div className="max-w-2xl">
            <span className="inline-block bg-black px-4 py-1.5 text-xs font-black uppercase tracking-widest text-lime-300">
              Fasilitas Sekolah
            </span>
            <h2 className="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-6xl">
              Lingkungan Belajar yang{" "}
              <span className="inline-block -rotate-1 bg-black px-2 text-lime-300">Mendukung</span>
            </h2>
            <p className="mt-5 font-medium text-black/80">
              Sarana dan prasarana yang kami siapkan agar setiap siswa dapat
              belajar, berpraktik, dan berkembang dengan optimal.
            </p>
          </div>

          {/* Kontrol */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Jeda otomatis geser" : "Putar otomatis geser"}
              className={`${kontrol} bg-white hover:bg-emerald-400`}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={prev}
              aria-label="Fasilitas sebelumnya"
              className={`${kontrol} bg-white hover:bg-emerald-400`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Fasilitas berikutnya"
              className={`${kontrol} bg-black text-lime-300 hover:bg-emerald-900`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Carousel */}
        <div
          className="mt-12"
          role="region"
          aria-roledescription="carousel"
          aria-label="Fasilitas sekolah"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") next();
            if (e.key === "ArrowLeft") prev();
          }}
        >
          <div
            ref={trackRef}
            onScroll={handleScroll}
            tabIndex={0}
            className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-1 pb-10 pt-2 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {daftar.map((f, i) => {
              const isActive = i === active;
              const Icon = IKON[f.ikon] ?? Monitor;
              return (
                <article
                  key={f.id}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} dari ${total}`}
                  className={`group w-[85%] shrink-0 snap-start overflow-hidden border-4 border-black bg-white transition duration-300 sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] ${
                    isActive
                      ? "shadow-[8px_8px_0_0_#000]"
                      : "shadow-[4px_4px_0_0_#000] opacity-90"
                  } hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[10px_10px_0_0_#000]`}
                >
                  <div className="relative h-56 overflow-hidden border-b-4 border-black bg-emerald-500">
                    {f.gambar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={f.gambar}
                        alt={f.judul}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <Icon className="absolute -bottom-6 -right-6 h-44 w-44 text-black/25 transition duration-500 group-hover:rotate-6" />
                    )}

                    <div className="absolute left-4 top-4 flex h-12 w-12 items-center justify-center border-2 border-black bg-lime-300">
                      <Icon className="h-6 w-6" />
                    </div>

                    <span className="absolute bottom-4 left-4 bg-black px-3 py-1 text-xs font-black text-lime-300">
                      {String(i + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-black uppercase leading-tight">{f.judul}</h3>
                    <p className="mt-2 text-sm font-medium text-black/75">{f.deskripsi}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Indikator */}
          <div className="mt-2 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide">
              {daftar.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Ke ${f.judul}`}
                  onClick={() => scrollToIndex(i)}
                  className={`h-3 border-2 border-black transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black ${
                    i === active ? "w-10 bg-black" : "w-3 bg-white hover:bg-emerald-400"
                  }`}
                />
              ))}
            </div>

            <div className="h-2 w-40 overflow-hidden border-2 border-black bg-white">
              <div
                key={`${active}-${autoplayOn}`}
                className="h-full bg-black"
                style={
                  autoplayOn
                    ? { animation: `fasilitas-progress ${AUTOPLAY_MS}ms linear forwards` }
                    : { width: "0%" }
                }
              />
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fasilitas-progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </section>
  );
}
