"use client";

import { useEffect, useRef } from "react";
import { getSupabase } from "@/lib/supabase";

// Kirim jawaban sementara ke server setiap 5 detik bila ada perubahan
export default function SimpanDraf({ kuisId, jawaban }: { kuisId: number; jawaban: object }) {
  const terbaru = useRef(jawaban);
  const terkirim = useRef("");

  useEffect(() => {
    terbaru.current = jawaban;
  }, [jawaban]);

  useEffect(() => {
    const simpan = async () => {
      const teks = JSON.stringify(terbaru.current);
      if (teks === terkirim.current) return;
      const { error } = await getSupabase().rpc("simpan_draf", {
        p_kuis_id: kuisId,
        p_jawaban: terbaru.current,
      });
      if (!error) terkirim.current = teks;
    };
    const id = setInterval(() => void simpan(), 5000);
    window.addEventListener("online", simpan);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", simpan);
    };
  }, [kuisId]);

  return null;
}