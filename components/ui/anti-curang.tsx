"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const BATAS = 3;

type Props = { kuisId: number; kunci: string; onBatas: () => void };

export default function AntiCurang({ kuisId, kunci, onBatas }: Props) {
  const [jumlah, setJumlah] = useState(() => {
    try {
      return Number(localStorage.getItem(kunci)) || 0;
    } catch {
      return 0;
    }
  });
  const [peringatan, setPeringatan] = useState(false);
  const [penuh, setPenuh] = useState(
    () => !document.fullscreenEnabled || !!document.fullscreenElement
  );
  const hitung = useRef(jumlah);
  const terakhir = useRef(0);

  // Ambil hitungan dari server, jadi menghapus data browser tidak mereset
  useEffect(() => {
    let batal = false;
    getSupabase()
      .from("percobaan")
      .select("pelanggaran")
      .eq("kuis_id", kuisId)
      .maybeSingle()
      .then(({ data }) => {
        if (batal || !data || data.pelanggaran <= hitung.current) return;
        hitung.current = data.pelanggaran;
        setJumlah(data.pelanggaran);
      });
    return () => {
      batal = true;
    };
  }, [kuisId]);

  useEffect(() => {
    const langgar = () => {
      if (Date.now() - terakhir.current < 1500) return;
      terakhir.current = Date.now();
      hitung.current += 1;
      try {
        localStorage.setItem(kunci, String(hitung.current));
      } catch {}
      setJumlah(hitung.current);
      setPeringatan(true);
      getSupabase()
        .rpc("catat_pelanggaran", { p_kuis_id: kuisId, p_jumlah: hitung.current })
        .then(({ data, error }) => {
          if (error) return console.error("Gagal mencatat pelanggaran:", error.message);
          if (typeof data === "number" && data > hitung.current) {
            hitung.current = data;
            setJumlah(data);
          }
        });
    };
    const tab = () => {
      if (document.hidden) langgar();
    };
    const layar = () => {
      const aktif = !!document.fullscreenElement;
      setPenuh(aktif);
      if (!aktif) langgar();
    };
    const cegah = (e: Event) => e.preventDefault();
    const dilarang = ["copy", "cut", "paste", "contextmenu", "drop"];

    document.addEventListener("visibilitychange", tab);
    window.addEventListener("blur", langgar);
    document.addEventListener("fullscreenchange", layar);
    dilarang.forEach((n) => document.addEventListener(n, cegah));
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("visibilitychange", tab);
      window.removeEventListener("blur", langgar);
      document.removeEventListener("fullscreenchange", layar);
      dilarang.forEach((n) => document.removeEventListener(n, cegah));
      document.body.style.userSelect = "";
    };
  }, [kunci, kuisId]);

  useEffect(() => {
    if (jumlah >= BATAS) onBatas();
  }, [jumlah, onBatas]);

  if (!peringatan && penuh) return null;

  const lanjutkan = () => {
    setPeringatan(false);
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setPenuh(true)).catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950 p-4">
      <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-xl bg-white p-6 text-center text-slate-900">
        <h2 className="text-lg font-bold text-red-600">
          {jumlah > 0 ? `Pelanggaran ${jumlah} dari ${BATAS}` : "Mode layar penuh"}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Jangan keluar dari halaman ujian. Pada pelanggaran ke-{BATAS}, jawaban otomatis dikumpulkan.
        </p>
        <button type="button" onClick={lanjutkan} className="mt-5 h-11 rounded-lg bg-emerald-600 px-6 text-sm font-bold text-white">
          Lanjutkan ujian
        </button>
      </div>
    </div>
  );
}