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
const behavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

function goTo(href: string) {
  if (href === "#" || href === "") {
    window.scrollTo({ top: 0, behavior: behavior() });
    return;
  }
  const id = href.replace(/^#/, "");
  document.getElementById(id)?.scrollIntoView({ behavior: behavior() });
  window.history.replaceState(null, "", href);
}

export default function Header({ navigationData }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-100 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-24 max-w-7xl items-center justify-between px-4 sm:px-6">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            goTo("#");
          }}
          className="flex min-w-0 items-center gap-3 text-sm font-bold tracking-tight sm:gap-4 sm:text-base"
        >
          <Image
            src="/logo-smkn-1-sukaraja.jpg"
            alt="Lambang SMKN Pertanian 1 Sukaraja"
            width={96}
            height={96}
            className="h-16 w-16 shrink-0 bg-transparent object-contain mix-blend-multiply sm:h-20 sm:w-20"
            priority
          />
          <span className="max-w-[155px] leading-tight text-emerald-950 sm:max-w-none">
            SMKN Pertanian 1 Sukaraja
            <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-emerald-700 sm:text-xs">
              KABUPATEN SUKABUMI
            </span>
          </span>
        </a>

        {/* Menu desktop */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {navigationData.map((item) => (
            <OriginButton
              key={item.title}
              aria-current={item.isActive ? "page" : undefined}
              className="h-10 rounded-full border-transparent bg-transparent px-5 text-sm text-foreground dark:border-transparent dark:bg-transparent dark:text-foreground"
              onClick={() => goTo(item.href)}
            >
              {item.title}
            </OriginButton>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <OriginButton
            className="hidden h-10 rounded-full px-5 text-sm sm:inline-flex"
            onClick={() => router.push("/login")}
          >
            Login
          </OriginButton>
          <OriginButton
            className="hidden h-10 rounded-full border-transparent bg-emerald-500 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-white sm:inline-flex"
            fillClassName="bg-emerald-950 dark:bg-emerald-900"
            onClick={() => router.push("/daftar")}
          >
            Buat Akun
          </OriginButton>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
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