import type { Config } from "tailwindcss";

export default {
  content: ["./src/app/**/*.{js,ts,jsx,tsx,mdx}"],
  future: {
    // Keep hover styles from sticking after a tap on touch screens.
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      // Page shells fill the screen minus the footer's height (components/Footer.tsx: a 16px
      // line plus pb-8), so short pages end with the footer on screen instead of scrolling for it.
      minHeight: {
        page: 'calc(100vh - 3rem)',
      },
      // Theme-aware colors; values live in globals.css.
      colors: {
        primary: "var(--text-primary)",
        secondary: "var(--text-secondary)",
        "heading-end": "var(--heading-end)",
        body: "var(--text-body)",
        "body-hover": "var(--text-body-hover)",
        muted: "var(--text-muted)",
        accent: "var(--accent)",
        pill: "var(--pill-bg)",
        "pill-hover": "var(--pill-bg-hover)",
        "pill-text": "var(--pill-text)",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-newsreader)", "Georgia", "ui-serif", "serif"],
        "serif-semibold": ["var(--font-newsreader-semibold)", "Georgia", "ui-serif", "serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
