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

const navBtn =
  "h-10 rounded-none border-2 border-transparent bg-transparent px-4 text-sm font-extrabold uppercase tracking-wide text-black dark:border-transparent dark:bg-transparent dark:text-black";
const btnLogin =
  "rounded-none border-2 border-black bg-white text-sm font-extrabold uppercase tracking-wide text-black shadow-[3px_3px_0_0_#000] dark:border-black dark:bg-white dark:text-black";
const btnDaftar =
  "rounded-none border-2 border-black bg-lime-300 text-sm font-extrabold uppercase tracking-wide text-black shadow-[3px_3px_0_0_#000] dark:border-black dark:bg-lime-300 dark:text-black";

export default function Header({ navigationData }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 w-full border-b-4 border-black bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-24 sm:px-6">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            goTo("#");
          }}
          className="flex min-w-0 items-center gap-2.5 sm:gap-4"
        >
          <Image
            src="/logo-smkn-1-sukaraja.jpg"
            alt="Lambang SMKN Pertanian 1 Sukaraja"
            width={96}
            height={96}
            className="h-12 w-12 shrink-0 bg-transparent object-contain mix-blend-multiply sm:h-20 sm:w-20"
            priority
          />
          <span className="max-w-[155px] text-sm font-black uppercase leading-tight tracking-tight text-black sm:max-w-none sm:text-lg">
            SMKN Pertanian 1 Sukaraja
            <span className="mt-1 block w-fit bg-black px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-lime-300 sm:text-xs">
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
              className={`${navBtn} ${item.isActive ? "border-black bg-lime-300" : ""}`}
              fillClassName="bg-black"
              onClick={() => goTo(item.href)}
            >
              {item.title}
            </OriginButton>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <OriginButton
            className={`hidden h-10 px-5 sm:inline-flex ${btnLogin}`}
            fillClassName="bg-black"
            onClick={() => router.push("/login")}
          >
            Login
          </OriginButton>
          <OriginButton
            className={`hidden h-10 px-5 sm:inline-flex ${btnDaftar}`}
            fillClassName="bg-black"
            onClick={() => router.push("/daftar")}
          >
            Buat Akun
          </OriginButton>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="touch-manipulation rounded-none border-2 border-black bg-lime-300 text-black shadow-[3px_3px_0_0_#000] hover:bg-lime-400 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Buka menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="border-l-4 border-black bg-white">
              <SheetHeader>
                <SheetTitle className="font-black uppercase tracking-wide">Menu</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-2 px-4">
                {navigationData.map((item) => (
                  <OriginButton
                    key={item.title}
                    aria-current={item.isActive ? "page" : undefined}
                    className={`${navBtn} h-12 w-full justify-start border-black`}
                    fillClassName="bg-black"
                    onClick={() => goTo(item.href)}
                  >
                    {item.title}
                  </OriginButton>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-3 px-4">
                <OriginButton
                  className={`h-12 w-full ${btnLogin}`}
                  fillClassName="bg-black"
                  onClick={() => router.push("/login")}
                >
                  Login
                </OriginButton>
                <OriginButton
                  className={`h-12 w-full ${btnDaftar}`}
                  fillClassName="bg-black"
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
