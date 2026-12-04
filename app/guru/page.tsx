import type { Metadata } from "next";
import GuruDashboard from "@/components/ui/guru-dashboard";

export const metadata: Metadata = {
  title: "Dashboard Guru | KuisSMK",
};

export default function GuruPage() {
  return <GuruDashboard />;
}
