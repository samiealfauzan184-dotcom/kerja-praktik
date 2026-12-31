"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import LoadingAnimasi from "@/components/ui/loading-animasi";

const LAMA = 900; // milidetik

function Lapisan() {
  const [tampil, setTampil] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setTampil(false), LAMA);
    return () => clearTimeout(t);
  }, []);

  if (!tampil) return null;
  return (
    <div className="fixed inset-0 z-[9999] bg-white">
      <LoadingAnimasi />
    </div>
  );
}

function PerHalaman() {
  const pathname = usePathname();
  return <Lapisan key={pathname} />;
}

export default function LoadingGlobal() {
  return (
    <Suspense fallback={null}>
      <PerHalaman />
    </Suspense>
  );
}
