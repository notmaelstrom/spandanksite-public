'use client';

import { useEffect } from 'react';

const INTERACTIVE = 'a, button, [role="button"]';

// Mouse events inside an iframe never reach this document, so the cursor would freeze at the iframe's edge.
// Hide it as soon as the ring (which hangs below and right of the pointer) touches one.
const touchesIframe = (x: number, y: number, size: number) =>
  Array.from(document.querySelectorAll('iframe')).some(frame => {
    const r = frame.getBoundingClientRect();
    return x + size > r.left && x < r.right && y + size > r.top && y < r.bottom;
  });

export default function CustomCursor() {
  useEffect(() => {
    // Touch devices and keyboard-only users keep the normal cursor.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const cursor = document.createElement('div');
    cursor.className = 'cursor cursor--hidden';
    document.body.appendChild(cursor);
    document.documentElement.classList.add('has-custom-cursor');

    const updateCursor = (e: MouseEvent) => {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
      cursor.classList.remove('cursor--hidden');
      cursor.classList.toggle('cursor--in-frame', touchesIframe(e.clientX, e.clientY, cursor.offsetWidth));
    };

    const handleMouseLeave = () => {
      cursor.classList.add('cursor--hidden');
    };

    // Delegated so links rendered after client-side navigation also get the hover state.
    const handleMouseOver = (e: MouseEvent) => {
      if (e.target instanceof HTMLIFrameElement) cursor.classList.add('cursor--in-frame');
      const isInteractive = (e.target as Element).closest?.(INTERACTIVE);
      cursor.classList.toggle('cursor--link-hover', Boolean(isInteractive));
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
