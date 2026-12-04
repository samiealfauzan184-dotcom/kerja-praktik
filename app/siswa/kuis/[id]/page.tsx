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
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Memuat...
        </div>
      }
    >
      <KuisRunner />
    </Suspense>
  );
}