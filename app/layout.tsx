import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});



export const metadata: Metadata = {
  metadataBase: new URL("https://monugorasbhandar.shop"),

  title: "Monu Goras Bhandar | Goras Ghee Online | Buy Pure Ghee – Monu Goras Bhandar",

  description:
    "Buy Goras Ghee online from Monu Goras Bhandar. Explore quality ghee and traditional Goras products with doorstep delivery across India.",

  alternates: {
    canonical: "/",
  },

  keywords: [
    "Goras Ghee",
    "Goras",
    "Goras Ghee online",
    "buy Ghee online",
    "pure Ghee",
    "Desi Ghee",
    "Ghee online India",
    "Monu Goras Bhandar",
    "Ghee Online at Best Prices"
  ],

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },

  verification: {
    google: "F_AcaF4Vc9pSVuLJUu8t0ppmAZGKBpSjInxSLu6sL3Y",
  },

  openGraph: {
    title: "Goras Ghee Online | Monu Goras Bhandar",
    description:
      "Shop Goras Ghee and traditional Goras products online with delivery across India.",
    url: "https://monugorasbhandar.shop",
    siteName: "Monu Goras Bhandar",
    type: "website",
    images: [
      {
        url: "/favicon.ico",
        width: 1200,
        height: 630,
        alt: "Monu Goras Bhandar – Goras Ghee",
      },
    ],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* {children} */}
        <Toaster />
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
