import type { Metadata } from "next";
import AuthCard from "@/components/ui/auth-card";

export const metadata: Metadata = {
  title: "Login Guru | KuisSMK",
};

export default function LoginGuruPage() {
  return <AuthCard mode="login" role="guru" />;
}
