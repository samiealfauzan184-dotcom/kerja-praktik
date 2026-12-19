export type TipeImpor = "pilihan_ganda" | "multi_pilih" | "benar_salah" | "isian" | "esai";

export type SoalImpor = {
  tipe: TipeImpor;
  pertanyaan: string;
  pilihan: string[];
  kunci: number[];
  isian: string;
  poin: number;
  waktu: number;
};

const WAKTU: Record<TipeImpor, number> = {
  pilihan_ganda: 30,
  multi_pilih: 60,
  benar_salah: 20,
  isian: 60,
  esai: 300,
};

const RE_SOAL = /^(\d{1,3})\s*[.)]\s*(.*)$/;
const RE_OPSI = /^\(?([A-Fa-f])\s*[.)]\s*(.*)$/;
const RE_JAWAB = /^(?:jawaban|kunci(?:\s+jawaban)?|jwb)\s*[:=]\s*(.*)$/i;
const RE_ESAI = /^\[\s*esai\s*\]\s*/i;

type Draft = {
  nomor: number;
  pertanyaan: string;
  pilihan: string[];
  jawaban: string | null;
  esai: boolean;
  mode: "pertanyaan" | "opsi" | "jawaban";
};

export function parseSoal(teks: string): { soal: SoalImpor[]; peringatan: string[] } {
  const soal: SoalImpor[] = [];
  const peringatan: string[] = [];
  let cur: Draft | null = null;

  const selesai = () => {
    if (!cur) return;
    const d = cur;
    cur = null;
    const tanya = d.pertanyaan.trim();
    const tulis = (tipe: TipeImpor, p: Partial<SoalImpor>) =>
      soal.push({
        tipe,
        pertanyaan: tanya,
        pilihan: [],
        kunci: [],
        isian: "",
        poin: 10,
        waktu: WAKTU[tipe],
        ...p,
      });

    if (!tanya) return void peringatan.push(`Soal ${d.nomor}: pertanyaan kosong, dilewati.`);

    if (d.esai) return tulis("esai", {});

    if (d.pilihan.length === 1)
      return void peringatan.push(`Soal ${d.nomor}: hanya ada 1 pilihan, dilewati.`);

    if (d.pilihan.length >= 2) {
      const huruf: string[] = [];
      for (const t of (d.jawaban ?? "").split(/[\s,;&]+/)) {
        const k = t.replace(/[.)]$/, "").toUpperCase();
        if (!k || k === "DAN") continue;
        if (/^[A-F]$/.test(k)) huruf.push(k);
        else break;
      }
      if (huruf.length === 0)
        return void peringatan.push(`Soal ${d.nomor}: kunci jawaban tidak ditemukan, dilewati.`);
      const kunci = [...new Set(huruf.map((h) => h.charCodeAt(0) - 65))].sort((a, b) => a - b);
      if (kunci.some((k) => k >= d.pilihan.length))
        return void peringatan.push(`Soal ${d.nomor}: kunci menunjuk pilihan yang tidak ada, dilewati.`);
      return tulis(kunci.length > 1 ? "multi_pilih" : "pilihan_ganda", {
        pilihan: d.pilihan,
        kunci,
      });
    }

    // Tanpa pilihan
    const j = (d.jawaban ?? "").trim();
    if (!j) return tulis("esai", {});
    const lower = j.toLowerCase();
    if (lower === "benar" || lower === "salah")
      return tulis("benar_salah", {
        pilihan: ["Benar", "Salah"],
        kunci: [lower === "benar" ? 0 : 1],
      });
    const daftar = j.split(/[,;/]/).map((x) => x.trim()).filter(Boolean);
    tulis("isian", { isian: daftar.join(", ") });
  };

  for (const mentah of teks.replace(/\u00a0/g, " ").split(/\r?\n/)) {
    const baris = mentah.trim();
    if (!baris) continue;

    const jawab = baris.match(RE_JAWAB);
    if (jawab && cur) {
      cur.jawaban = jawab[1];
      cur.mode = "jawaban";
      continue;
    }

    const opsi = baris.match(RE_OPSI);
    if (opsi && cur && cur.mode !== "jawaban") {
      cur.pilihan.push(opsi[2].trim());
      cur.mode = "opsi";
      continue;
    }

    const tanya = baris.match(RE_SOAL);
    if (tanya) {
      selesai();
      let isi = tanya[2];
      const esai = RE_ESAI.test(isi);
      isi = isi.replace(RE_ESAI, "");
      cur = {
        nomor: Number(tanya[1]),
        pertanyaan: isi,
        pilihan: [],
        jawaban: null,
        esai,
        mode: "pertanyaan",
      };
      continue;
    }

    // Lanjutan baris sebelumnya
    if (!cur) continue;
    if (cur.mode === "pertanyaan") cur.pertanyaan += "\n" + baris;
    else if (cur.mode === "opsi") cur.pilihan[cur.pilihan.length - 1] += " " + baris;
    else cur.jawaban = (cur.jawaban ?? "") + " " + baris;
  }
  selesai();

  return { soal, peringatan };
}