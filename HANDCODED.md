# spandanksite — Before AI (Hand-Coded Baseline)

This document captures what `spandanksite` looked like before I started using Claude Code (Oct 24, 2026) and Antigravity (Dec 5, 2026) — specifically everything I built on my own across the first **31 commits** (`bdba459` on Oct 5, 2025 through `2651cbe` on Oct 10, 2025).

The core look, layout, typography, frosted-glass cards, custom cursor, typing hero, and portfolio structure that the site still uses today all came from this original hand-coded version.

---

## Tech Stack (Original)

- **Framework:** Next.js `15.1.6` (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS `3.4.1` + custom CSS variables and animations in `src/app/globals.css`
- **Fonts:** `Geist` and `Geist Mono` via `next/font/google`
- **Server:** Custom Node HTTP wrapper (`server.js`) alongside standard Next.js routing
- **Original package name:** `traesite`

---

## Visual Design & Interactive Effects I Coded

All of these lived in `src/app/globals.css`, `src/app/page.tsx`, and `src/app/components/Header.tsx`:

- **Theme system:** Dark mode by default (black-to-charcoal radial gradient with blue `#60a5fa` hover accents) plus a working Light mode toggle (`data-theme="light"`) driven by CSS variables (`--foreground-rgb`, `--background-start-rgb`, `--text-primary`, `--text-secondary`, `--text-hover`).
- **Custom inverting cursor:** A circular `20px` cursor element (`.cursor`) using `mix-blend-mode: difference` and `backdrop-filter: invert(1)` that followed the mouse, scaled up (`1.5×`) over links and buttons, shrank (`0.8×`) on click, and hid when leaving the viewport.
- **Typing hero animation:** A typewriter loop cycling through four taglines with a blinking caret (`.typing-text`):
  - `"an Electrical Engineering Student."`
  - `"an Undergraduate Researcher."`
  - `"a Robotics Enthusiast."`
  - `"a Photographer."`
- **Signature styling patterns (still used on the site today):**
  - `font-light` gradient headings (`bg-gradient-to-r ... bg-clip-text text-transparent`)
  - Animated `.hover-underline` effect on headings and links
  - Frosted-glass cards (`.group` with `backdrop-filter: blur(8px)`, translucent borders/shadows, and a `-5px` hover lift)
  - Staggered `fadeInUp` entrance animations on each section (`nth-child` delays)
  - Scroll-driven `.parallax-section` offsets (`--scroll-offset`)

---

## Navigation (`src/app/components/Header.tsx`)

- Fixed translucent glass header (`backdrop-blur-md`) with the `SK` monogram linking home.
- Desktop navigation bar with smooth-scroll anchor links: **About**, **Experience**, **Projects**, and **Contact**.
- Scroll-spy `useEffect` that tracked `window.scrollY` against each section's `offsetTop`/`offsetHeight` to highlight the active nav link.
- `🌙` / `🌞` theme toggle button updating `data-theme` and root CSS variables.

---

## Pages & Content I Built

### Home Page (`src/app/page.tsx`)
A single-page portfolio with five sections:

1. **Hero:** Gradient `"Spandan Kottakota"` title + animated `"I'm ..."` typing tagline.
2. **About:** Short bio covering UC San Diego Electrical Engineering (Class of 2027, 4.0 GPA) and C, C++, Python, JavaScript, and hardware design.
3. **Experience** (4 clickable frosted-glass cards with bullet points and inline skill tags):
   - **Undergraduate Researcher — Electrical Engineering Department** (`Jan 2025 – June 2025`): Verilog RTL Lorenz Attractor with VGA output on an Arty-S7 FPGA, plus QIF neuron integration with Dr. David Parent.
   - **Undergraduate Researcher — Project Engineering Success** (`Sep 2023 – Dec 2024`): Chip design outreach program and a 4-bit Stochastic Multiplier ASIC in Wokwi/Verilog fabricated via TinyTapeout (`3.25×` more gate-efficient).
   - **Designer/Builder on Electrical Team — Spartan Racing Formula SAE** (`Sep 2023 – May 2024`): Dashboard breakout PCB component selection, soldering, testing, and housing integration.
   - **Programming Intern — CallHealth** (`June 2022 – Aug 2022`): Python + Tesseract + Google Vision medical-record OCR automation (`93.33%` time reduction, `90%` labor reduction).
4. **Projects** (3 clickable cards):
   - **To-Go Bot:** Autonomous delivery robot navigation system (`80.67%` higher accuracy), Raspberry Pi, Python, hardware design.
   - **News Network:** Android news aggregation app using News API, Java, Android Studio, and Figma.
   - **mp3 player:** Early work-in-progress placeholder card (later expanded into RetroMP3).
5. **Contact:** Direct links to Email, LinkedIn, GitHub, and Instagram.

### Dedicated Detail Pages (5 routes)
Each entry had its own standalone Next.js App Router page:
- `/experience/ee-research` (`src/app/experience/ee-research/page.tsx`)
- `/experience/project-engineering-success` (`src/app/experience/project-engineering-success/page.tsx`)
- `/projects/togobot` (`src/app/projects/togobot/page.tsx`)
- `/projects/newsnetwork` (`src/app/projects/newsnetwork/page.tsx`)
- `/projects/mp3player` (`src/app/projects/mp3player/page.tsx`)

*(Spartan Racing and CallHealth were already on the home page, with their detail pages left to be filled in later.)*

---

## What Was Added Later with Claude Code & Antigravity

For contrast, everything added after commit `2651cbe` (starting with PR #2 on Oct 24, 2026) built on top of this foundation:
- Refactoring into shared components (`DetailPage`, `CustomCursor`, `TypingText`) and server-rendered pages
- Coffee Cream light-default palette, terracotta dark accent, WCAG AA contrast tokens, mobile menu, and custom 404 page
- Interactive Skills filter with URL sync and ATS-oriented tags
- Photography Gallery with masonry grid, lightbox, and EXIF-stripping pipeline
- Spotify Jukebox (`NowPlaying` turntable + top tracks/artists)
- Recipes section with interactive batch scaling and full-screen Cooking Mode
- Custom vector `SlideDeck` viewer, `DemoVideo` player, and PDF report viewer
- Newer entries: General Atomics MagNAV capstone, RISC-V SoC, AirAmp, Multi-Rail Buck Power Supply, and Room-Aware Music Controller
- A first visit follows the device's light/dark setting (the toggle's saved choice wins after that), with the Android browser bar matching the theme
- A `/work` page with every card, a `/resume` viewer, and quick search (`Ctrl+K`)
- Pinch and button zoom for photos, slide decks and the resume, and photo sizes made at build time instead of by Vercel's image optimizer
- A camera-themed gallery: a light meter that reads the hovered photo and the filtered set, a film-strip color barcode with one frame per photo, autofocus-bracket cursor over photos, photos that grow out of their tiles into a color-tinted viewer, contact-sheet hover, and camera-style filters
