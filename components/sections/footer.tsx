"use client";

import Image from "next/image";
import { ArrowUp, Clock, Mail, MapPin, Phone } from "lucide-react";
import { useKonten } from "@/lib/konten";

const NAMA_SEKOLAH = "SMKN Pertanian 1 Sukaraja";
const TAHUN = 2026; // ubah manual setiap pergantian tahun

const menu = [
  { title: "Beranda", href: "#" },
  { title: "Sambutan", href: "#sambutan" },
  { title: "Fasilitas", href: "#fasilitas" },
  { title: "PPDB", href: "#ppdb" },
];

const judulKolom = "text-sm font-black uppercase tracking-widest text-lime-300";

export default function Footer() {
  const { jurusan, situs } = useKonten();

  return (
    <footer className="relative overflow-hidden border-t-8 border-lime-300 bg-black text-white">
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Identitas */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden bg-white p-1">
                <Image
                  src="/logo-smkn-1-sukaraja.jpg"
                  alt="Lambang SMKN Pertanian 1 Sukaraja"
                  width={56}
                  height={56}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="text-lg font-black uppercase leading-tight">{NAMA_SEKOLAH}</span>
            </div>
            <p className="mt-4 text-sm font-medium text-white/75">
              Mencetak lulusan yang cageur, bageur, bener, pinter, dan singer,
              siap bekerja, berwirausaha, dan melanjutkan pendidikan.
            </p>
          </div>

          {/* Navigasi */}
          <div>
            <h3 className={judulKolom}>Menu</h3>
            <ul className="mt-4 space-y-3 text-sm font-bold uppercase">
              {menu.map((m) => (
                <li key={m.title}>
                  <a
                    href={m.href}
                    className="inline-block text-white transition hover:translate-x-1 hover:text-lime-300"
                  >
                    {m.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Jurusan */}
          <div>
            <h3 className={judulKolom}>Jurusan</h3>
            <ul className="mt-4 space-y-3 text-sm font-medium text-white/85">
              {jurusan.map((j) => (
                <li key={j.id}>
                  {j.nama} <span className="font-black text-lime-300">({j.kode})</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Kontak */}
          <div>
            <h3 className={judulKolom}>Kontak</h3>
            <ul className="mt-4 space-y-3 text-sm font-medium text-white/85">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                {situs.alamat}
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                {situs.telepon}
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                {situs.email}
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                {situs.jam_layanan}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t-2 border-white/20 pt-6 text-sm font-medium text-white/60 sm:flex-row">
          <p>
            &copy; {TAHUN} {NAMA_SEKOLAH}. Hak cipta dilindungi.
          </p>
          <a
            href="#"
            className="inline-flex items-center gap-2 border-2 border-lime-300 px-4 py-2 font-black uppercase text-lime-300 transition hover:bg-lime-300 hover:text-black"
          >
            Kembali ke atas <ArrowUp className="h-4 w-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}
