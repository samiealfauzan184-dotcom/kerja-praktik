import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="max-w-md">Alamatnya mungkin salah ketik atau halamannya sudah dipindahkan.</p>
      <Link href="/" className="rounded-md border px-4 py-2 font-medium focus-visible:outline-2">
        Kembali ke beranda
      </Link>
    </main>
  );
}
