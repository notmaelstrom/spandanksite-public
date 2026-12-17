'use client';

import { useSyncExternalStore } from 'react';

// The year is read in the browser so the line never goes stale between deploys. The
// prerendered HTML carries the build year (the server snapshot) and React swaps in the
// visitor's year after hydration without a mismatch warning.
const BUILD_YEAR = new Date().getFullYear();
const subscribe = () => () => {};
const currentYear = () => new Date().getFullYear();
const buildYear = () => BUILD_YEAR;

export default function Footer() {
  const year = useSyncExternalStore(subscribe, currentYear, buildYear);
  return (
    // Keep its height (a 16px line plus pb-8 = 3rem) in step with `min-h-page` in tailwind.config.ts.
    <footer className="h-12 pb-8 text-center text-xs leading-4 text-muted">
      © {year} Spandan Kottakota
    </footer>
  );
}
