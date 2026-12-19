# spandanksite

My personal website: **[spandan.kottakota.com](https://spandan.kottakota.com)**

I'm Spandan Kottakota, an Electrical Engineering student at UC San Diego (Class of 2027). I work on embedded systems, digital design (Verilog, FPGAs, ASICs) and PCB design. This site collects my experience, projects, photography, recipes and what I'm listening to.

## What's on the site

### Home
An About section, a few pinned Experience and Projects cards, and contact links, over a faint copper circuit board whose traces light up near the mouse and carry the occasional pulse. Clicking my headshot three times sets off an easter egg.

### Experience & Projects
Every card on one page, with a Skills filter (RTL design, FPGAs, embedded systems and so on) that narrows both lists and keeps the choice in the link, so a filtered view can be shared. Each card opens its own page with more detail, the technologies used and, for some, the slides or demo video.

- **Experience:** Engineering Team Lead on a General Atomics–sponsored capstone building an autonomous magnetic-mapping rover (ongoing); undergraduate research on a Lorenz Attractor FPGA/VGA design and a 4-bit stochastic multiplier ASIC; Spartan Racing Formula SAE; a programming internship at CallHealth.
- **Projects:** RetroMP3 (ESP32 MP3 player), a RISC-V SoC on an FPGA (in progress, UVM verification planned), Webcam Studio (computational photo and video for laptop webcams), Platen (a typewriter-style writing app), a Room-Aware Music Controller (TinyML on an ESP32-S3), a TinyML AirPods case detector, AirAmp (Bluetooth speaker amplifier), a multi-rail buck power supply for Texas Instruments, To-Go Bot (autonomous delivery robot navigation) and News Network (Android news app).

A few projects have write-ups, longer pieces on one problem: why the Tiny Tapeout multiplier failed, making the rover's first magnetic map, and why typing set off the room-aware controller's knock detector.

### Resume
Both versions of my resume (digital design & RTL, embedded & hardware) in a viewer with zoom and fullscreen, plus the PDFs to download.

### Gallery
My photography in a masonry grid, newest first, with the page themed around a camera:

- **Light meter:** the line under the title is an exposure scale that wakes up with a little needle dance, then meters whatever photo you hover (night shots read under, bright skies over) and the average of whatever you've filtered to.
- **Film strip:** a caption with the frame count, years and cameras, and a strip of film with one colored frame per photo, in each photo's signature color. Click a frame to open that photo.
- **Filters:** by subject, camera and year, styled like camera readouts (focus brackets on the selected choice, frame-counter counts, years as a film camera's date stamp). On phones they live in a bottom sheet.
- **Viewing:** over a photo the cursor becomes autofocus brackets. Opening one grows it out of its spot in the grid into a full-screen viewer tinted with the photo's own color, and closing shrinks it back. Photos zoom up to 4x by pinching, scrolling or double-tapping, and each one has its own link to share.

Before a photo is committed, a script strips its location, timestamps and other private metadata and resizes it. Only the camera and lens info is kept. Each build then makes the sizes the site serves (640 to 2500 px WebP), so phones get small files and photos never go through Vercel's image optimizer and its monthly limit. The full-screen versions, on every screen size, carry a small "© Spandan Kottakota" in the corner and a copyright tag, while the grid stays clean.

### Jukebox
What I'm listening to, live from Spotify:
- **Now Playing:** a record with the album art that spins while I'm listening and shows the last played song when I'm not.
- **Top Tracks and Top Artists** for the last four weeks, six months or year, refreshed about hourly.

### Recipes
Recipes I've made, with a batch-size switch that rescales every amount and a full-screen cooking mode that walks through the steps with built-in timers and keeps the screen awake. Each one has an estimated Nutrition Facts label per serving.

### Platen
**[spandan.kottakota.com/platen](https://spandan.kottakota.com/platen)** is a typewriter-style writing app I built for drafting with an outline open beside the page: serif type, typewriter scrolling, synthesized key sounds, word budgets per section, Word and Markdown import and export, and optional sync to a folder in your own Google Drive. It runs entirely in the browser with no server, and has its own [About page](https://spandan.kottakota.com/platen/about) and [privacy policy](https://spandan.kottakota.com/platen/privacy). Its source isn't part of this public copy.

### Design
- Light and dark themes. The light theme borrows its cream-and-terracotta palette from the Bearded Theme Coffee Cream VS Code theme. On a first visit the site follows your device's light or dark setting; once you flip the switch yourself (a little schematic switch and LED, with a click), your choice is remembered.
- Quick search from any page with `Ctrl+K`, `⌘K` or `/`.
- Slides in a viewer of the site's own, sharp at any size, with zoom, fullscreen and videos that play in place.
- A custom cursor on mouse devices.
- Works at phone widths, keeps text contrast at WCAG AA, respects reduced-motion settings, and keeps its animations light enough for slow machines.
- Link previews with their own images for every page.

## Planned

- Showing each photo's camera settings (shutter speed, aperture, ISO, lens) in the gallery viewer

## How I built this

I hand-coded the first version of this site and first deployed it in October 2025, after a few earlier drafts that never went live. It had the layout, the frosted-glass cards, the custom cursor, the typing hero and the light and dark themes. [HANDCODED.md](HANDCODED.md) covers what that version had, and its last commit is tagged `og-handwritten`.

Since October 2026 I've built on it with AI coding tools, Claude Code and later Google's Antigravity with Gemini. I decide what gets built and how it should look and feel, and I review and test every change, on my own phone too, before it goes live. The tools write most of the code for those changes.

## Built with

Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS, deployed on Vercel. Photos are processed with `sharp`, and the Jukebox uses the Spotify Web API. Platen is a separate Vite + React app, kept out of this public copy.

## Running locally

```bash
npm install
npm run dev        # http://localhost:3000
```

The Jukebox needs Spotify credentials in `.env.local` (run `npm run spotify-auth -- <client id> <client secret>` once). Without them it shows a fallback message and the rest of the site works normally.

This public copy leaves out my photos, slide decks, resume PDFs, project media and Platen's source, so it's here to read rather than to build and run. The live site has everything.
