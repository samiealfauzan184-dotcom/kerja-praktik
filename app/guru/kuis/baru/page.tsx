import type { Metadata } from "next";
import KuisBuilder from "@/components/ui/kuis-builder";

export const metadata: Metadata = {
  title: "Buat Kuis | KuisSMK",
};

export default function BuatKuisPage() {
  return <KuisBuilder />;
}
