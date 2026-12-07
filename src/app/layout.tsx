import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import CustomCursor from "./components/CustomCursor";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/content/recipes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Makes the link preview images' URLs absolute. Next fills each page's og:title and
  // og:description from its own title and description.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Spandan Kottakota",
    template: "%s | Spandan Kottakota",
  },
  description:
    "Electrical Engineering student at UC San Diego working on embedded systems, digital design, FPGAs, ASICs and PCB design.",
  openGraph: {
    siteName: "Spandan Kottakota",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
  },
};

// Light is the default (set on <html> below); this applies a saved choice before first paint
// so dark-mode visitors don't see a light flash.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <Header />
        <CustomCursor />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
