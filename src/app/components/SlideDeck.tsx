'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

// Matches the files written by scripts/fetch-slides.mjs (src/content/slides/<name>.json).
// Media positions and sizes are percentages of the slide. `kind` is 'loop' (a GIF, as a silent
// looping MP4; also the default, for manifests written before videos were supported) or 'video'
// (an MP4 with sound and controls, from a Drive or YouTube video).
type SlideMedia = {
  kind?: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number[];
  autoplay?: boolean;
  loop?: boolean;
};

export type SlideDeckData = {
  source?: string; // The Google Slides or PDF link; decks without one hide the "Open" button.
  sourceLabel?: string;
  aspect?: number[]; // Defaults to 16:9; portrait documents can pass e.g. [612, 792].
  paper?: boolean; // Gives transparent-background PDF SVGs a white page in light mode and calm gray in dark mode.
  slides: { src: string; alt: string; media?: SlideMedia[]; overlay?: string }[];
};

type SlideDeckProps = {
  deck: SlideDeckData;
  title: string;
};

const SWIPE_THRESHOLD = 50;
const BAR_HEIGHT = '3rem';
const ZOOM_STEPS = [1, 1.6, 2.2] as const;
const buttonClass = 'p-1.5 sm:p-2 rounded-full text-pill-text hover:bg-pill-hover disabled:opacity-40 disabled:hover:bg-transparent transition-colors';

// Keeps clicks, swipes and key presses on a playable video from also changing the slide.
const keepInside = {
  onClick: (e: React.MouseEvent) => e.stopPropagation(),
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
  onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation(),
};

// Only the current slide's media is mounted, so a video stops when you leave its slide.
function SlideMediaItem({ media, slideNumber }: { media: SlideMedia; slideNumber: number }) {
  const style = {
    left: `${media.x}%`,
    top: `${media.y}%`,
    width: `${media.width}%`,
    height: `${media.height}%`,
    borderRadius: media.radius ? `${media.radius[0]}% / ${media.radius[1]}%` : undefined,
  };

  if (media.kind === 'video') {
    return (
      <SlideVideo
        src={media.src}
        style={style}
        label={`Video on slide ${slideNumber}`}
        autoplay={media.autoplay}
        loop={media.loop}
      />
    );
  }

  return <video src={media.src} className="absolute object-fill" style={style} autoPlay loop muted playsInline aria-hidden="true" />;
}

// A video with sound and controls. Its own fullscreen button is swapped for one that makes the
// wrapper fullscreen instead of the <video>: a <video> can't hold the custom cursor, so the native
// button would leave mouse users with no cursor. Where the Fullscreen API is missing (iPhone),
// the native button stays.
function SlideVideo({
  src,
  style,
  label,
  autoplay,
  loop,
}: {
  src: string;
  style: React.CSSProperties;
  label: string;
  autoplay?: boolean;
  loop?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only, read after hydration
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
    <div ref={wrapperRef} className="absolute overflow-hidden bg-black" style={style} {...keepInside}>
      <video
        src={src}
        className="h-full w-full object-contain"
        controls
        controlsList={canFullscreen ? 'nofullscreen' : undefined}
        disablePictureInPicture={canFullscreen}
        autoPlay={autoplay}
        muted={autoplay}
        loop={loop}
        playsInline
        preload="metadata"
        aria-label={label}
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

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);

// A slide viewer with its own control bar, in place of Google's embed. Click the slide or use the
// arrow keys to step through; fullscreen uses the Fullscreen API, or a fixed overlay where that's
// missing (iPhone Safari).
export default function SlideDeck({ deck, title }: SlideDeckProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [overlayFullscreen, setOverlayFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || overlayFullscreen;
  const zoom = deck.paper ? ZOOM_STEPS[zoomIndex] : 1;

  const count = deck.slides.length;
  const slide = deck.slides[index];
  const show = useCallback((next: number) => {
    setIndex(Math.min(Math.max(next, 0), count - 1));
    const el = viewportRef.current;
    if (el && (el.scrollTop || el.scrollLeft)) el.scrollTo({ top: 0, left: 0 });
  }, [count]);

  useEffect(() => {
    // Also true while one of the deck's videos is fullscreen, so the deck doesn't re-lay out behind it.
    const handleChange = () => {
      const fullscreen = document.fullscreenElement;
      setNativeFullscreen(!!fullscreen && !!rootRef.current?.contains(fullscreen));
    };
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  useEffect(() => {
    if (!overlayFullscreen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, [overlayFullscreen]);

  const toggleFullscreen = () => {
    if (nativeFullscreen) document.exitFullscreen();
    else if (overlayFullscreen) setOverlayFullscreen(false);
    else if (document.fullscreenEnabled && rootRef.current) rootRef.current.requestFullscreen();
    else setOverlayFullscreen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLSelectElement) return;
    const actions: Record<string, () => void> = {
      ArrowRight: () => show(index + 1),
      ArrowDown: () => show(index + 1),
      PageDown: () => show(index + 1),
      ' ': () => show(index + 1),
      ArrowLeft: () => show(index - 1),
      ArrowUp: () => show(index - 1),
      PageUp: () => show(index - 1),
      Home: () => show(0),
      End: () => show(count - 1),
      f: toggleFullscreen,
      Escape: () => setOverlayFullscreen(false),
    };
    const action = actions[e.key];
    if (action && !(e.key === ' ' && e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      action();
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom > 1) return;
    if (e.pointerType === 'touch') swipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (zoom > 1 || !start || e.pointerType !== 'touch') return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? index + 1 : index - 1);
  };

  const stepZoom = (delta: number) => {
    setZoomIndex(i => Math.min(Math.max(i + delta, 0), ZOOM_STEPS.length - 1));
  };

  const [aspectW, aspectH] = deck.aspect ?? [16, 9];
  const sourceLabel = deck.sourceLabel ?? 'Open in Google Slides';
  const neighbors = [deck.slides[index + 1], deck.slides[index - 1]].filter(Boolean);

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="slide deck"
      aria-label={title}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`flex flex-col overflow-hidden bg-pill focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
        isFullscreen
          ? 'bg-black'
          : deck.paper
            ? '-mx-5 sm:mx-0 rounded-md sm:rounded-lg border border-[var(--card-border)] shadow-[var(--card-shadow)]'
            : 'rounded-lg'
      } ${overlayFullscreen ? 'fixed inset-0 z-[100]' : ''}`}
    >
      <div
        ref={viewportRef}
        style={!isFullscreen && deck.paper ? { aspectRatio: `${aspectW} / ${aspectH}` } : undefined}
        className={`min-h-0 ${
          isFullscreen
            ? zoom > 1
              ? 'flex-1 overflow-auto overscroll-contain'
              : 'flex flex-1 items-center justify-center'
            : deck.paper
              ? zoom > 1
                ? 'w-full overflow-auto overscroll-contain'
                : 'w-full overflow-hidden'
              : 'flex'
        }`}
      >
        <div
          className={`relative ${zoom > 1 ? 'touch-auto' : 'w-full touch-pan-y'} ${deck.paper ? 'bg-white slide-paper' : 'slide-surface'}`}
          // In fullscreen (at 1x), fit the whole slide above the bar; when zoomed on a paper doc,
          // scale the vector SVG width so native 2D scroll/pan stays razor sharp.
          style={{
            width: zoom > 1 ? `${zoom * 100}%` : undefined,
            aspectRatio: `${aspectW} / ${aspectH}`,
            maxWidth: isFullscreen && zoom === 1 ? `calc((100dvh - ${BAR_HEIGHT}) * ${aspectW} / ${aspectH})` : undefined,
          }}
          onClick={() => {
            if (zoom === 1) show(index + 1);
          }}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { swipeStart.current = null; }}
        >
          {/* Slides are vector SVGs, sharp at any size; unoptimized so Next doesn't rasterize or re-compress them. */}
          <Image key={slide.src} src={slide.src} alt={slide.alt} fill unoptimized className="object-contain" preload={index === 0} />
          {slide.media?.map(media => (
            <SlideMediaItem key={media.src} media={media} slideNumber={index + 1} />
          ))}
          {slide.overlay && (
            <Image src={slide.overlay} alt="" fill unoptimized className="object-contain pointer-events-none" aria-hidden="true" />
          )}
          {/* Hidden copies of the neighboring slides so stepping through doesn't wait on the network. */}
          {neighbors.map(neighbor => (
            <Image key={neighbor.src} src={neighbor.src} alt="" fill unoptimized className="invisible" aria-hidden="true" />
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 bg-pill text-pill-text" style={{ height: BAR_HEIGHT }}>
        <button type="button" onClick={() => show(index - 1)} disabled={index === 0} className={buttonClass} aria-label="Previous slide">
          <Icon d="M12.5 4l-6 6 6 6" />
        </button>
        <label className="flex items-center gap-1 text-xs sm:text-sm tabular-nums">
          <span className="sr-only">Go to slide</span>
          <select
            value={index}
            onChange={e => show(Number(e.target.value))}
            className="rounded bg-pill hover:bg-pill-hover py-1 pl-1.5 sm:pl-2 transition-colors"
          >
            {deck.slides.map((_, i) => (
              <option key={i} value={i}>{i + 1}</option>
            ))}
          </select>
          <span aria-hidden="true">/ {count}</span>
        </label>
        <button type="button" onClick={() => show(index + 1)} disabled={index === count - 1} className={buttonClass} aria-label="Next slide">
          <Icon d="M7.5 4l6 6-6 6" />
        </button>
        <span className="sr-only" aria-live="polite">Slide {index + 1} of {count}</span>

        {deck.paper && (
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              disabled={zoomIndex === 0}
              className={buttonClass}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Icon d="M5 10h10" />
            </button>
            <button
              type="button"
              onClick={() => setZoomIndex(i => (i === 0 ? 1 : 0))}
              className="px-1.5 py-1 rounded-full font-mono text-xs tabular-nums text-pill-text hover:bg-pill-hover transition-colors"
              aria-label={zoom === 1 ? 'Zoom in to 160%' : 'Reset zoom to 100%'}
              title={zoom === 1 ? 'Zoom in' : 'Reset zoom'}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              disabled={zoomIndex === ZOOM_STEPS.length - 1}
              className={buttonClass}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Icon d="M10 5v10M5 10h10" />
            </button>
          </div>
        )}

        {deck.source && (
          deck.paper ? (
            <a
              href={deck.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-xs sm:text-sm text-pill-text hover:bg-pill-hover transition-colors ml-1"
              aria-label={sourceLabel}
              title={sourceLabel}
            >
              PDF <span aria-hidden="true">↗</span>
            </a>
          ) : (
            <a
              href={deck.source}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonClass} ml-auto`}
              aria-label={sourceLabel}
              title={sourceLabel}
            >
              <Icon d="M11 4h5v5M16 4l-7 7M14 12v4H4V6h4" />
            </a>
          )
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          className={`${buttonClass} ${deck.source || deck.paper ? '' : 'ml-auto'}`}
          aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
          title={isFullscreen ? 'Exit full screen (f)' : 'Full screen (f)'}
        >
          <Icon d={isFullscreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'} />
        </button>
      </div>
    </div>
  );
}
