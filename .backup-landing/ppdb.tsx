"use client";

import { useMemo } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { TiltedGridHero } from "@/components/ui/tilted-grid-hero";
import { useKonten } from "@/lib/konten";

// Membuat gambar kartu (SVG) untuk carousel.
function buatKartu(kode: string, nama: string, dari: string, ke: string) {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${dari}"/><stop offset="1" stop-color="${ke}"/>` +
    `</linearGradient></defs>` +
    `<rect width="1280" height="720" fill="url(#g)"/>` +
    `<rect x="12" y="12" width="1256" height="696" fill="none" stroke="#000" stroke-width="24"/>` +
    `<text x="80" y="340" font-family="Arial Black, Arial, Helvetica, sans-serif" font-size="260" font-weight="900" fill="#fff">${esc(kode)}</text>` +
    `<text x="86" y="440" font-family="Arial, Helvetica, sans-serif" font-size="48" font-weight="800" fill="#fff">${esc(nama.toUpperCase())}</text>` +
    `<text x="86" y="640" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" letter-spacing="6" fill="#fff" fill-opacity=".85">SMKN PERTANIAN 1 SUKARAJA</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function Ppdb() {
  const { jurusan, situs } = useKonten();

  const kartuJurusan = useMemo(
    () =>
      jurusan.map((j) => ({
        src: buatKartu(j.kode, j.nama, j.warna_dari, j.warna_ke),
        alt: j.nama,
      })),
    [jurusan]
  );

  const link = situs.link_daftar || "#";
  const eksternal = /^https?:\/\//i.test(link);

  return (
    <section
      id="ppdb"
      className="relative scroll-mt-20 overflow-hidden border-b-4 border-black bg-white pb-10 text-black sm:scroll-mt-24 lg:pb-16"
    >
      {/* Kartu jurusan melengkung yang bisa digeser */}
      <TiltedGridHero
        images={kartuJurusan}
        arrows
        label="Daftar jurusan"
        speed={5}
        tileHeight={28}
        axis={55}
        curve={75}
        className="h-[540px] w-full sm:h-[680px]"
      >
        <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between py-10 text-center">
          <div className="px-6">
            <span className="inline-flex items-center gap-2 bg-black px-4 py-1.5 text-xs font-black uppercase tracking-widest text-lime-300">
              <GraduationCap className="h-4 w-4" />
              PPDB {situs.tahun_ajaran}
            </span>
            <h2 className="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-6xl">
              Penerimaan{" "}
              <span className="inline-block -rotate-1 bg-lime-300 px-2">Peserta Didik Baru</span>
            </h2>
          </div>

          {/* Ajakan daftar di bawah kartu */}
          <div className="px-6">
            <a
              href={link}
              {...(eksternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="pointer-events-auto group inline-flex items-center gap-3 border-4 border-black bg-lime-300 py-3.5 pl-8 pr-4 text-base font-black uppercase tracking-wide text-black shadow-[6px_6px_0_0_#000] transition duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[10px_10px_0_0_#000] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black active:translate-x-0 active:translate-y-0 active:shadow-none"
            >
              Daftar Sekarang
              <span className="flex h-9 w-9 items-center justify-center bg-black text-lime-300 transition duration-150 group-hover:translate-x-1">
                <ArrowRight className="h-5 w-5" />
              </span>
            </a>
          </div>
        </div>
      </TiltedGridHero>
    </section>
  );
}
