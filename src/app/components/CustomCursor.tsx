'use client';

import { useEffect } from 'react';
import { isPhotoMorphing } from './galleryImage';
import { isThemeFading } from './ThemeToggle';

const INTERACTIVE = 'a, button, [role="button"]';
// Elements that turn the ring into autofocus brackets (the gallery's photos).
const FOCUS = '[data-cursor="focus"]';
const SIZE = 30; // the ring's box at its largest (20px scaled 1.5x on links), for the iframe check

/*
  Kept cheap, since it runs on every mouse move: the cursor moves by a transform on its wrapper
  (compositor only, no layout or paint), nothing is read back from the DOM while moving, and
  classes are written only when they change. The look lives on an inner ring (globals.css).
*/

// Mouse events inside an iframe never reach this document, so the cursor would freeze at the iframe's edge.
// Hide it as soon as the ring (which hangs below and right of the pointer) touches one. `frames` is a
// live list, so pages without iframes skip the check entirely.
const frames = typeof document === 'undefined' ? null : document.getElementsByTagName('iframe');
const touchesIframe = (x: number, y: number) => {
  if (!frames?.length) return false;
  for (const frame of frames) {
    const r = frame.getBoundingClientRect();
    if (x + SIZE > r.left && x < r.right && y + SIZE > r.top && y < r.bottom) return true;
  }
  return false;
};

export default function CustomCursor() {
  useEffect(() => {
    // Touch devices and keyboard-only users keep the normal cursor.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const cursor = document.createElement('div');
    cursor.className = 'cursor cursor--hidden';
    const ring = document.createElement('div');
    ring.className = 'cursor__ring';
    cursor.appendChild(ring);
    // Autofocus brackets, shown over photos (see FOCUS). Always in the DOM, so showing them is a
    // class change, not an insert.
    const brackets = document.createElement('div');
    brackets.className = 'cursor__focus';
    cursor.appendChild(brackets);
    document.body.appendChild(cursor);
    document.documentElement.classList.add('has-custom-cursor');

    let hidden = true;
    let inFrame = false;
    let onLink = false;
    let focused: Element | null = null;
    let snapA = false;
    const setInFrame = (value: boolean) => {
      if (value === inFrame) return;
      inFrame = value;
      cursor.classList.toggle('cursor--in-frame', value);
    };

    const updateCursor = (e: MouseEvent) => {
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (hidden) {
        hidden = false;
        cursor.classList.remove('cursor--hidden');
      }
      setInFrame(touchesIframe(e.clientX, e.clientY));
    };

    const handleMouseLeave = () => {
      if (isThemeFading() || isPhotoMorphing()) return;
      hidden = true;
      cursor.classList.add('cursor--hidden');
    };

    // Delegated so links rendered after client-side navigation also get the hover state.
    const handleMouseOver = (e: MouseEvent) => {
      // The theme crossfade makes the pointer read as over <html> (see isThemeFading); keep the
      // hover ring as it was rather than dropping it mid-fade.
      if (isThemeFading() || isPhotoMorphing()) return;
      if (e.target instanceof HTMLIFrameElement) setInFrame(true);
      // Over a photo the ring becomes autofocus brackets that snap in, like a camera finding
      // focus. Each new photo snaps again: the two classes run the same animation under two names,
      // so swapping them restarts it without forcing a layout.
      const photo = (e.target as Element).closest?.(FOCUS) ?? null;
      if (photo !== focused) {
        // `data-cursor-steady` (the lightbox's photo) keeps brackets that are already up instead
        // of snapping again, so opening a photo carries the focus straight from its tile.
        const steady = Boolean(focused && photo?.hasAttribute('data-cursor-steady'));
        focused = photo;
        cursor.classList.toggle('cursor--focus', Boolean(photo));
        if (photo && !steady) {
          snapA = !snapA;
          cursor.classList.toggle('cursor--snap-a', snapA);
          cursor.classList.toggle('cursor--snap-b', !snapA);
        }
      }
      const isInteractive = Boolean((e.target as Element).closest?.(INTERACTIVE));
      if (isInteractive === onLink) return;
      onLink = isInteractive;
      cursor.classList.toggle('cursor--link-hover', isInteractive);
    };

    const handleMouseDown = () => {
      cursor.classList.add('cursor--clicked');
    };

    const handleMouseUp = () => {
      cursor.classList.remove('cursor--clicked');
    };

    // Only the fullscreen element is drawn in fullscreen, so the cursor has to live inside it. A
    // <video>, <iframe>, <img> or <canvas> can't hold it (e.g. a video's own fullscreen button in
    // Firefox), so while one of those is fullscreen, hand back the system cursor instead.
    const handleFullscreenChange = () => {
      const fullscreen = document.fullscreenElement;
      const canHold = !(
        fullscreen instanceof HTMLMediaElement ||
        fullscreen instanceof HTMLIFrameElement ||
        fullscreen instanceof HTMLImageElement ||
        fullscreen instanceof HTMLCanvasElement
      );
      document.documentElement.classList.toggle('has-custom-cursor', canHold);
      cursor.hidden = !canHold;
      ((canHold && fullscreen) || document.body).appendChild(cursor);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('mousemove', updateCursor);
    document.addEventListener('mouseover', handleMouseOver);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('mousemove', updateCursor);
      document.removeEventListener('mouseover', handleMouseOver);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
      document.documentElement.classList.remove('has-custom-cursor');
      cursor.remove();
    };
  }, []);

  return null;
}
