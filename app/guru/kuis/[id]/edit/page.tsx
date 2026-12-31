"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import KuisBuilder from "@/components/ui/kuis-builder";

function Isi() {
  const { id } = useParams<{ id: string }>();
  return <KuisBuilder kuisId={Number(id)} />;
}

export default function EditKuisPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm">Memuat...</p>}>
      <Isi />
    </Suspense>
  );
}