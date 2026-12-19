"use client";

import type { ImgHTMLAttributes } from "react";
import { useKonten } from "@/lib/konten";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> & {
  src: string; // logo bawaan (dipakai jika admin belum mengunggah logo)
  width?: number;
  height?: number;
  priority?: boolean;
};

// Pengganti next/image untuk logo sekolah. Memakai logo dari database
// (kolom situs.logo_sekolah) jika ada, jika tidak memakai logo bawaan.
export default function LogoSekolah({ src, priority, alt, ...props }: Props) {
  const { situs } = useKonten();
  const logo = (situs as { logo_sekolah?: string | null }).logo_sekolah;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={logo || src}
      alt={alt ?? ""}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
    />
  );
}
