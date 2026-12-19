"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { TiltedGridHero } from "@/components/ui/tilted-grid-hero";
import { useKonten, type Jurusan } from "@/lib/konten";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Foto/logo dari admin. Jika kosong, dicoba file di public/jurusan/.
const sumberFoto = (j: Jurusan) => j.foto || `/jurusan/${j.kode.toLowerCase()}.jpg`;
const sumberLogo = (j: Jurusan) => j.logo || `/jurusan/logo-${j.kode.toLowerCase()}.png`;

// Kartu sementara (gradasi) dipakai sebelum foto selesai dimuat atau jika foto belum ada.
function kartuGradasi(j: Jurusan) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${j.warna_dari}"/><stop offset="1" stop-color="${j.warna_ke}"/>` +
    `</linearGradient></defs>` +
    `<rect width="1280" height="720" fill="url(#g)"/>` +
    `<circle cx="1110" cy="110" r="270" fill="#fff" fill-opacity=".10"/>` +
    `<circle cx="170" cy="680" r="230" fill="#fff" fill-opacity=".08"/>` +
    `<text x="80" y="340" font-family="Arial, Helvetica, sans-serif" font-size="240" font-weight="800" fill="#fff">${esc(j.kode)}</text>` +
    `<text x="86" y="440" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="600" fill="#fff" fill-opacity=".95">${esc(j.nama)}</text>` +
    `<text x="86" y="640" font-family="Arial, Helvetica, sans-serif" font-size="28" letter-spacing="6" fill="#fff" fill-opacity=".8">SMKN PERTANIAN 1 SUKARAJA</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function muatGambar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous"; // foto dari Supabase Storage tetap bisa dipakai di canvas
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Menyusun kartu: foto penuh + badge logo jurusan di pojok kiri atas.
async function kartuFoto(j: Jurusan): Promise<string> {
  const [foto, logo] = await Promise.all([
    muatGambar(sumberFoto(j)),
    muatGambar(sumberLogo(j)),
  ]);
  if (!foto) return kartuGradasi(j);

  const W = 1280;
  const H = 720;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return kartuGradasi(j);

  const r = Math.max(W / foto.width, H / foto.height);
  const w = foto.width * r;
  const h = foto.height * r;
  ctx.drawImage(foto, (W - w) / 2, (H - h) / 2, w, h);

  const scrim = ctx.createLinearGradient(0, 0, 0, H * 0.45);
  scrim.addColorStop(0, "rgba(0,0,0,0.4)");
  scrim.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  const B = 168;
  const x = 56;
  const y = 56;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x, y, B, B, 32);
  ctx.fill();

  if (logo) {
    const max = B - 28;
    const s = Math.min(max / logo.width, max / logo.height);
    const lw = logo.width * s;
    const lh = logo.height * s;
    ctx.drawImage(logo, x + (B - lw) / 2, y + (B - lh) / 2, lw, lh);
  } else {
    ctx.fillStyle = j.warna_ke;
    ctx.font = "800 54px Arial, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(j.kode, x + B / 2, y + B / 2);
  }

  try {
    return canvas.toDataURL("image/jpeg", 0.88);
  } catch {
    return kartuGradasi(j);
  }
}

type Kartu = { src: string; alt: string };

export default function Ppdb() {
  const { jurusan, situs } = useKonten();

  const awal = useMemo<Kartu[]>(
    () => jurusan.map((j) => ({ src: kartuGradasi(j), alt: j.nama })),
    [jurusan]
  );
  const [selesai, setSelesai] = useState<{ sumber: Jurusan[]; kartu: Kartu[] } | null>(null);

  useEffect(() => {
    let batal = false;
    Promise.all(jurusan.map(kartuFoto)).then((hasil) => {
      if (batal) return;
      setSelesai({
        sumber: jurusan,
        kartu: hasil.map((src, i) => ({ src, alt: jurusan[i].nama })),
      });
    });
    return () => {
      batal = true;
    };
  }, [jurusan]);

  const kartu = selesai && selesai.sumber === jurusan ? selesai.kartu : awal;
  const link = situs.link_daftar || "#";
  const eksternal = /^https?:\/\//i.test(link);

  return (
    <section
      id="ppdb"
      className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-white via-emerald-50/60 to-white pb-10 sm:scroll-mt-24 lg:pb-16 dark:from-background dark:via-emerald-950/20 dark:to-background"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-lime-200/40 blur-3xl" />

      <ul className="sr-only" aria-label="Daftar jurusan">
        {jurusan.map((j) => (
          <li key={j.id}>
            {j.nama} ({j.kode})
          </li>
        ))}
      </ul>

      {/* Kartu jurusan melengkung yang bisa digeser */}
      <TiltedGridHero
        images={kartu}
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
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700">
              <GraduationCap className="h-4 w-4" />
              PPDB {situs.tahun_ajaran}
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Penerimaan Peserta Didik Baru
            </h2>
          </div>

          {/* Ajakan daftar di bawah kartu */}
          <div className="px-6">
            <div className="pointer-events-auto relative inline-flex">
              <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-emerald-400/40 motion-safe:animate-ping [animation-duration:2.6s]"
              />
              <a
                href={link}
                {...(eksternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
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
          </div>
        </div>
      </TiltedGridHero>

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
