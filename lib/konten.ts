import { useEffect, useState } from "react";
import {
  BookOpen,
  Building2,
  Fish,
  Landmark,
  Monitor,
  Sprout,
  Trophy,
  Users,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

// Pilihan ikon fasilitas (nama disimpan di database)
export const IKON: Record<string, LucideIcon> = {
  Monitor,
  Wifi,
  Sprout,
  BookOpen,
  Landmark,
  Trophy,
  Fish,
  Zap,
  Users,
  Building2,
};

export type Fasilitas = {
  galeri?: string[] | null;
  id: number;
  judul: string;
  deskripsi: string;
  ikon: string;
  gambar: string | null;
  urutan: number;
};

export type Jurusan = {
  id: number;
  kode: string;
  nama: string;
  warna_dari: string;
  warna_ke: string;
  foto?: string | null;
  logo?: string | null;
  urutan: number;
};

export type Situs = {
  nama_kepsek: string;
  foto_kepsek: string | null;
  sambutan: string;
  tahun_ajaran: string;
  link_daftar: string;
  alamat: string;
  telepon: string;
  email: string;
  jam_layanan: string;
};

export type Konten = {
  fasilitas: Fasilitas[];
  jurusan: Jurusan[];
  situs: Situs;
};

// Isi bawaan: dipakai sebelum data database selesai dimuat atau jika gagal dimuat
export const DEFAULT: Konten = {
  fasilitas: [
    { id: 1, judul: "Laboratorium Komputer", deskripsi: "Ruang praktik jurusan TKJ dengan perangkat komputer untuk pembelajaran berbasis proyek.", ikon: "Monitor", gambar: null, urutan: 1 },
    { id: 2, judul: "Jaringan & Internet", deskripsi: "Akses internet untuk menunjang pembelajaran dan praktik jaringan.", ikon: "Wifi", gambar: null, urutan: 2 },
    { id: 3, judul: "Lahan Praktik Pertanian", deskripsi: "Area praktik langsung bagi siswa untuk belajar budidaya dan agribisnis.", ikon: "Sprout", gambar: null, urutan: 3 },
    { id: 4, judul: "Perpustakaan", deskripsi: "Ruang baca yang nyaman dengan koleksi buku pelajaran dan referensi.", ikon: "BookOpen", gambar: null, urutan: 4 },
    { id: 5, judul: "Sarana Ibadah", deskripsi: "Tempat ibadah untuk mendukung pembinaan karakter dan akhlak siswa.", ikon: "Landmark", gambar: null, urutan: 5 },
    { id: 6, judul: "Sarana Olahraga", deskripsi: "Lapangan dan fasilitas olahraga untuk kegiatan jasmani dan ekstrakurikuler.", ikon: "Trophy", gambar: null, urutan: 6 },
  ],
  jurusan: [
    { id: 1, kode: "APHP", nama: "Agribisnis Pengolahan Hasil Pertanian", warna_dari: "#10b981", warna_ke: "#047857", urutan: 1 },
    { id: 2, kode: "TKJ", nama: "Teknik Komputer dan Jaringan", warna_dari: "#14b8a6", warna_ke: "#0f766e", urutan: 2 },
    { id: 3, kode: "TITL", nama: "Teknik Instalasi Tenaga Listrik", warna_dari: "#f59e0b", warna_ke: "#b45309", urutan: 3 },
    { id: 4, kode: "APAT", nama: "Agribisnis Perikanan Air Tawar", warna_dari: "#0ea5e9", warna_ke: "#1d4ed8", urutan: 4 },
    { id: 5, kode: "ATPH", nama: "Agribisnis Tanaman Pangan dan Hortikultura", warna_dari: "#84cc16", warna_ke: "#4d7c0f", urutan: 5 },
  ],
  situs: {
    nama_kepsek: "[Nama Kepala Sekolah]",
    foto_kepsek: null,
    sambutan:
      "Assalamu'alaikum warahmatullahi wabarakatuh. Selamat datang di website resmi SMKN Pertanian 1 Sukaraja. Kami bersyukur dapat menyapa Anda melalui laman ini sebagai wadah informasi dan perkenalan sekolah kami.\n\nMelalui Kurikulum Merdeka, kami membekali peserta didik dengan keterampilan di bidang pertanian dan teknologi, serta karakter yang kuat melalui nilai-nilai Pancawaluya. Kami ingin lulusan yang cageur, bageur, bener, pinter, dan singer: siap bekerja, berwirausaha, maupun melanjutkan pendidikan.\n\nTerima kasih kepada seluruh guru, tenaga kependidikan, orang tua, dan mitra yang terus mendukung kemajuan sekolah. Mari kita tumbuh bersama untuk mencetak generasi yang unggul dan berakhlak.",
    tahun_ajaran: "2027/2028",
    link_daftar: "#",
    alamat: "[isi alamat lengkap sekolah]",
    telepon: "[isi nomor telepon]",
    email: "[isi email sekolah]",
    jam_layanan: "Senin – Jumat, 07.00 – 15.00 WIB",
  },
};

let cache: Promise<Konten> | null = null;

// Satu kali ambil data untuk semua section (hasilnya dipakai bersama)
export function muatKonten(): Promise<Konten> {
  if (!cache) {
    cache = (async () => {
      try {
        const sb = getSupabase();
        const [f, j, s] = await Promise.all([
          sb.from("fasilitas").select("*").order("urutan").order("id"),
          sb.from("jurusan_landing").select("*").order("urutan").order("id"),
          sb.from("situs").select("*").eq("id", 1).maybeSingle(),
        ]);
        return {
          fasilitas: f.error || !f.data ? DEFAULT.fasilitas : (f.data as Fasilitas[]),
          jurusan: j.error || !j.data ? DEFAULT.jurusan : (j.data as Jurusan[]),
          situs: s.error || !s.data ? DEFAULT.situs : (s.data as Situs),
        };
      } catch {
        return DEFAULT;
      }
    })();
  }
  return cache;
}

export function useKonten(): Konten {
  const [konten, setKonten] = useState<Konten>(DEFAULT);
  useEffect(() => {
    let batal = false;
    muatKonten().then((d) => {
      if (!batal) setKonten(d);
    });
    return () => {
      batal = true;
    };
  }, []);
  return konten;
}

// Dipanggil setelah admin menyimpan perubahan, agar landing page memuat data terbaru
export function resetKonten() {
  cache = null;
}

