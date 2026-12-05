'use client';

import { useEffect, useRef, useState } from 'react';

type DemoVideoProps = {
  src: string;
  title: string;
};

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);

// Matches SlideDeck's SlideVideo: swaps the native fullscreen button for one that fullscreens
// the wrapper div so the custom cursor stays visible in fullscreen on mouse devices.
export default function DemoVideo({ src, title }: DemoVideoProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setCanFullscreen(document.fullscreenEnabled);
    const handleChange = () => setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const toggleFullscreen = () => {
    if (isFullscreen) document.exitFullscreen();
    else wrapperRef.current?.requestFullscreen();
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative aspect-video w-full overflow-hidden bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${isFullscreen ? '' : 'rounded-lg'}`}
    >
      <video
        src={src}
        className="h-full w-full object-contain"
        controls
        controlsList={canFullscreen ? 'nofullscreen' : undefined}
        disablePictureInPicture={canFullscreen}
        playsInline
        preload="metadata"
        aria-label={title}
      />
      {canFullscreen && (
        <button
          type="button"
          onClick={toggleFullscreen}
          className="absolute right-2 top-2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition-colors"
          aria-label={isFullscreen ? 'Exit full screen video' : 'Full screen video'}
          title={isFullscreen ? 'Exit full screen' : 'Full screen'}
        >
          <Icon d={isFullscreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'} />
        </button>
      )}
    </div>
  );
}
