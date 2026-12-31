"use client";

import { DotLottieReact } from "@lottiefiles/dotlottie-react";

export default function LoadingAnimasi({
  kecil = false,
  teks = "Memuat...",
}: {
  kecil?: boolean;
  teks?: string;
}) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center ${kecil ? "py-6" : "min-h-screen bg-white"}`}
    >
      <DotLottieReact src="/loading.lottie" loop autoplay className={kecil ? "h-24 w-24" : "h-48 w-48"} />
      <p className="text-sm font-medium text-emerald-700">{teks}</p>
    </div>
  );
}
