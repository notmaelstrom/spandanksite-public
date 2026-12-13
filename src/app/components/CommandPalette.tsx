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

const kbdClass = 'inline-flex items-center justify-center rounded border border-[var(--card-border)] bg-pill px-1.5 py-0.5 font-mono text-[10px] leading-none text-body';
let detectedMac: boolean | null = null;

export function CommandPaletteButton() {
  const [mac, setMac] = useState(false);

  const detectPlatform = () => {
    if (detectedMac === null && typeof navigator !== 'undefined') {
      detectedMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    }
    if (detectedMac && !mac) setMac(true);
  };

  return (
    <span className="relative inline-flex group/search">
      <button
        type="button"
        onClick={openCommandPalette}
        onPointerEnter={detectPlatform}
        onFocus={detectPlatform}
        className="p-3 rounded-full backdrop-blur-md bg-pill hover:bg-pill-hover transition-colors text-body hover:text-accent"
        aria-label="Search site (Ctrl+K or Cmd+K)"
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
      {/* Desktop hover/focus keycap hint (compositor-only opacity/transform; hidden on touch/narrow screens). */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden md:flex items-center gap-1.5 whitespace-nowrap absolute left-1/2 top-full mt-2.5 -translate-x-1/2 rounded-lg border border-[var(--card-border)] bg-[var(--bg)] px-2.5 py-1.5 shadow-[var(--card-shadow)] opacity-0 translate-y-0.5 group-hover/search:opacity-100 group-hover/search:translate-y-0 group-focus-within/search:opacity-100 group-focus-within/search:translate-y-0 transition-[opacity,transform] duration-150 motion-reduce:transition-none"
      >
        <span className="text-xs text-muted">Jump</span>
        <span className="inline-flex items-center gap-1">
          <kbd className={kbdClass}>{mac ? '⌘' : 'Ctrl'}</kbd>
          <kbd className={kbdClass}>K</kbd>
        </span>
      </span>
    </span>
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
