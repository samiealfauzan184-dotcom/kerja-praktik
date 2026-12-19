"use client";

import { useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { parseSoal, type SoalImpor } from "@/lib/parse-soal";
import { AlertCircle, Download, FileText, FileUp, X } from "lucide-react";

export type { SoalImpor };

const CONTOH = `1. Perangkat penghubung komputer dalam LAN adalah...
A. Router
B. Switch
C. Printer
D. Monitor
Jawaban: B

2. Pilih semua perangkat jaringan.
A. Switch
B. Hub
C. Printer
Jawaban: A, B

3. IPv4 terdiri dari 32 bit.
Jawaban: Benar

4. Perangkat pengubah sinyal digital ke analog disebut...
Jawaban: Modem

5. [Esai] Jelaskan fungsi switch dalam jaringan.`;

const LABEL = {
  pilihan_ganda: "pilihan ganda",
  multi_pilih: "multi-pilih",
  benar_salah: "benar/salah",
  isian: "isian",
  esai: "esai",
} as const;

export default function ImporKuis({
  onTutup,
  onSelesai,
}: {
  onTutup: () => void;
  onSelesai: (hasil: { judul: string; soal: SoalImpor[] }) => void;
}) {
  const [teks, setTeks] = useState("");
  const [namaFile, setNamaFile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasil = useMemo(() => parseSoal(teks), [teks]);

  const ringkas = useMemo(() => {
    const hitung: Record<string, number> = {};
    for (const s of hasil.soal) hitung[s.tipe] = (hitung[s.tipe] ?? 0) + 1;
    return Object.entries(hitung)
      .map(([t, n]) => `${n} ${LABEL[t as keyof typeof LABEL]}`)
      .join(", ");
  }, [hasil.soal]);

  const pilihFile = async (f: File | null) => {
    setError("");
    if (!f) return;
    const nama = f.name.toLowerCase();
    if (!nama.endsWith(".pdf") && !nama.endsWith(".docx") && !nama.endsWith(".txt")) {
      return setError("Format harus Word (.docx), PDF, atau teks (.txt).");
    }
    if (f.size > 4 * 1024 * 1024) return setError("Ukuran file maksimal 4 MB.");

    setNamaFile(f.name);
    if (nama.endsWith(".txt")) {
      setTeks(await f.text());
      return;
    }

    setLoading(true);
    try {
      const { data } = await getSupabase().auth.getSession();
      const form = new FormData();
      form.append("file", f);
      const res = await fetch("/api/guru/ekstrak-teks", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(json.error ?? "Gagal membaca file.");
      setTeks(json.teks as string);
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  const masukkan = () => {
    if (hasil.soal.length === 0) return setError("Belum ada soal yang terbaca.");
    onSelesai({ judul: "", soal: hasil.soal });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => !loading && onTutup()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Impor soal dari file"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl dark:bg-card"
      >
        <div className="flex items-center justify-between border-b border-emerald-100 px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <FileUp className="h-5 w-5 text-emerald-600" />
            Impor soal dari file
          </h2>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-emerald-50 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-5 text-center transition hover:border-emerald-400">
            <FileText className="h-7 w-7 text-emerald-600" />
            <span className="text-sm font-medium">
              {loading ? "Membaca file..." : namaFile || "Klik untuk memilih file soal"}
            </span>
            <span className="text-xs text-muted-foreground">
              Word (.docx), PDF, atau .txt, maksimal 4 MB
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              disabled={loading}
              onChange={(e) => void pilihFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>
            <a
            href="/contoh-format-soal.docx"
            download
            className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
          >
            <Download className="h-4 w-4" />
            Unduh contoh format (Word)
          </a>

          <details className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <summary className="cursor-pointer font-semibold">Format penulisan soal</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>Awali soal dengan nomor: <code>1.</code> atau <code>1)</code></li>
              <li>Pilihan ditulis <code>A.</code> <code>B.</code> <code>C.</code> ... (satu per baris)</li>
              <li>Kunci ditulis <code>Jawaban: B</code>. Lebih dari satu: <code>Jawaban: A, C</code></li>
              <li>Benar/salah: tanpa pilihan, <code>Jawaban: Benar</code> atau <code>Salah</code></li>
              <li>Isian: tanpa pilihan, <code>Jawaban: Modem</code></li>
              <li>Esai: tanpa pilihan dan tanpa jawaban, atau diawali <code>[Esai]</code></li>
              <li>Ketik nomor dan huruf secara manual. Penomoran otomatis Word tidak terbaca.</li>
            </ul>
            <button
              type="button"
              onClick={() => setTeks(CONTOH)}
              className="mt-3 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
            >
              Isi dengan contoh
            </button>
          </details>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">
              Teks soal{" "}
              <span className="font-normal text-muted-foreground">
                (hasil bacaan file, boleh diedit atau ditempel langsung)
              </span>
            </span>
            <textarea
              value={teks}
              onChange={(e) => {
                setTeks(e.target.value);
                setError("");
              }}
              rows={10}
              placeholder="Pilih file di atas, atau tempel soal di sini"
              className="w-full rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2.5 font-mono text-xs outline-none focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
            />
          </label>

          {teks.trim() && (
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <p className="font-semibold">
                {hasil.soal.length} soal terbaca{ringkas && ` (${ringkas})`}
              </p>
              {hasil.peringatan.length > 0 && (
                <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto text-xs text-red-700">
                  {hasil.peringatan.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-emerald-100 px-6 py-4">
          <button
            type="button"
            onClick={onTutup}
            className="h-10 rounded-full px-5 text-sm font-medium text-muted-foreground transition hover:bg-emerald-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={masukkan}
            disabled={loading || hasil.soal.length === 0}
            className="h-10 rounded-full bg-emerald-500 px-6 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
          >
            Masukkan {hasil.soal.length > 0 ? `${hasil.soal.length} soal` : "soal"} ke editor
          </button>
        </div>
      </div>
    </div>
  );
}