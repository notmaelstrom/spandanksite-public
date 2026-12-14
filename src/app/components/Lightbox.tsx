'use client';

import Image from './SizedImage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Photo } from '../gallery/photos';
import { THUMB_SIZES } from './galleryImage';
import { isIOS } from './device';
import { lockScroll } from './scrollLock';

type LightboxProps = {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  // View Transition name for the photo frame, so it can grow out of its tile (Gallery.tsx).
  morphName?: string;
};

const SWIPE_THRESHOLD = 50;
// The backdrop's near-black: opaque on iOS (see the backdrop below), 92% everywhere else, where
// the grid shows faintly through it.
const BACKDROP_IOS = 'rgb(8 8 8)';
const BACKDROP = 'rgb(0 0 0 / 0.92)';
const controlClass = 'rounded-full p-3 bg-white/10 hover:bg-white/20 text-white transition-colors';

// Match the photo's displayed box in the viewer so portrait shots on landscape screens download
// 1280 or 1920 instead of 2500. When the viewport is wider than the photo, the viewer's vertical
// chrome (~10%) caps height and therefore width (~90vh * aspect); otherwise width caps at 100vw.
function fullSizes(photo: Photo) {
  const vh = Math.round((photo.width / photo.height) * 900) / 10;
  return `(min-aspect-ratio: ${photo.width}/${photo.height}) ${vh}vh, 100vw`;
}

// A fixed overlay rather than <dialog>: <dialog> renders in the browser's top layer, above the
// custom cursor, which would leave mouse users with no visible cursor (html has cursor: none).
// It's portaled to <body> because the fade-in animation leaves a transform on <section>, and a
// transformed ancestor would make `position: fixed` relative to the section instead of the viewport.
export default function Lightbox({ photos, index, onIndexChange, onClose, morphName }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  // The photo it opened on: only that one gets the tile's cached copy underneath (see below), so
  // stepping through photos doesn't download thumbnail-size copies the grid never showed.
  const [openedOn] = useState(() => photos[index]?.src);

  const count = photos.length;
  const photo = photos[index];
  const show = useCallback((next: number) => onIndexChange((next + count) % count), [count, onIndexChange]);

  // Lock page scroll, move focus into the viewer, and hand focus back to the thumbnail on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeRef.current?.focus();

    return () => {
      unlock();
      // preventScroll: a tile partly off screen was scrolled fully into view, jumping the page.
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        show(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        show(index - 1);
      } else if (e.key === 'Tab' && dialogRef.current) {
        // Keep Tab cycling through the viewer's buttons.
        const buttons = Array.from(dialogRef.current.querySelectorAll<HTMLButtonElement>('button'));
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [index, show, onClose]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') swipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || e.pointerType !== 'touch') return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? index + 1 : index - 1);
    }
  };

  const closeOnBackdrop = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const neighbors = count > 1 ? [photos[(index + 1) % count], photos[(index - 1 + count) % count]] : [];

  const backdrop = isIOS() ? BACKDROP_IOS : BACKDROP;

  return createPortal(
    <>
    {/* The backdrop is its own empty element, and the viewer above it has no background.
        On iOS it is fully opaque on purpose. iOS 26 Safari colors its toolbars from the background
        of a fixed element covering the screen, and an opaque backdrop gets the top and bottom bars
        painted in exactly its color, so the viewer reads as one surface edge to edge. A
        see-through one let the grid show faintly above the URL bar but not behind it, a visible
        split at the bottom, and left the top bar in the page color. Elsewhere it stays 92%, so the
        grid shows faintly behind the photo.
        The backdrop takes on the photo's own color: its signature color (photos.ts) mixed into the
        near-black, so night shots sit on the warm glow of their lights and sunsets on dark amber.
        It eases between photos as you step through. No backdrop blur: behind 92% it couldn't be
        seen, but it was a full-screen filter the GPU redrew every frame of the grow-out and the
        color fade. */}
    <div
      aria-hidden="true"
      data-lightbox-fade
      data-lightbox-backdrop
      style={{ backgroundColor: photo.color ? `color-mix(in srgb, ${photo.color} 20%, ${backdrop})` : backdrop }}
      className="fixed inset-0 z-[100] transition-[background-color] duration-500"
    />
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[100] flex flex-col touch-pinch-zoom"
      onClick={closeOnBackdrop}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { swipeStart.current = null; }}
    >
      <div data-lightbox-fade className="flex items-center justify-between p-4 text-white/80">
        <span aria-hidden="true">{index + 1} / {count}</span>
        <span className="sr-only" aria-live="polite">Photo {index + 1} of {count}: {photo.alt}</span>
        <button ref={closeRef} type="button" onClick={onClose} className={controlClass} aria-label="Close photo viewer">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      {/* A size container, so the frame inside can be exactly the photo's displayed size (the
          largest box of its shape that fits). Clicks around the frame close the viewer; the frame
          itself is the photo, which keeps the focus-bracket cursor and grows out of its tile. */}
      <div className="relative flex-1 min-h-0 mx-4 sm:mx-20 flex items-center justify-center [container-type:size]" onClick={closeOnBackdrop}>
        <div
          key={photo.src}
          data-lightbox-frame
          data-cursor="focus"
          data-cursor-steady
          className="relative"
          style={{
            width: `min(100cqw, calc(100cqh * ${photo.width / photo.height}))`,
            height: `min(100cqh, calc(100cqw * ${photo.height / photo.width}))`,
            viewTransitionName: morphName,
          }}
        >
          {/* The copy the grid already downloaded (same src and sizes), shown at once
              from cache under the full-size photo, so opening never starts from a blur. */}
          {photo.src === openedOn && (
            <Image src={photo.src} alt="" fill sizes={THUMB_SIZES} variant="thumb" placeholder="blur" blurDataURL={photo.blurDataURL} className="object-cover" aria-hidden="true" data-lightbox-thumb />
          )}
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={fullSizes(photo)}
            variant="full"
            placeholder={photo.src === openedOn ? 'empty' : 'blur'}
            blurDataURL={photo.blurDataURL}
            className="object-cover"
            preload
          />
        </div>
      </div>

      {/* Where the keyboard hints show (bottom right, mouse devices), the caption keeps clear of
          them with the same padding on both sides, so a long caption stays centered and never
          runs under them. */}
      <p data-lightbox-fade className="min-h-[3.5rem] p-4 text-center text-white/80 [@media(hover:hover)_and_(pointer:fine)]:px-[13.5rem]">{photo.caption}</p>

      {/* Keyboard hints for mouse users; touch devices swipe and tap instead. */}
      <div data-lightbox-fade className="pointer-events-none absolute bottom-5 right-5 hidden items-center gap-3 font-mono text-[11px] text-white/45 [@media(hover:hover)_and_(pointer:fine)]:flex" aria-hidden="true">
        {count > 1 && (
          <span className="flex items-center gap-1.5">
            <kbd className="lightbox-kbd">←</kbd>
            <kbd className="lightbox-kbd">→</kbd>
            browse
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <kbd className="lightbox-kbd">esc</kbd>
          close
        </span>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            data-lightbox-fade
            onClick={() => show(index - 1)}
            className={`${controlClass} absolute left-2 sm:left-4 top-1/2 -translate-y-1/2`}
            aria-label="Previous photo"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M12.5 4l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            data-lightbox-fade
            onClick={() => show(index + 1)}
            className={`${controlClass} absolute right-2 sm:right-4 top-1/2 -translate-y-1/2`}
            aria-label="Next photo"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M7.5 4l6 6-6 6" />
            </svg>
          </button>
        </>
      )}

      {/* Preload the neighbors so arrow keys and swipes feel instant. */}
      <div className="hidden" aria-hidden="true">
        {neighbors.map(neighbor => (
          <Image key={neighbor.src} src={neighbor.src} alt="" fill sizes={fullSizes(neighbor)} variant="full" preload />
        ))}
      </div>
    </div>
    </>,
    document.body,
  );
}
