"use client";

import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export default function FotoSoal({ url, onUbah }: {
  url: string | null;
  onUbah: (url: string | null) => void;
}) {
  const [proses, setProses] = useState(false);
  const [pesan, setPesan] = useState("");
  const [seret, setSeret] = useState(false);

  const unggah = async (file?: File) => {
    if (!file || proses) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return setPesan("Pilih foto berformat JPG, PNG, atau WEBP.");
    if (file.size > 2 * 1024 * 1024) return setPesan("Ukuran foto maksimal 2 MB.");
    setProses(true);
    setPesan("");
    const nama = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const bucket = getSupabase().storage.from("foto-soal");
    const { error } = await bucket.upload(nama, file);
    setProses(false);
    if (error) return setPesan("Gagal mengunggah foto. Coba lagi.");
    onUbah(bucket.getPublicUrl(nama).data.publicUrl);
  };

  const input = (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      disabled={proses}
      onChange={(e) => {
        void unggah(e.target.files?.[0]);
        e.target.value = "";
      }}
      className="sr-only"
    />
  );

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">
        Foto soal <span className="font-normal text-slate-500">(boleh dikosongkan)</span>
      </p>
      <div
        onDragOver={(e) => { e.preventDefault(); setSeret(true); }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSeret(false);
          void unggah(e.dataTransfer.files[0]);
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center ${seret ? "border-emerald-600 bg-emerald-100" : "border-emerald-300 bg-emerald-50/50"}`}
      >
        {url ? (
          <>
            <img src={url} alt="Foto soal" className="mx-auto max-h-72 max-w-full rounded-lg" />
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <label className="cursor-pointer rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white focus-within:ring-4 focus-within:ring-emerald-200 hover:bg-emerald-700">
                {proses ? "Mengunggah..." : "Ganti foto"}
                {input}
              </label>
              <button
                type="button"
                onClick={() => onUbah(null)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" /> Hapus foto
              </button>
            </div>
          </>
        ) : (
          <label className="block cursor-pointer rounded-lg focus-within:ring-4 focus-within:ring-emerald-200">
            <ImagePlus className="mx-auto h-10 w-10 text-emerald-600" />
            <span className="mt-3 inline-block rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white">
              {proses ? "Mengunggah..." : "Pilih foto"}
            </span>
            <span className="mt-2 block text-sm text-slate-600">atau seret foto ke kotak ini</span>
            <span className="mt-1 block text-xs text-slate-500">JPG, PNG, atau WEBP. Maksimal 2 MB.</span>
            {input}
          </label>
        )}
      </div>
      {pesan && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{pesan}</p>}
    </div>
  );
}
