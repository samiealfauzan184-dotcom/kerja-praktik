import { describe, expect, it } from "vitest";
import { parseSoal } from "../lib/parse-soal";

const parse = (...baris: string[]) => parseSoal(baris.join("\n"));

describe("parseSoal", () => {
  it("membaca pilihan ganda", () => {
    const { soal, peringatan } = parse("1. Ibu kota Indonesia?", "A. Bandung", "B. Jakarta", "Jawaban: B");
    expect(peringatan).toEqual([]);
    expect(soal).toEqual([
      { tipe: "pilihan_ganda", pertanyaan: "Ibu kota Indonesia?", pilihan: ["Bandung", "Jakarta"], kunci: [1], isian: "", poin: 10 },
    ]);
  });

  it("membaca multi pilih, urut dan tanpa duplikat", () => {
    const { soal } = parse("1) Bilangan genap?", "a) 2", "b) 3", "c) 4", "Kunci: C dan A, a");
    expect(soal[0]).toMatchObject({ tipe: "multi_pilih", kunci: [0, 2] });
  });

  it("membaca benar/salah", () => {
    const { soal } = parse("1. Air mendidih pada 100 derajat.", "Jawaban: BENAR", "2. Matahari itu planet.", "Jwb = salah");
    expect(soal.map((s) => [s.tipe, s.kunci])).toEqual([["benar_salah", [0]], ["benar_salah", [1]]]);
  });

  it("membaca isian dengan beberapa jawaban", () => {
    const { soal } = parse("1. Singkatan komputer pribadi?", "Jawaban: PC; personal computer");
    expect(soal[0]).toMatchObject({ tipe: "isian", isian: "PC; personal computer" });
  });

  it("menganggap esai bila bertanda [esai] atau tanpa kunci", () => {
    const { soal } = parse("1. [Esai] Jelaskan TCP.", "2. Jelaskan UDP.");
    expect(soal.map((s) => [s.tipe, s.pertanyaan])).toEqual([["esai", "Jelaskan TCP."], ["esai", "Jelaskan UDP."]]);
  });

  it("menggabungkan baris lanjutan", () => {
    const { soal } = parse("1. Perhatikan kalimat", "berikut ini.", "A. pilihan yang", "panjang", "B. pendek", "Jawaban: A");
    expect(soal[0].pertanyaan).toBe("Perhatikan kalimat\nberikut ini.");
    expect(soal[0].pilihan).toEqual(["pilihan yang panjang", "pendek"]);
  });

  it.each([
    [["1.", "Jawaban: A"], "pertanyaan kosong"],
    [["1. Tes", "A. satu", "Jawaban: A"], "hanya ada 1 pilihan"],
    [["1. Tes", "A. satu", "B. dua"], "kunci jawaban tidak ditemukan"],
    [["1. Tes", "A. satu", "B. dua", "Jawaban: D"], "pilihan yang tidak ada"],
  ])("melewati soal bermasalah: %j", (baris, pesan) => {
    const { soal, peringatan } = parse(...baris);
    expect(soal).toEqual([]);
    expect(peringatan[0]).toContain(pesan);
  });

  it("mengembalikan hasil kosong untuk teks kosong", () => {
    expect(parseSoal("")).toEqual({ soal: [], peringatan: [] });
  });
});

it("tidak menganggap baris berawalan desimal sebagai soal baru", () => {
  const { soal } = parse("1. Berapa nilai", "3.14 x 2?", "Jawaban: 6");
  expect(soal).toHaveLength(1);
  expect(soal[0].pertanyaan).toBe("Berapa nilai\n3.14 x 2?");
});

it.each(["3,14", "1/2"])("tidak memecah jawaban isian %s", (jawaban) => {
  const { soal } = parse("1. Berapa?", `Jawaban: ${jawaban}`);
  expect(soal[0].isian).toBe(jawaban);
});

it("membaca Benar yang diakhiri titik", () => {
  expect(parse("1. Bumi bulat.", "Jawaban: Benar.").soal[0].tipe).toBe("benar_salah");
});