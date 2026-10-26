# spandanksite

My personal website: **[spandan.kottakota.com](https://spandan.kottakota.com)**

I'm Spandan Kottakota, an Electrical Engineering student at UC San Diego (Class of 2027). I work on embedded systems, digital design (Verilog, FPGAs, ASICs) and PCB design. This site collects my experience, projects, photography and what I'm listening to.

## What's on the site

### Home
A single page with an About section, my Experience, my Projects and contact links. Each experience and project card opens its own page with more detail and the technologies used.

- **Experience:** Engineering Team Lead on a General Atomics–sponsored capstone building an autonomous magnetic-mapping rover (ongoing); undergraduate research on a Lorenz Attractor FPGA/VGA design and a 4-bit stochastic multiplier ASIC; Spartan Racing Formula SAE; a programming internship at CallHealth.
- **Projects:** RetroMP3 (ESP32 MP3 player), AirAmp (Bluetooth speaker amplifier), To-Go Bot (autonomous delivery robot navigation) and News Network (Android news app).

### Gallery
My photography in a masonry grid, newest first, with a full-screen viewer. Before a photo is committed, a script strips its location, timestamps and other private metadata and resizes it. Only the camera and lens info is kept.

### Jukebox
What I'm listening to, live from Spotify:
- **Now Playing:** a record with the album art that spins while I'm listening and shows the last played song when I'm not.
- **Top Tracks and Top Artists** from the last four weeks, refreshed hourly.

### Design
- Light and dark themes. The light theme is the default and borrows its cream-and-terracotta palette from the Bearded Theme Coffee Cream VS Code theme. Your choice is remembered.
- A custom cursor on mouse devices.
- Works at phone widths, keeps text contrast at WCAG AA, and respects reduced-motion settings.

## Planned

- Filtering the gallery by camera
- Upgrading to Next.js 16

## Built with

Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS, deployed on Vercel. Photos are processed with `sharp`, and the Jukebox uses the Spotify Web API.

## Running locally

```bash
npm install
npm run dev        # http://localhost:3000
```

The Jukebox needs Spotify credentials in `.env.local` (run `npm run spotify-auth -- <client id> <client secret>` once). Without them it shows a fallback message and the rest of the site works normally. See [CLAUDE.md](CLAUDE.md) for the full development notes.
