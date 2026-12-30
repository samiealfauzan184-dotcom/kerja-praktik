"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export default function GaleriFasilitas({ judul, foto, onClose }: { judul: string; foto: string[]; onClose: () => void }) {
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", tombol);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tombol);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/70 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={judul} onClick={(e) => e.stopPropagation()} className="mx-auto my-6 max-w-3xl rounded-3xl bg-white p-4 sm:p-6 dark:bg-card">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-xl font-bold">{judul}</h3>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-full bg-emerald-50 p-2 text-emerald-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        {foto.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Belum ada foto.</p>
        ) : (
          <div className="gap-3 sm:columns-2">
            {foto.map((url, i) => (
              <img key={url} src={url} alt={`${judul} ${i + 1}`} loading="lazy" className="mb-3 w-full break-inside-avoid rounded-2xl" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
