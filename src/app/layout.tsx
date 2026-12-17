import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Header from "./components/Header";
import CommandPalette from "./components/CommandPalette";
import CustomCursor from "./components/CustomCursor";
import Footer from "./components/Footer";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_URL } from "@/content/site";
import { THEME_COLORS } from "@/content/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Page and section titles use Newsreader (`font-serif`); body text stays Geist. Newsreader's
// optical-size axis gives large titles finer, higher-contrast shapes automatically. Self-hosted
// rather than from Google Fonts: Google only serves it with the whole 200-800 weight range, a
// 129 KB file loaded on every page, though titles only use 400. These are Google's Latin file
// pinned to one weight each with fontTools, keeping the optical-size axis (56 KB):
//   instancer.instantiateVariableFont(font, {"wght": 400}), saved as woff2.
const newsreader = localFont({
  src: "./fonts/Newsreader-opsz-400.woff2",
  weight: "400",
  variable: "--font-newsreader",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

// The 600 weight, only for the recipe's Nutrition Facts title (`font-serif-semibold`). Not
// preloaded, so other pages never download it.
const newsreaderSemibold = localFont({
  src: "./fonts/Newsreader-opsz-600.woff2",
  weight: "600",
  variable: "--font-newsreader-semibold",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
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

// Picks the theme before first paint so there's no flash: a choice the visitor made with the
// toggle (saved in localStorage) wins; until they make one, follow the device's light/dark
// setting. Light (set on <html> below) stays the fallback without JavaScript. It also adds the
// theme-color tag (the browser bar's color on Android Chrome) for the theme it picked. The tag
// is made here, not rendered by React: React re-renders a <meta> in <head> on hydration and left a
// second, light-colored copy beside the one this script had changed to dark.
const themeScript = `try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t);var m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m);m.setAttribute('content',t==='dark'?'${THEME_COLORS.dark}':'${THEME_COLORS.light}')}catch(e){}`;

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
        className={`${geistSans.variable} ${newsreader.variable} ${newsreaderSemibold.variable} ${geistMono.variable} font-sans antialiased`}
      >
        {/* First in the tab order and hidden until focused, so keyboard users can pass the header. */}
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-5 focus:py-2.5 focus:text-[var(--bg)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-accent"
        >
          Skip to content
        </a>
        <Header />
        <CommandPalette />
        <CustomCursor />
        <div id="content" tabIndex={-1} className="outline-none">{children}</div>
        <Footer />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
