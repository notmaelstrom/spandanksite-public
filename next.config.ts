import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Album art and artist photos on the jukebox page.
    remotePatterns: [{ protocol: "https", hostname: "i.scdn.co" }],
  },
  async redirects() {
    return [
      // The RetroMP3 page used to live at /projects/mp3player.
      { source: "/projects/mp3player", destination: "/projects/retromp3", permanent: true },
    ];
  },
};

export default nextConfig;
