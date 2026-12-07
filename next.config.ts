import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Vercel's Hobby plan includes 5,000 image transformations a month, and every cache miss or
    // expired entry costs one. WebP only: AVIF alongside it doubled the transformations for every
    // image and width.
    formats: ["image/webp"],
    // Keep optimized images for 31 days. Files in public/ are served with max-age=0, so the cache
    // fell back to Next 15's 60-second minimum and each photo was re-made a minute after its last
    // view. A changed photo gets a new cache entry anyway (local images are keyed by content hash).
    minimumCacheTTL: 2678400,
    // 75 is the default; 90 is the gallery grid, 85 the lightbox. Next 16 rejects qualities not listed here.
    qualities: [75, 85, 90],
    // Album art and artist photos on the jukebox page.
    remotePatterns: [{ protocol: "https", hostname: "i.scdn.co" }],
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
