"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function InviteRedirect() {
  const router = useRouter();
  useEffect(() => {
    const h = window.location.hash;
    if (h.includes("access_token") && /type=(invite|recovery)/.test(h)) {
      router.replace(`/atur-sandi${h}`);
    }
  }, [router]);
  return null;
}