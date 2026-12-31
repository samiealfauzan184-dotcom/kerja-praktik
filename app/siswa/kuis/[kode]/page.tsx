import LoadingAnimasi from "@/components/ui/loading-animasi";
import { Suspense } from "react";
import type { Metadata } from "next";
import KuisRunner from "@/components/ui/kuis-runner";

export const metadata: Metadata = {
  title: "Kerjakan Kuis | KuisSMK",
};

export default function KerjakanKuisPage() {
  return (
    <Suspense
      fallback={
        <LoadingAnimasi />
      }
    >
      <KuisRunner />
    </Suspense>
  );
}