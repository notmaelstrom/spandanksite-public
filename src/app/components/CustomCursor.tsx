'use client';

import { useEffect } from 'react';

const INTERACTIVE = 'a, button, [role="button"]';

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
    };

    const handleMouseLeave = () => {
      cursor.classList.add('cursor--hidden');
    };

    // Delegated so links rendered after client-side navigation also get the hover state.
    const handleMouseOver = (e: MouseEvent) => {
      const isInteractive = (e.target as Element).closest?.(INTERACTIVE);
      cursor.classList.toggle('cursor--link-hover', Boolean(isInteractive));
    };

    const handleMouseDown = () => {
      cursor.classList.add('cursor--clicked');
    };

    const handleMouseUp = () => {
      cursor.classList.remove('cursor--clicked');
    };

    document.addEventListener('mousemove', updateCursor);
    document.addEventListener('mouseover', handleMouseOver);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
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
