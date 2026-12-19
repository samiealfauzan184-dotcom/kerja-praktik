"use client";

import { usePathname } from "next/navigation";
import CursorTrail from "@/components/ui/cursor-trail";

// Cursor trail tidak ditampilkan di halaman admin dan guru
export default function CursorTrailGate() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/guru")) return null;
  return <CursorTrail />;
}
