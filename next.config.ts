import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Next 16 otherwise adds a block to AGENTS.md telling coding agents to follow the upgrade
    // reminders it prints during dev and build. Upgrades are the owner's call. (The separate
    // agent-rules block, pointing agents to Next's bundled docs, is kept.)
    agentUpgrade: false,
  },
  // Pages that read photos at build time (the gallery, recipe and detail pages, through sharp and
  // fs) made file tracing copy all of public/ into every server function. Functions never read them
  // at request time (public/ is served from the CDN, and every page is prerendered), and with the
  // photo sizes added one function passed Vercel's 250 MB limit. The build's cache stays out too.
  outputFileTracingExcludes: {
    "*": ["public/**/*", ".next/cache/**/*"],
  },
  images: {
    // The site's own photos don't use the image optimizer: scripts/sized-images.mjs makes their
    // sizes at build time and SizedImage serves them (Vercel's Hobby plan includes 5,000
    // transformations a month, and the gallery used them up in Dec 2026). Only Spotify's album art
    // and artist photos still go through it, so these settings are for those.
    // WebP only: AVIF alongside it doubled the transformations for every image and width.
    formats: ["image/webp"],
    // Keep optimized images for 31 days rather than refetching and re-making them.
    minimumCacheTTL: 2678400,
    // Album art and artist photos on the jukebox page.
    remotePatterns: [{ protocol: "https", hostname: "i.scdn.co" }],
  },
  async headers() {
    return [
      // Photo sizes made at build time. Files in public/ are otherwise served with max-age=0, which
      // makes browsers recheck every photo on each visit. A day, since a replaced photo keeps its name.
      { source: "/_sized/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      // Platen's build output. File names carry a content hash, so they never change.
      { source: "/platen/assets/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Unlisted personal tool: keep it out of search results.
      { source: "/platen/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/platen", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async rewrites() {
    return [
      // Platen (platen-app/) is a separate Vite app built into public/platen. Serving its
      // index.html at /platen keeps it outside the site's layout (header, cursor, palette).
      { source: "/platen", destination: "/platen/index.html" },
    ];
  },
  async redirects() {
    return [
      // The RetroMP3 page used to live at /projects/mp3player.
      { source: "/projects/mp3player", destination: "/projects/retromp3", permanent: true },
      // The skill filter moved from the home page to /work; keeps shared filtered links
      // (/?skill=fpga#experience) working. The query string and #fragment carry over.
      { source: "/", has: [{ type: "query", key: "skill" }], destination: "/work", permanent: true },
    ];
  },
};

export default nextConfig;
