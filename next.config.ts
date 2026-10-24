import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      // The RetroMP3 page used to live at /projects/mp3player.
      { source: "/projects/mp3player", destination: "/projects/retromp3", permanent: true },
    ];
  },
};

export default nextConfig;
