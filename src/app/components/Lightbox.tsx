'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Photo } from '../gallery/photos';

// Full-screen photos: above Next's default of 75 so detail holds up on large screens.
const LIGHTBOX_QUALITY = 85;

type LightboxProps = {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

const SWIPE_THRESHOLD = 50;
const controlClass = 'rounded-full p-3 bg-white/10 hover:bg-white/20 text-white transition-colors';

// A fixed overlay rather than <dialog>: <dialog> renders in the browser's top layer, above the
// custom cursor, which would leave mouse users with no visible cursor (html has cursor: none).
// It's portaled to <body> because the fade-in animation leaves a transform on <section>, and a
// transformed ancestor would make `position: fixed` relative to the section instead of the viewport.
export default function Lightbox({ photos, index, onIndexChange, onClose }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const count = photos.length;
  const photo = photos[index];
  const show = useCallback((next: number) => onIndexChange((next + count) % count), [count, onIndexChange]);

  // Lock page scroll, move focus into the viewer, and hand focus back to the thumbnail on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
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

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm touch-pinch-zoom"
      onClick={closeOnBackdrop}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { swipeStart.current = null; }}
    >
      <div className="flex items-center justify-between p-4 text-white/80">
        <span aria-hidden="true">{index + 1} / {count}</span>
        <span className="sr-only" aria-live="polite">Photo {index + 1} of {count}: {photo.alt}</span>
        <button ref={closeRef} type="button" onClick={onClose} className={controlClass} aria-label="Close photo viewer">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      <div className="relative flex-1 min-h-0 mx-4 sm:mx-20" onClick={closeOnBackdrop}>
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="100vw"
          quality={LIGHTBOX_QUALITY}
          placeholder="blur"
          blurDataURL={photo.blurDataURL}
          className="object-contain"
          priority
        />
      </div>

      <p className="min-h-[3.5rem] p-4 text-center text-white/80">{photo.caption}</p>

      {count > 1 && (
        <>
          <button
            type="button"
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
          <Image key={neighbor.src} src={neighbor.src} alt="" fill sizes="100vw" quality={LIGHTBOX_QUALITY} priority />
        ))}
      </div>
    </div>,
    document.body,
  );
}
