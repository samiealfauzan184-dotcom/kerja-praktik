import type { Metadata } from "next";
import AuthCard from "@/components/ui/auth-card";

export const metadata: Metadata = {
  title: "Buat Akun | KuisSMK",
};

export default function DaftarPage() {
  return <AuthCard mode="daftar" />;
}
