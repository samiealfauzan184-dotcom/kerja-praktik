"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Fish,
  Leaf,
  RotateCcw,
  Sparkles,
  Sprout,
  Terminal,
  XCircle,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OriginButton } from "@/components/ui/origin-button";

// Soal contoh untuk kartu kuis di hero. Ubah sesuai kebutuhan.
const soal = [
  {
    jurusan: "APHP",
    q: "Unsur hara makro yang paling dibutuhkan tanaman untuk pertumbuhan daun adalah...",
    options: ["Nitrogen (N)", "Besi (Fe)", "Seng (Zn)", "Tembaga (Cu)"],
    answer: 0,
  },
  {
    jurusan: "TKJ",
    q: "Perangkat yang menghubungkan beberapa komputer dalam satu jaringan lokal adalah...",
    options: ["Printer", "Switch", "Monitor", "Speaker"],
    answer: 1,
  },
  {
    jurusan: "TITL",
    q: "Satuan untuk hambatan listrik adalah...",
    options: ["Volt", "Ampere", "Ohm", "Watt"],
    answer: 2,
  },
  {
    jurusan: "ATPH",
    q: "Tanaman berikut yang termasuk tanaman pangan sumber karbohidrat adalah...",
    options: ["Padi", "Cabai", "Bayam", "Tomat"],
    answer: 0,
  },
  {
    jurusan: "APAT",
    q: "Ikan air tawar yang banyak dibudidayakan di kolam adalah...",
    options: ["Tuna", "Kakap", "Tongkol", "Lele"],
    answer: 3,
  },
  {
    jurusan: "TKJ",
    q: "Alamat IP versi 4 (IPv4) terdiri dari berapa bit?",
    options: ["8 bit", "16 bit", "32 bit", "64 bit"],
    answer: 2,
  },
  {
    jurusan: "TITL",
    q: "Komponen pengaman instalasi listrik yang memutus arus saat terjadi hubungan singkat adalah...",
    options: ["Stop kontak", "MCB", "Fitting", "Saklar"],
    answer: 1,
  },
  {
    jurusan: "APHP",
    q: "Pengawetan makanan dengan cara mengurangi kadar air disebut...",
    options: ["Perendaman", "Pembekuan", "Pencucian", "Pengeringan"],
    answer: 3,
  },
  {
    jurusan: "ATPH",
    q: "Perbanyakan tanaman dengan menempelkan mata tunas ke batang bawah disebut...",
    options: ["Penyiraman", "Penyiangan", "Okulasi", "Pemangkasan"],
    answer: 2,
  },
  {
    jurusan: "APAT",
    q: "Alat yang digunakan untuk mengukur tingkat keasaman air kolam adalah...",
    options: ["Termometer", "pH meter", "Barometer", "Higrometer"],
    answer: 1,
  },
];

const huruf = ["A", "B", "C", "D"];

export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = soal[index];
  const answered = selected !== null;
  const progress = ((index + (answered ? 1 : 0)) / soal.length) * 100;

  const pilih = (i: number) => {
    if (answered) return;
    setSelected(i);
    if (i === current.answer) setScore((s) => s + 1);
  };

  const lanjut = () => {
    if (index === soal.length - 1) {
      setFinished(true);
    } else {
      setIndex((n) => n + 1);
      setSelected(null);
    }
  };

  const ulang = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <section className="relative overflow-hidden border-b-4 border-black bg-emerald-950 text-white">
      {/* Pola garis tegas */}
      <div
        className="pointer-events-none absolute inset-0 opacity-100"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(255 255 255 / 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:gap-14 sm:px-6 sm:py-16 lg:grid-cols-2 lg:py-24">
        {/* Teks */}
        <div className="text-center lg:text-left">
          <div className="mx-auto flex w-fit max-w-full items-center gap-3 bg-white p-2 pr-4 text-left shadow-[5px_5px_0_0_#bef264] sm:gap-4 lg:mx-0">
            <Image
              src="/logo-smkn-1-sukaraja.jpg"
              alt="Lambang SMKN Pertanian 1 Sukaraja"
              width={96}
              height={96}
              className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
              priority
            />
            <span className="min-w-0 text-black">
              <span className="block text-xs font-black uppercase leading-snug sm:text-sm">
                SMKN Pertanian 1 Sukaraja
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] sm:text-[11px]">
                Kabupaten Sukabumi
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-black" />
                <span className="bg-lime-300 px-1.5">Istimewa</span>
              </span>
            </span>
          </div>

          <h1 className="mt-8 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-6xl lg:text-7xl">
            Uji Pengetahuanmu,{" "}
            <span className="mt-2 inline-block -rotate-1 bg-lime-300 px-3 py-1 text-black">
              Tumbuh Lebih Pintar
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base font-medium text-white/85 sm:text-lg lg:mx-0">
            Kerjakan kuis interaktif seputar pertanian dan teknologi komputer.
            Dapatkan skor langsung, pelajari pembahasannya, dan siapkan dirimu
            untuk ujian.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
            <OriginButton
              className="group h-14 w-full rounded-none border-2 border-black bg-lime-300 px-8 text-base font-black uppercase tracking-wide text-black shadow-[5px_5px_0_0_#fff] sm:w-auto dark:border-black dark:bg-lime-300 dark:text-black"
              fillClassName="bg-black"
              onClick={() =>
                document
                  .getElementById("kuis")
                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
              }
            >
              Mulai Kuis
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </OriginButton>
            <OriginButton
              className="h-14 w-full rounded-none border-2 border-white bg-transparent px-8 text-base font-black uppercase tracking-wide text-white sm:w-auto dark:border-white dark:bg-transparent dark:text-white"
              fillClassName="bg-white"
              onClick={() =>
                document
                  .getElementById("fasilitas")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Lihat Fasilitas
            </OriginButton>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 sm:gap-3 lg:justify-start">
            {[
              { icon: Leaf, text: "APHP" },
              { icon: Terminal, text: "TKJ" },
              { icon: Zap, text: "TITL" },
              { icon: Sprout, text: "ATPH" },
              { icon: Fish, text: "APAT" },
            ].map((c) => (
              <span
                key={c.text}
                className="inline-flex items-center gap-2 border-2 border-lime-300 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-lime-300 sm:px-4 sm:py-2 sm:text-sm"
              >
                <c.icon className="h-4 w-4" />
                {c.text}
              </span>
            ))}
          </div>
        </div>

        {/* Kartu kuis interaktif */}
        <div id="kuis" className="relative mx-auto w-full max-w-lg scroll-mt-20 sm:scroll-mt-24">
          {/* Chip melayang */}
          <div className="hero-float absolute -left-1 -top-6 z-10 flex items-center gap-2 border-2 border-black bg-lime-300 px-3 py-1.5 text-xs font-black uppercase text-black shadow-[3px_3px_0_0_#000] sm:-left-6 sm:px-4 sm:py-2 sm:text-sm">
            <Award className="h-5 w-5" />
            Skor: {score}/{soal.length}
          </div>
          <div className="hero-float-delay absolute -bottom-6 -right-1 z-10 flex items-center gap-2 border-2 border-black bg-white px-3 py-1.5 text-xs font-black uppercase text-black shadow-[3px_3px_0_0_#000] sm:-right-6 sm:px-4 sm:py-2 sm:text-sm">
            <Sparkles className="h-5 w-5" />
            Coba jawab!
          </div>

          <div className="relative border-4 border-black bg-white p-5 text-black shadow-[10px_10px_0_0_#bef264] sm:p-8">
            {!finished ? (
              <>
                <div className="flex items-center justify-between text-xs font-black uppercase">
                  <span className="bg-black px-3 py-1 text-lime-300">{current.jurusan}</span>
                  <span>
                    Soal {index + 1} / {soal.length}
                  </span>
                </div>

                <div className="mt-4 h-3 overflow-hidden border-2 border-black bg-white">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <h2 key={index} className="hero-pop mt-6 text-base font-extrabold leading-snug sm:text-lg">
                  {current.q}
                </h2>

                <div className="mt-5 space-y-3">
                  {current.options.map((opt, i) => {
                    const isCorrect = i === current.answer;
                    const isSelected = i === selected;
                    let style =
                      "border-black bg-white hover:bg-lime-300 hover:shadow-[4px_4px_0_0_#000] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 active:shadow-none";
                    if (answered && isCorrect)
                      style = "border-black bg-lime-300 shadow-[4px_4px_0_0_#000]";
                    else if (answered && isSelected)
                      style = "hero-shake border-black bg-red-500 text-white shadow-[4px_4px_0_0_#000]";
                    else if (answered) style = "border-black/30 text-black/40";

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => pilih(i)}
                        className={`flex w-full touch-manipulation items-center gap-3 border-2 px-3 py-3 text-left text-sm font-bold transition duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500 sm:px-4 ${style}`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-black text-xs font-black text-white">
                          {huruf[i]}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {answered && isCorrect && <CheckCircle2 className="h-6 w-6" />}
                        {answered && isSelected && !isCorrect && <XCircle className="h-6 w-6" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex min-h-11 items-center justify-between gap-3">
                  <p
                    aria-live="polite"
                    className={`text-sm font-extrabold ${
                      !answered
                        ? "text-black/60"
                        : selected === current.answer
                          ? "text-emerald-700"
                          : "text-red-600"
                    }`}
                  >
                    {!answered
                      ? "Pilih satu jawaban."
                      : selected === current.answer
                        ? "Benar! Kerja bagus."
                        : `Kurang tepat. Jawaban: ${current.options[current.answer]}`}
                  </p>
                  {answered && (
                    <Button
                      onClick={lanjut}
                      className="hero-pop shrink-0 touch-manipulation gap-2 rounded-none border-2 border-black bg-black px-5 font-black uppercase text-lime-300 shadow-[3px_3px_0_0_#bef264] hover:bg-emerald-600 hover:text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                    >
                      {index === soal.length - 1 ? "Lihat Hasil" : "Lanjut"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="hero-pop flex flex-col items-center py-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center border-4 border-black bg-lime-300 shadow-[5px_5px_0_0_#000]">
                  <Award className="h-10 w-10" />
                </div>
                <h2 className="mt-6 text-3xl font-black uppercase tracking-tight">
                  Skor kamu {score}/{soal.length}
                </h2>
                <p className="mt-2 max-w-xs text-sm font-medium text-black/75">
                  {score === soal.length
                    ? "Sempurna! Pengetahuanmu sudah siap untuk tantangan berikutnya."
                    : score >= soal.length / 2
                      ? "Bagus! Sedikit latihan lagi untuk hasil yang lebih maksimal."
                      : "Jangan menyerah, ulangi kuisnya dan coba lagi."}
                </p>
                <Button
                  onClick={ulang}
                  className="mt-6 touch-manipulation gap-2 rounded-none border-2 border-black bg-black px-6 font-black uppercase text-lime-300 shadow-[4px_4px_0_0_#bef264] hover:bg-emerald-600 hover:text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <RotateCcw className="h-4 w-4" />
                  Main Lagi
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes hero-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes hero-pop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes hero-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
        .hero-float { animation: hero-float 4s ease-in-out infinite; }
        .hero-float-delay { animation: hero-float 4s ease-in-out 1.2s infinite; }
        .hero-pop { animation: hero-pop .3s ease-out both; }
        .hero-shake { animation: hero-shake .35s ease-in-out; }
        @media (prefers-reduced-motion: reduce) {
          .hero-float, .hero-float-delay, .hero-pop, .hero-shake { animation: none; }
        }
      `}</style>
    </section>
  );
}
