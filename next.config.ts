import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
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
