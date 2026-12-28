"use client";

import Image from "next/image";
import { Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { OriginButton } from "@/components/ui/origin-button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export type NavigationSection = {
  title: string;
  href: string;
  isActive?: boolean;
};

type HeaderProps = {
  navigationData: NavigationSection[];
};

// Gulir halus ke section tujuan ("#" = kembali ke atas)
function goTo(href: string) {
  if (href === "#" || href === "") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const id = href.replace(/^#/, "");
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  window.history.replaceState(null, "", href);
}

export default function Header({ navigationData }: HeaderProps) {
  const router = useRouter();

  return (
    // HP: tanpa bar, hanya tombol menu melayang di pojok kanan atas.
    // Tablet/desktop (md ke atas): bar putih dengan 3 kolom (logo | menu | tombol).
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:pointer-events-auto md:sticky md:border-b md:border-emerald-100 md:bg-white md:pt-[env(safe-area-inset-top)] md:dark:bg-background">
      <div className="mx-auto flex max-w-7xl items-center justify-end px-4 sm:px-6 md:grid md:h-16 md:grid-cols-[1fr_auto_1fr] md:gap-4">
        {/* Kolom kiri: logo + nama sekolah (hanya tablet/desktop) */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            goTo("#");
          }}
          className="hidden min-w-0 items-center gap-2.5 text-sm font-bold tracking-tight md:flex md:justify-self-start"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
            <Image
              src="/logo-smkn-1-sukaraja.jpg"
              alt=""
              width={44}
              height={44}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="leading-tight text-emerald-950">
            SMKN Pertanian 1 Sukaraja
            <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-emerald-700 lg:text-xs">
              KABUPATEN SUKABUMI
            </span>
          </span>
        </a>

        {/* Kolom tengah: menu desktop */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex md:justify-self-center"
        >
          {navigationData.map((item) => (
            <OriginButton
              key={item.title}
              aria-current={item.isActive ? "page" : undefined}
              className="h-10 rounded-full border-transparent bg-transparent px-4 text-sm text-foreground dark:border-transparent dark:bg-transparent dark:text-foreground lg:px-5"
              onClick={() => goTo(item.href)}
            >
              {item.title}
            </OriginButton>
          ))}
        </nav>

        {/* Kolom kanan: Login, Buat Akun, dan tombol menu HP */}
        <div className="pointer-events-auto flex items-center gap-2 md:justify-self-end">
          <OriginButton
            className="hidden h-10 rounded-full px-5 text-sm md:inline-flex"
            onClick={() => router.push("/login")}
          >
            Login
          </OriginButton>
          <OriginButton
            className="hidden h-10 rounded-full border-transparent bg-emerald-500 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white md:inline-flex"
            fillClassName="bg-emerald-950 dark:bg-emerald-900"
            onClick={() => router.push("/daftar")}
          >
            Buat Akun
          </OriginButton>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="border-emerald-200 bg-white/95 shadow-md backdrop-blur md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Buka menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-2 px-4">
                {navigationData.map((item) => (
                  <OriginButton
                    key={item.title}
                    aria-current={item.isActive ? "page" : undefined}
                    className="h-11 w-full justify-start rounded-full border-transparent bg-transparent px-5 text-sm text-foreground dark:border-transparent dark:bg-transparent dark:text-foreground"
                    onClick={() => goTo(item.href)}
                  >
                    {item.title}
                  </OriginButton>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-2 px-4">
                <OriginButton
                  className="h-11 w-full rounded-full text-sm"
                  onClick={() => router.push("/login")}
                >
                  Login
                </OriginButton>
                <OriginButton
                  className="h-11 w-full rounded-full border-transparent bg-emerald-500 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white"
                  fillClassName="bg-emerald-950 dark:bg-emerald-900"
                  onClick={() => router.push("/daftar")}
                >
                  Buat Akun
                </OriginButton>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}