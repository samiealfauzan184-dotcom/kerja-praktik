import type { Metadata } from "next";
import AdminDashboard from "@/components/ui/admin-dashboard";

export const metadata: Metadata = {
  title: "Dashboard Admin | KuisSMK",
};

export default function AdminPage() {
  return <AdminDashboard />;
}