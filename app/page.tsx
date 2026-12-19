import type { Metadata } from "next";
import Header, {
  type NavigationSection,
} from "@/components/ui/hero-01-utils/header";
import HeroSection from "@/components/ui/hero-01-utils/hero";
import Sambutan from "@/components/sections/sambutan";
import Fasilitas from "@/components/sections/fasilitas";
import Ppdb from "@/components/sections/ppdb";
import Footer from "@/components/sections/footer";

export const metadata: Metadata = {
  other: { "site-kind": "other", "page-type": "service" },
};

const navigationData: NavigationSection[] = [
  { title: "Beranda", href: "#", isActive: true },
  { title: "Sambutan", href: "#sambutan" },
  { title: "Fasilitas", href: "#fasilitas" },
  { title: "PPDB", href: "#ppdb" },
];

export default function Page() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-emerald-500 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-4 focus:ring-emerald-200"
      >
        Lewati ke konten utama
      </a>
      <Header navigationData={navigationData} />
      <main id="main" tabIndex={-1} className="outline-none">
        <HeroSection />
        <Sambutan />
        <Fasilitas />
        <Ppdb />
      </main>
      <Footer />
    </>
  );
}
