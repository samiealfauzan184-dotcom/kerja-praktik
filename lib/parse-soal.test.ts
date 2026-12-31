import { describe, expect, it } from "vitest";
import { parseSoal } from "./parse-soal";

const satu = (teks: string) => parseSoal(teks).soal[0];

describe("parseSoal", () => {
  it("membaca pilihan ganda", () => {
    expect(satu("1. Ibu kota?\nA. Jakarta\nB. Bogor\nJawaban: A")).toMatchObject({
      tipe: "pilihan_ganda", pilihan: ["Jakarta", "Bogor"], kunci: [0], poin: 10,
    });
  });

  it("membaca multi pilih", () => {
    expect(satu("1) Pilih\na) x\nb) y\nc) z\nKunci: C dan A")).toMatchObject({
      tipe: "multi_pilih", kunci: [0, 2],
    });
  });

  it.each(["Benar", "salah", "Benar."])("membaca jawaban %s sebagai benar/salah", (j) => {
    expect(satu(`1. Bumi bulat\nJawaban: ${j}`).tipe).toBe("benar_salah");
  });

  it("membaca isian dengan beberapa jawaban", () => {
    expect(satu("1. Warna?\nJawaban: merah;putih")).toMatchObject({
      tipe: "isian", isian: "merah; putih",
    });
  });

  it("membaca esai, dengan atau tanpa label", () => {
    const { soal } = parseSoal("1. Jelaskan TCP\n2. [Esai] Jelaskan IP");
    expect(soal.map((s) => s.tipe)).toEqual(["esai", "esai"]);
    expect(soal[1].pertanyaan).toBe("Jelaskan IP");
  });

  it("menggabungkan baris lanjutan", () => {
    const s = satu("1. Baris satu\nbaris dua\nA. panjang\nsekali\nB. y\nJawaban: B");
    expect(s.pertanyaan).toBe("Baris satu\nbaris dua");
    expect(s.pilihan[0]).toBe("panjang sekali");
  });

  it("tidak menganggap angka desimal sebagai nomor soal", () => {
    expect(parseSoal("1. Nilai pi\n3.14 benar?").soal).toHaveLength(1);
  });

  it.each([
    ["1.\nJawaban: x", "pertanyaan kosong"],
    ["1. T\nA. x\nJawaban: A", "hanya ada 1 pilihan"],
    ["1. T\nA. x\nB. y", "tidak ditemukan"],
    ["1. T\nA. x\nB. y\nJawaban: D", "tidak ada"],
  ])("melewati soal salah: %s", (teks, pesan) => {
    const hasil = parseSoal(teks);
    expect(hasil.soal).toEqual([]);
    expect(hasil.peringatan[0]).toContain(pesan);
  });
});
