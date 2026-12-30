"use client";

import { useEffect, useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { TiltedGridHero } from "@/components/ui/tilted-grid-hero";
import { useKonten, type Jurusan } from "@/lib/konten";

// Kartu SVG polos, dipakai jika jurusan belum punya foto/logo
function buatKartu(j: Jurusan) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${j.warna_dari}"/><stop offset="1" stop-color="${j.warna_ke}"/>` +
    `</linearGradient></defs>` +
    `<rect width="1280" height="720" fill="url(#g)"/>` +
    `<circle cx="1110" cy="110" r="270" fill="#fff" fill-opacity=".10"/>` +
    `<circle cx="170" cy="680" r="230" fill="#fff" fill-opacity=".08"/>` +
    `<text x="80" y="340" font-family="Arial" font-size="240" font-weight="800" fill="#fff">${j.kode}</text>` +
    `<text x="86" y="440" font-family="Arial" font-size="46" font-weight="600" fill="#fff">${j.nama.replace(/&/g, "&amp;")}</text>` +
    `<text x="86" y="640" font-family="Arial" font-size="28" letter-spacing="6" fill="#fff" fill-opacity=".8">SMKN PERTANIAN 1 SUKARAJA</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function muatGambar(src?: string | null) {
  return new Promise<HTMLImageElement | null>((selesai) => {
    if (!src) return selesai(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => selesai(img);
    img.onerror = () => selesai(null);
    img.src = src;
  });
}

// Gabungkan foto ruangan + logo + nama jurusan jadi satu gambar
async function gabungKartu(j: Jurusan) {
  if (!j.foto && !j.logo) return buatKartu(j);
  const [foto, logo] = await Promise.all([muatGambar(j.foto), muatGambar(j.logo)]);
  const kanvas = document.createElement("canvas");
  kanvas.width = 1280;
  kanvas.height = 720;
  const c = kanvas.getContext("2d");
  if (!c) return buatKartu(j);

  const warna = c.createLinearGradient(0, 0, 1280, 720);
  warna.addColorStop(0, j.warna_dari);
  warna.addColorStop(1, j.warna_ke);
  c.fillStyle = warna;
  c.fillRect(0, 0, 1280, 720);

  if (foto) {
    const s = Math.max(1280 / foto.width, 720 / foto.height);
    const w = foto.width * s;
    const h = foto.height * s;
    c.drawImage(foto, (1280 - w) / 2, (720 - h) / 2, w, h);
    const gelap = c.createLinearGradient(0, 300, 0, 720);
    gelap.addColorStop(0, "rgba(0,0,0,0)");
    gelap.addColorStop(1, "rgba(0,0,0,0.8)");
    c.fillStyle = gelap;
    c.fillRect(0, 0, 1280, 720);
  }

  if (logo) {
    c.fillStyle = "#fff";
    c.beginPath();
    c.roundRect(60, 60, 200, 200, 32);
    c.fill();
    const s = Math.min(170 / logo.width, 170 / logo.height);
    const w = logo.width * s;
    const h = logo.height * s;
    c.drawImage(logo, 160 - w / 2, 160 - h / 2, w, h);
  }

  c.fillStyle = "#fff";
  c.font = "800 130px Arial";
  c.fillText(j.kode, 60, 590);
  c.font = "600 44px Arial";
  c.fillText(j.nama, 64, 660, 1150);

  try {
    return kanvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return buatKartu(j);
  }
}

function Judul({ tahun }: { tahun: string }) {
  return (
    <>
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700">
        <GraduationCap className="h-4 w-4" />
        PPDB {tahun}
      </span>
      <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
        Penerimaan Peserta Didik Baru
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
        Bergabunglah bersama SMKN Pertanian 1 Sukaraja dan siapkan masa depanmu
        di bidang pertanian dan teknologi.
      </p>
    </>
  );
}

function TombolDaftar({ link }: { link: string }) {
  return (
    <div className="pointer-events-auto relative inline-flex">
      <span
        aria-hidden
        className="absolute inset-0 rounded-full bg-emerald-400/40 motion-safe:animate-ping [animation-duration:2.6s]"
      />
      <a
        href={link || "#"}
        className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-emerald-500 to-lime-500 py-3.5 pl-8 pr-4 text-base font-bold text-white shadow-xl shadow-emerald-300/60 transition duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-emerald-400/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-95"
      >
        <span
          aria-hidden
          className="ppdb-shine pointer-events-none absolute inset-y-0 w-1/4 -skew-x-12 bg-white/40"
        />
        <span className="relative">Daftar Sekarang</span>
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/25 transition duration-300 group-hover:translate-x-1 group-hover:bg-white group-hover:text-emerald-600">
          <ArrowRight className="h-5 w-5" />
        </span>
      </a>
    </div>
  );
}

export default function Ppdb() {
  const { jurusan, situs } = useKonten();
  const [gambar, setGambar] = useState(() =>
    jurusan.map((j) => ({ src: buatKartu(j), alt: j.nama })),
  );

  useEffect(() => {
    let batal = false;
    Promise.all(
      jurusan.map(async (j) => ({ src: await gabungKartu(j), alt: j.nama })),
    ).then((hasil) => {
      if (!batal) setGambar(hasil);
    });
    return () => {
      batal = true;
    };
  }, [jurusan]);

  return (
    <section
      id="ppdb"
      className="relative scroll-mt-16 overflow-hidden bg-gradient-to-b from-white via-emerald-50/60 to-white pb-10 lg:pb-16 dark:from-background dark:via-emerald-950/20 dark:to-background"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-lime-200/40 blur-3xl" />

      {/* HP: kartu geser */}
      <div className="relative py-14 text-center md:hidden">
        <div className="px-6">
          <Judul tahun={situs.tahun_ajaran} />
        </div>

        <ul
          aria-label="Daftar jurusan"
          className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[11%] pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {jurusan.map((j) => (
            <li
              key={j.id}
              className="relative flex min-h-[260px] w-[78%] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-3xl p-6 text-left text-white shadow-xl"
              style={{
                backgroundImage: `linear-gradient(135deg, ${j.warna_dari}, ${j.warna_ke})`,
              }}
            >
              {j.foto && (
                <>
                  <img src={j.foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                </>
              )}
              {j.logo && (
                <img src={j.logo} alt={`Logo ${j.kode}`} className="relative h-16 w-16 rounded-2xl bg-white object-contain p-1.5" />
              )}
              <p className="relative text-6xl font-extrabold tracking-tight">
                {j.kode}
              </p>
              <div className="relative">
                <p className="text-lg font-semibold leading-snug">{j.nama}</p>
                <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.2em] text-white/80">
                  SMKN Pertanian 1 Sukaraja
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-2 text-xs text-muted-foreground">
          Geser ke samping untuk melihat jurusan
        </p>

        <div className="mt-6 flex justify-center px-6">
          <TombolDaftar link={situs.link_daftar} />
        </div>
      </div>

      {/* Tablet & desktop: kartu melengkung 3D */}
      <div className="hidden md:block">
        <TiltedGridHero
          key={gambar.map((g) => g.src.length).join("-")}
          images={gambar}
          arrows
          label="Daftar jurusan"
          speed={5}
          tileHeight={28}
          axis={55}
          curve={75}
          className="h-[680px] w-full"
        >
          <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between py-10 text-center">
            <div className="px-6">
              <Judul tahun={situs.tahun_ajaran} />
            </div>
            <div className="flex flex-col items-center gap-4 px-6">
              <p className="text-xs text-muted-foreground">
                Geser kartu atau gunakan tombol panah untuk melihat jurusan
              </p>
              <TombolDaftar link={situs.link_daftar} />
            </div>
          </div>
        </TiltedGridHero>
      </div>

      <style>{`
        @keyframes ppdb-shine {
          0% { left: -30%; }
          55%, 100% { left: 130%; }
        }
        .ppdb-shine { animation: ppdb-shine 3.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ppdb-shine { animation: none; display: none; }
        }
      `}</style>
    </section>
  );
}
