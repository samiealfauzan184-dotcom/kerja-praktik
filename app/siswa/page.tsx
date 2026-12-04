import type { Metadata } from "next";
import SiswaDashboard from "@/components/ui/siswa-dashboard";

export const metadata: Metadata = {
  title: "Dashboard Siswa | KuisSMK",
};

export default function SiswaPage() {
  return <SiswaDashboard />;
}