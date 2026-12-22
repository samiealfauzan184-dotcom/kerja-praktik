import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import CursorTrailGate from "@/components/ui/cursor-trail-gate";
import InviteRedirect from "@/components/ui/invite-redirect";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  openGraph: {
    title: "SMKN Pertanian 1 Sukaraja | ISTIMEWA",
    description:
      "Website resmi SMKN Pertanian 1 Sukaraja, Kabupaten Sukabumi.",
    type: "website",
    locale: "id_ID",
    siteName: "SMKN Pertanian 1 Sukaraja",
  },
  title: "SMKN Pertanian 1 Sukaraja | ISTIMEWA",
  description:
    "Website resmi SMKN Pertanian 1 Sukaraja, Kabupaten Sukabumi — sekolah unggul, istimewa, dan siap mencetak generasi masa depan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth scroll-pt-24`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <CursorTrailGate />
        </Suspense>
        <InviteRedirect />
        {children}
      </body>
    </html>
  );
}