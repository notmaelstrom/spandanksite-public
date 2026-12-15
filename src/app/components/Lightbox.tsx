'use client';

import Image from './SizedImage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Photo } from '../gallery/photos';
import { THUMB_SIZES } from './galleryImage';
import { isIOS } from './device';
import { lockScroll } from './scrollLock';
import ShareButton from './ShareButton';

type LightboxProps = {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  // View Transition name for the photo frame, so it can grow out of its tile (Gallery.tsx).
  morphName?: string;
  // The link to one photo. Given (the gallery), the viewer has a share button.
  shareUrl?: (photo: Photo) => string;
};

const SWIPE_THRESHOLD = 50;
// Zoom: pinch, double-tap or double-click, the wheel (and trackpad pinch), the + / - buttons and
// keys. Up to 4x; a double-tap goes to 2.5x and the buttons step by 2x.
const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const ZOOM_STEP = 2;
const DOUBLE_TAP_MS = 300;

type Point = { x: number; y: number };
// The stage's transform: translate(x, y) scale(s) from its top-left corner, for the photo `src`.
type Zoom = { src: string; s: number; x: number; y: number };
// Where things sit, read once per photo (and again after a resize) instead of on every move: a
// layout read right after writing the stage's transform forces the browser to restyle and lay
// out synchronously, up to 120 times a second during a pinch. `left`/`top` place the viewing area
// on screen, `w`/`h` are its size, and `f*` the photo frame's box inside it (none of these change
// with the zoom, which is only a transform).
type Geometry = { src: string; left: number; top: number; w: number; h: number; fx: number; fy: number; fw: number; fh: number };
const SETTLE_MS = 150; // a wheel or Safari trackpad pinch counts as finished after this long idle
type Gesture =
  | { kind: 'pinch'; start: Zoom; d0: number; m0: Point }
  | { kind: 'pan'; start: Zoom; p0: Point }
  | { kind: 'swipe'; p0: Point };

const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// The backdrop's near-black: opaque on iOS (see the backdrop below), 92% everywhere else, where
// the grid shows faintly through it.
const BACKDROP_IOS = 'rgb(8 8 8)';
const BACKDROP = 'rgb(0 0 0 / 0.92)';
const controlClass = 'rounded-full p-3 bg-white/10 hover:bg-white/20 text-white transition-colors';
const zoomClass = `${controlClass} disabled:opacity-35 disabled:hover:bg-white/10`;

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
export default function Lightbox({ photos, index, onIndexChange, onClose, morphName, shareUrl }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  // The live zoom, written straight to the stage's style while a gesture runs (no re-render per
  // move); `shown` follows it when a gesture settles, for the buttons and the sharper file.
  const zoom = useRef<Zoom>({ src: '', s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  // A drag, pan or pinch happened since the last press, so the click it ends in mustn't close.
  const moved = useRef(false);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const [shown, setShown] = useState({ src: '', scale: 1, sharp: false });
  const geometry = useRef<Geometry | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  // The photo it opened on: only that one gets the tile's cached copy underneath (see below), so
  // stepping through photos doesn't download thumbnail-size copies the grid never showed.
  const [openedOn] = useState(() => photos[index]?.src);

  const count = photos.length;
  const photo = photos[index];
  const show = useCallback((next: number) => onIndexChange((next + count) % count), [count, onIndexChange]);
  const scale = shown.src === photo.src ? shown.scale : 1;
  // Once zoomed, the photo asks for its largest file (and keeps it), so it stays sharp up close.
  const sharp = shown.src === photo.src && shown.sharp;

  // A zoom belongs to one photo: stepping to another starts it at 1x (the stage is keyed by src).
  const current = useCallback(
    (): Zoom => (zoom.current.src === photo.src ? zoom.current : { src: photo.src, s: 1, x: 0, y: 0 }),
    [photo.src],
  );

  const measure = useCallback((): Geometry | null => {
    const cached = geometry.current;
    if (cached?.src === photo.src) return cached;
    const region = regionRef.current;
    const frame = frameRef.current;
    if (!region || !frame) return null;
    const r = region.getBoundingClientRect();
    geometry.current = {
      src: photo.src,
      left: r.left,
      top: r.top,
      w: region.clientWidth,
      h: region.clientHeight,
      fx: frame.offsetLeft,
      fy: frame.offsetTop,
      fw: frame.offsetWidth,
      fh: frame.offsetHeight,
    };
    return geometry.current;
  }, [photo.src]);

  useEffect(() => {
    const forget = () => { geometry.current = null; };
    window.addEventListener('resize', forget);
    return () => {
      window.removeEventListener('resize', forget);
      window.clearTimeout(settleTimer.current);
    };
  }, []);

  // Write a zoom to the stage. It's kept in bounds: a photo larger than the viewing area always
  // covers it (no panning off into the backdrop), a smaller one stays centered. While zoomed the
  // area clips the photo, so it never slides over the top bar; at 1x nothing is clipped, since the
  // iOS grow-out (Gallery.tsx) flies the frame in from its tile anywhere on screen.
  // `settle: false` is a step in a running gesture: only the style is written, and the stage gets
  // its own compositor layer so moving it doesn't repaint the photo. Settling drops the layer (so
  // the photo is redrawn sharp at its new size; a layer kept on would stay a scaled-up bitmap) and
  // updates React state once, for the buttons and the larger file.
  const apply = useCallback((next: Zoom, animate: boolean, settle = true) => {
    const stage = stageRef.current;
    const region = regionRef.current;
    const g = measure();
    if (!stage || !region || !g) return;
    const s = Math.min(MAX_ZOOM, Math.max(1, next.s));
    const axis = (t: number, size: number, offset: number, length: number) =>
      s * length <= size
        ? (size - s * length) / 2 - s * offset
        : Math.min(-s * offset, Math.max(size - s * (offset + length), t));
    const z = s === 1
      ? { src: next.src, s, x: 0, y: 0 }
      : {
          src: next.src,
          s,
          x: axis(next.x, g.w, g.fx, g.fw),
          y: axis(next.y, g.h, g.fy, g.fh),
        };
    zoom.current = z;
    stage.style.transition = animate && !reducedMotion() ? 'transform 250ms cubic-bezier(0.2, 0, 0, 1)' : 'none';
    stage.style.transform = z.s === 1 ? '' : `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
    stage.style.willChange = settle ? '' : 'transform';
    region.style.overflow = z.s === 1 ? '' : 'hidden';
    if (settle) setShown(prev => ({ src: z.src, scale: z.s, sharp: z.s > 1 || (prev.src === z.src && prev.sharp) }));
  }, [measure]);

  // Zoom to `s`, keeping the photo point under `p` (in the viewing area's pixels) where it is.
  const zoomTo = useCallback((s: number, p: Point, animate: boolean, settle = true) => {
    const z = current();
    const cx = (p.x - z.x) / z.s;
    const cy = (p.y - z.y) / z.s;
    apply({ src: z.src, s, x: p.x - s * cx, y: p.y - s * cy }, animate, settle);
  }, [apply, current]);

  // Wheel and Safari trackpad pinches arrive as a stream of events with no clear end: each one
  // only moves the stage, and the zoom settles once they stop.
  const settleSoon = useCallback(() => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => apply(current(), false), SETTLE_MS);
  }, [apply, current]);

  // Converts a pointer's screen position into the viewing area's pixels.
  const toArea = useCallback((clientX: number, clientY: number): Point | null => {
    const g = measure();
    return g && { x: clientX - g.left, y: clientY - g.top };
  }, [measure]);

  const zoomStep = useCallback((factor: number) => {
    const g = measure();
    if (!g) return;
    const s = current().s * factor;
    zoomTo(s < 1.01 ? 1 : s, { x: g.w / 2, y: g.h / 2 }, true);
  }, [current, measure, zoomTo]);

  // Every close leaves 1x first, so the shrink back into the tile (a View Transition, or the iOS
  // flight) measures the photo's normal box.
  const close = useCallback(() => {
    if (current().s > 1) apply({ src: photo.src, s: 1, x: 0, y: 0 }, false, false);
    onClose();
  }, [apply, current, onClose, photo.src]);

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
        // Escape steps out of a zoom before it closes the viewer.
        if (current().s > 1) apply({ src: photo.src, s: 1, x: 0, y: 0 }, true);
        else close();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomStep(ZOOM_STEP);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomStep(1 / ZOOM_STEP);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        show(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        show(index - 1);
      } else if (e.key === 'Tab' && dialogRef.current) {
        // Keep Tab cycling through the viewer's buttons.
        const buttons = Array.from(dialogRef.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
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
  }, [index, show, close, current, apply, zoomStep, photo.src]);

  // The wheel zooms at the pointer (a trackpad pinch arrives as a wheel with ctrlKey, in smaller
  // steps). Not a React handler: it has to be non-passive to stop the browser zooming the page.
  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = toArea(e.clientX, e.clientY);
      if (!p) return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      const s = current().s * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.002));
      zoomTo(s < 1.01 ? 1 : s, p, false, false);
      settleSoon();
    };
    region.addEventListener('wheel', onWheel, { passive: false });
    return () => region.removeEventListener('wheel', onWheel);
  }, [current, zoomTo, toArea, settleSoon]);

  // Safari's gesture events. On iPhone and iPad they'd start Safari's own page zoom despite
  // touch-action, so they're always cancelled, and the pinch itself comes through the pointer
  // handlers below. On a Mac trackpad they are the pinch (Safari sends no ctrl-wheel), so with no
  // touch pointers down they drive the zoom, anchored at the pointer.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    type SafariGesture = Event & { scale: number; clientX: number; clientY: number };
    let start = 1;
    const onStart = (e: Event) => {
      e.preventDefault();
      start = current().s;
    };
    const onChange = (e: Event) => {
      e.preventDefault();
      if (pointers.current.size > 0) return;
      const g = e as SafariGesture;
      const p = toArea(g.clientX, g.clientY);
      if (!p) return;
      const s = start * g.scale;
      zoomTo(s < 1.01 ? 1 : s, p, false, false);
      settleSoon();
    };
    dialog.addEventListener('gesturestart', onStart);
    dialog.addEventListener('gesturechange', onChange);
    dialog.addEventListener('gestureend', onChange);
    return () => {
      dialog.removeEventListener('gesturestart', onStart);
      dialog.removeEventListener('gesturechange', onChange);
      dialog.removeEventListener('gestureend', onChange);
    };
  }, [current, zoomTo, toArea, settleSoon]);

  const local = (e: React.PointerEvent): Point => toArea(e.clientX, e.clientY) ?? { x: e.clientX, y: e.clientY };

  // One handler set for every gesture: two fingers pinch (anchored between them, so they can pan
  // as they pinch), one finger or the mouse pans a zoomed photo, and at 1x a finger swipes to the
  // next photo. A quick second tap or click on the photo zooms in, or back out when zoomed.
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const z = current();
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: 'pinch', start: z, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: mid(a, b) };
      moved.current = true;
    } else if (pointers.current.size === 1) {
      moved.current = false;
      gesture.current = z.s > 1 ? { kind: 'pan', start: z, p0: p } : e.pointerType === 'touch' ? { kind: 'swipe', p0: p } : null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      const m = mid(a, b);
      const s = Math.min(MAX_ZOOM, Math.max(1, (g.start.s * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0));
      const cx = (g.m0.x - g.start.x) / g.start.s;
      const cy = (g.m0.y - g.start.y) / g.start.s;
      apply({ src: g.start.src, s, x: m.x - s * cx, y: m.y - s * cy }, false, false);
    } else {
      const dx = p.x - g.p0.x;
      const dy = p.y - g.p0.y;
      if (Math.hypot(dx, dy) > 8) moved.current = true;
      if (g.kind === 'pan') apply({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }, false, false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    const p = local(e);

    if (g?.kind === 'pinch') {
      // Lifting one finger hands over to a pan with the other; a pinch let go near 1x snaps there.
      const z = current();
      const settled = z.s < 1.05 ? { src: z.src, s: 1, x: 0, y: 0 } : z;
      apply(settled, settled !== z);
      const [rest] = [...pointers.current.values()];
      gesture.current = rest && settled.s > 1 ? { kind: 'pan', start: zoom.current, p0: rest } : null;
      return;
    }
    gesture.current = null;
    if (g?.kind === 'pan') apply(current(), false);

    if (g?.kind === 'swipe') {
      const dx = p.x - g.p0.x;
      const dy = p.y - g.p0.y;
      if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
        show(dx < 0 ? index + 1 : index - 1);
        return;
      }
    }
    if (moved.current) return;

    const last = lastTap.current;
    if (last && e.timeStamp - last.t < DOUBLE_TAP_MS && Math.hypot(p.x - last.x, p.y - last.y) < 30) {
      lastTap.current = null;
      if (current().s > 1) apply({ src: photo.src, s: 1, x: 0, y: 0 }, true);
      else if (frameRef.current?.contains(e.target as Node)) zoomTo(TAP_ZOOM, p, true);
    } else {
      lastTap.current = { t: e.timeStamp, x: p.x, y: p.y };
    }
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
  };

  const closeOnBackdrop = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !moved.current) close();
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
      className="fixed inset-0 z-[100] flex flex-col touch-none"
      onClick={closeOnBackdrop}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      // A mouse drag on the photo would start the browser's image drag-and-drop, which cancels
      // the pointer and stops a pan after its first move.
      onDragStart={e => e.preventDefault()}
    >
      <div data-lightbox-fade className="flex items-center justify-between p-4 text-white/80">
        <span aria-hidden="true">{index + 1} / {count}</span>
        <span className="sr-only" aria-live="polite">Photo {index + 1} of {count}: {photo.alt}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => zoomStep(1 / ZOOM_STEP)} disabled={scale <= 1} className={zoomClass} aria-label="Zoom out">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="M12.5 12.5L17 17M6 8.5h5" />
            </svg>
          </button>
          <button type="button" onClick={() => zoomStep(ZOOM_STEP)} disabled={scale >= MAX_ZOOM} className={zoomClass} aria-label="Zoom in">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="M12.5 12.5L17 17M6 8.5h5M8.5 6v5" />
            </svg>
          </button>
          {shareUrl && <ShareButton key={photo.src} getUrl={() => shareUrl(photo)} className={controlClass} />}
          <button ref={closeRef} type="button" onClick={close} className={controlClass} aria-label="Close photo viewer">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
      </div>

      {/* A size container, so the frame inside can be exactly the photo's displayed size (the
          largest box of its shape that fits). Inside it the stage carries the zoom (the frame's own
          transform is left to the grow-out). Clicks around the frame close the viewer; the frame
          itself is the photo, which keeps the focus-bracket cursor and grows out of its tile. */}
      <div ref={regionRef} className="relative flex-1 min-h-0 mx-4 sm:mx-20 [container-type:size]">
        <div key={photo.src} ref={stageRef} className="absolute inset-0 flex items-center justify-center origin-top-left" onClick={closeOnBackdrop}>
        <div
          ref={frameRef}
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
            sizes={sharp ? '2500px' : fullSizes(photo)}
            variant="full"
            placeholder={photo.src === openedOn ? 'empty' : 'blur'}
            blurDataURL={photo.blurDataURL}
            className="object-cover"
            preload
          />
        </div>
        </div>
      </div>

      {/* Where the keyboard hints show (bottom right, mouse devices from 1024px), the caption keeps
          clear of them with the same padding on both sides, so a long caption stays centered and
          never runs under them. Narrower windows get no hints: the padding there squeezed the
          caption into a tall strip, which also shrank the photo. */}
      <p data-lightbox-fade className="min-h-[3.5rem] p-4 text-center text-white/80 [@media(hover:hover)_and_(pointer:fine)_and_(min-width:1024px)]:px-[13.5rem]">{photo.caption}</p>

      {/* Keyboard hints for mouse users; touch devices swipe and tap instead. */}
      <div data-lightbox-fade className="pointer-events-none absolute bottom-5 right-5 hidden items-center gap-3 font-mono text-[11px] text-white/45 [@media(hover:hover)_and_(pointer:fine)_and_(min-width:1024px)]:flex" aria-hidden="true">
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
