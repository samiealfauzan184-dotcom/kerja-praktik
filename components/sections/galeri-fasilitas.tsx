"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function GaleriFasilitas({
  judul,
  foto,
  onClose,
}: {
  judul: string;
  foto: string[];
  onClose: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sebelumnya = document.activeElement as HTMLElement | null;
    const overflowLama = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // halaman di belakang tidak ikut scroll
    scrollRef.current?.focus(); // agar tombol panah/spasi langsung bisa scroll

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowLama;
      sebelumnya?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${judul}`}
      className="fixed inset-0 z-[100] flex flex-col bg-black text-white"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h3 className="break-words text-base font-semibold sm:text-lg">{judul}</h3>
          {foto.length > 0 && <p className="text-xs text-white/60">{foto.length} foto</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup galeri"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div ref={scrollRef} tabIndex={0} className="flex-1 overflow-y-auto overscroll-contain outline-none">
        {foto.length === 0 ? (
          <p className="px-6 py-20 text-center text-sm text-white/60">
            Belum ada foto untuk fasilitas ini.
          </p>
        ) : (
          <div className="mx-auto flex max-w-5xl flex-col gap-2 pb-6 sm:gap-4 sm:px-6">
            {foto.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={url}
                src={url}
                alt={`${judul}, foto ${i + 1}`}
                loading={i < 2 ? "eager" : "lazy"}
                decoding="async"
                className="h-auto max-h-[calc(100dvh-7rem)] w-full object-contain"
              />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
