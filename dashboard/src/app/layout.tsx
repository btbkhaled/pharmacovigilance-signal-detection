import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

import { Footer } from "@/components/footer";
import { MobileNav } from "@/components/mobile-nav";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://pharmacovigilance-signal-detection.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Signal Desk · Pharmacovigilance & Drug Safety",
    template: "%s · Signal Desk",
  },
  description:
    "FAERS pharmacovigilance signal detection: deduplicated case reports, ROR/PRR disproportionality, indication-confounding flags, temporal comparison and serious-outcome NLP triage. Research use only.",
  keywords: [
    "pharmacovigilance",
    "FAERS",
    "drug safety",
    "disproportionality",
    "ROR",
    "PRR",
    "adverse events",
    "MedDRA",
    "signal detection",
  ],
  authors: [{ name: "Khaled Ben Taieb" }],
  openGraph: {
    type: "website",
    url: appUrl,
    title: "Signal Desk · Pharmacovigilance & Drug Safety",
    description:
      "1.47 million deduplicated FAERS cases, disproportionality signals and serious-outcome triage in one auditable workspace.",
    siteName: "Signal Desk",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Signal Desk — pharmacovigilance signal detection.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Signal Desk · Pharmacovigilance & Drug Safety",
    description: "FAERS disproportionality, indication confounding and serious-outcome triage.",
    images: ["/og.png"],
  },
  icons: { icon: "/icon.svg" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f7f4fb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} ${plex.variable}`}>
      <body>
        <div className="relative z-10 flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pb-14">{children}</main>
            <Footer />
          </div>
        </div>
        <MobileNav />
      </body>
    </html>
  );
}
