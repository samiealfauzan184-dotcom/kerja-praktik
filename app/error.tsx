"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman gagal dimuat</h1>
      <p className="max-w-md">Periksa koneksi internet Anda, lalu coba lagi.</p>
      <button type="button" onClick={reset} className="rounded-md border px-4 py-2 font-medium focus-visible:outline-2">
        Coba lagi
      </button>
    </main>
  );
}
