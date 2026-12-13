'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';

const OPEN_EVENT = 'open-command-palette';

// Lazy-load the modal and its search index only when the visitor opens it, keeping initial page
// bundles and mount work near zero.
const CommandPaletteModal = dynamic(() => import('./CommandPaletteModal'), { ssr: false });

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function CommandPaletteButton() {
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      className="p-3 rounded-full backdrop-blur-md bg-pill hover:bg-pill-hover transition-colors text-body hover:text-accent"
      aria-label="Search site (Ctrl+K or Cmd+K)"
      title="Quick jump (Ctrl+K / ⌘K)"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="block"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </button>
  );
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setOpen(prev => !prev);
        return;
      }

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
        if (document.querySelector('[role="dialog"]')) return;
        e.preventDefault();
        setOpen(true);
      }
    };

    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  return open ? <CommandPaletteModal onClose={close} /> : null;
}
