import type { Metadata } from "next";
import AuthCard from "@/components/ui/auth-card";

export const metadata: Metadata = {
  title: "Login | KuisSMK",
};

export default function LoginPage() {
  return <AuthCard mode="login" />;
}
