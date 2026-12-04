import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CursorTrail from "@/components/ui/cursor-trail";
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
  title: "SMKN Pertanian 1 Sukaraja | ISTIMEWA",
  description:
    "Website resmi SMKN Pertanian 1 Sukaraja, Kabupaten Sukabumi — sekolah unggul, istimewa, dan siap mencetak generasi masa depan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col">
        <CursorTrail />
        <InviteRedirect />
        {children}
      </body>
    </html>
  );
}