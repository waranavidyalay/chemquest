import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { AppProviders } from "@/components/providers/app-providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://chemquest.app"),
  title: {
    default: "ChemQuest — Element Universe | Gamified Chemistry Lab",
    template: "%s | ChemQuest",
  },
  description:
    "An interactive, gamified chemistry learning universe for ages 10-18+. Explore 118 elements in 3D, build atoms, forge bonds, balance reactions, and save the Chem-Verse from entropy collapse.",
  keywords: [
    "chemistry",
    "periodic table",
    "education",
    "gamified learning",
    "atoms",
    "molecules",
    "Bohr model",
    "chemical reactions",
    "students",
  ],
  authors: [{ name: "ChemQuest Labs" }],
  applicationName: "ChemQuest",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "ChemQuest — Element Universe",
    description:
      "Gamified chemistry learning universe for ages 10-18+. Explore 118 elements in 3D, build atoms, forge bonds, balance reactions.",
    siteName: "ChemQuest",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "ChemQuest — Element Universe",
    description:
      "Explore 118 elements in 3D, build atoms, forge bonds, balance reactions — all while saving the Chem-Verse.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b0f0e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <head>
        {adsenseClient && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        <AppProviders>
          {children}
        </AppProviders>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
