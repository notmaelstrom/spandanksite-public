import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

// Zoom for the resume and the slide decks: the bar's buttons step
// through STEPS, and two fingers (or a trackpad pinch) zoom freely up to MAX, anchored between them.
// The page is zoomed by its real width, so the vector text stays sharp and panning is the region's
// own scrolling. Only during a pinch is it a transform, since re-laying out and redrawing the page
// on every move would stutter; letting go turns it into the width and scroll position it matches.
const STEPS = [1, 1.6, 2.2];
const MAX = 4;
const SETTLE_MS = 150; // a trackpad pinch counts as finished after this long idle

type Point = { x: number; y: number };
// A running pinch: the page's box and the fingers' midpoint when it began (screen pixels), the
// region's box, the page's width at 1x, and the page's current left, top and width in the region.
type Pinch = { rect: DOMRect; start: Point; area: DOMRect; cw: number; ch: number; fit: number; left: number; top: number; width: number };
type SafariGesture = Event & { scale: number; clientX: number; clientY: number };

// Zoom holds at exactly 1 until the fingers are past SNAP, then catches up by twice that, so a pinch
// back to 1x lands there by itself and nothing has to snap after letting go. `unsnap` is the inverse.
const SNAP = 0.03;
const snap = (z: number) => (z >= 1 + 2 * SNAP ? z : Math.max(1, 2 * z - 1 - 2 * SNAP));
const unsnap = (z: number) => (z >= 1 + 2 * SNAP || z <= 1 ? z : (z + 1 + 2 * SNAP) / 2);

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
// Centered while it fits, otherwise always covering the region: where the layout will put it.
const place = (at: number, size: number, room: number) => (size <= room ? (room - size) / 2 : clamp(at, room - size, 0));

export function usePageZoom(
  region: RefObject<HTMLElement | null>,
  page: RefObject<HTMLElement | null>,
  { isFullscreen, onPinch }: { isFullscreen: boolean; onPinch?: () => void },
) {
  // `width` is the page's width as a share of the region's. It only differs from `zoom` after a pinch
  // in fullscreen, where the page at 1x can be narrower than the region, and only holds there.
  const [state, setState] = useState({ zoom: 1, width: 1, isFullscreen });
  const { zoom } = state;
  const width = state.isFullscreen === isFullscreen ? state.width : zoom;
  const setZoom = useCallback((next: number) => setState({ zoom: next, width: next, isFullscreen }), [isFullscreen]);

  const pinched = useRef(onPinch);
  useEffect(() => {
    pinched.current = onPinch;
  });

  useEffect(() => {
    const regionEl = region.current;
    const pageEl = page.current;
    if (!regionEl || !pageEl) return;
    let pinch: Pinch | null = null;
    let distance = 0;
    let gestureScale = 1;
    let timer: number | undefined;

    const begin = (start: Point) => {
      if (pageEl.contains(document.fullscreenElement)) return; // a slide's video is fullscreen over the page
      const rect = pageEl.getBoundingClientRect();
      const area = regionEl.getBoundingClientRect();
      const { clientWidth: cw, clientHeight: ch } = regionEl;
      const fit = Math.min(cw, isFullscreen ? (ch * rect.width) / rect.height : cw);
      pinch = { rect, start, area, cw, ch, fit, left: rect.left - area.left, top: rect.top - area.top, width: rect.width };
      pageEl.style.transition = 'none'; // the site's 300ms one would trail the fingers
      pageEl.style.transformOrigin = '0 0';
      pageEl.style.willChange = 'transform';
      pinched.current?.();
    };

    // `scale` is relative to the page's size when the pinch began.
    const move = (scale: number, at: Point) => {
      if (!pinch) return;
      const { rect, start, area, cw, ch, fit } = pinch;
      const next = Math.min(fit * snap(unsnap(rect.width / fit) * scale), Math.max(fit * MAX, rect.width));
      const k = next / rect.width;
      pinch.width = next;
      pinch.left = place(at.x - k * (start.x - rect.left) - area.left, next, cw);
      pinch.top = place(at.y - k * (start.y - rect.top) - area.top, rect.height * k, ch);
      const dx = pinch.left + area.left - rect.left;
      const dy = pinch.top + area.top - rect.top;
      pageEl.style.transform = `translate(${dx}px, ${dy}px) scale(${k})`;
    };

    const end = () => {
      window.clearTimeout(timer);
      if (!pinch) return;
      const { left, top, width: size, fit, cw } = pinch;
      pinch = null;
      const settled = size / fit < 1.005 ? 1 : size / fit;
      flushSync(() => setState({ zoom: settled, width: settled === 1 ? 1 : size / cw, isFullscreen }));
      pageEl.style.transform = pageEl.style.transformOrigin = pageEl.style.willChange = '';
      const rect = pageEl.getBoundingClientRect();
      const area = regionEl.getBoundingClientRect();
      regionEl.scrollLeft += rect.left - area.left - left;
      regionEl.scrollTop += rect.top - area.top - top;
      pageEl.style.transition = ''; // only now the page has been measured without its transform
    };

    // Touch events rather than pointer events: cancelling a two-finger touchmove is what keeps the
    // browser from scrolling with it, while one finger is left to scroll as usual.
    const fingers = (e: TouchEvent) => {
      const [a, b] = [e.touches[0], e.touches[1]];
      return {
        gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        mid: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
      };
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      end();
      const { gap, mid } = fingers(e);
      distance = gap;
      begin(mid);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length < 2) return;
      if (e.cancelable) e.preventDefault();
      const { gap, mid } = fingers(e);
      move(gap / distance, mid);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) end();
    };

    // A trackpad pinch: a wheel with ctrlKey in Chrome, Edge and Firefox, gesture events in Safari on
    // a Mac. iPhones send gesture events alongside the touches; there they're only cancelled, or
    // Safari zooms the whole page.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const at = { x: e.clientX, y: e.clientY };
      if (!pinch) {
        begin(at);
        gestureScale = 1;
      }
      gestureScale *= Math.exp(-e.deltaY * 0.01);
      move(gestureScale, at);
      window.clearTimeout(timer);
      timer = window.setTimeout(end, SETTLE_MS);
    };
    let touching = false;
    const onTouches = (e: TouchEvent) => {
      touching = e.touches.length > 0;
    };
    const onGesture = (e: Event) => {
      e.preventDefault();
      if (touching) return;
      const { scale, clientX: x, clientY: y } = e as SafariGesture;
      if (e.type === 'gesturestart') begin({ x, y });
      else if (e.type === 'gesturechange') move(scale, { x, y });
      else end();
    };

    // The region's scrollbars are hidden (.zoom-region: classic ones popped in when a zoom ended and
    // took space, so the page jumped), so a mouse pans by dragging.
    let drag: { x: number; y: number; left: number; top: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || (e.target as Element).closest('video, button, a')) return;
      if (regionEl.scrollWidth <= regionEl.clientWidth && regionEl.scrollHeight <= regionEl.clientHeight) return;
      drag = { x: e.clientX, y: e.clientY, left: regionEl.scrollLeft, top: regionEl.scrollTop };
      regionEl.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (drag && !pinch) regionEl.scrollTo(drag.left + drag.x - e.clientX, drag.top + drag.y - e.clientY);
    };
    const onPointerEnd = () => {
      drag = null;
    };
    const onDragStart = (e: Event) => e.preventDefault(); // the browser's own image drag would cancel it

    const controller = new AbortController();
    const active = { passive: false, signal: controller.signal };
    for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) {
      regionEl.addEventListener(type, onTouches, { passive: true, signal: controller.signal });
    }
    regionEl.addEventListener('pointerdown', onPointerDown, active);
    regionEl.addEventListener('pointermove', onPointerMove, active);
    regionEl.addEventListener('pointerup', onPointerEnd, active);
    regionEl.addEventListener('pointercancel', onPointerEnd, active);
    regionEl.addEventListener('dragstart', onDragStart, active);
    regionEl.addEventListener('touchstart', onTouchStart, active);
    regionEl.addEventListener('touchmove', onTouchMove, active);
    regionEl.addEventListener('touchend', onTouchEnd, active);
    regionEl.addEventListener('touchcancel', onTouchEnd, active);
    regionEl.addEventListener('wheel', onWheel, active);
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) regionEl.addEventListener(type, onGesture, active);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      pageEl.style.transition = pageEl.style.transform = pageEl.style.transformOrigin = pageEl.style.willChange = '';
    };
  }, [region, page, isFullscreen]);

  const larger = STEPS.find(step => step > zoom + 0.01);
  const smaller = STEPS.findLast(step => step < zoom - 0.01);
  return {
    zoom,
    pageWidth: `${width * 100}%`,
    zoomIn: larger === undefined ? null : () => setZoom(larger),
    zoomOut: smaller === undefined ? null : () => setZoom(smaller),
    toggleZoom: () => setZoom(zoom === 1 ? STEPS[1] : 1),
    resetZoom: () => setZoom(1),
  };
}
