// Low-end devices (4 or fewer cores, or 4 GB of memory or less) get lighter versions of the
// heavier effects: the PCB board runs fewer pulses at 30 fps (still at full pixel density), and the gallery's contact-sheet
// hover dims without desaturating. Browser-only; call after mount.
// iPhones and iPads never count: Safari on iOS always reports 4 cores (and no memory), which put
// every one of them, new Pros included, in the low-end group. iOS 26 runs only on iPhone 11 and
// iPad 8th gen or newer, all fast enough for the full effects.
export function isLowEndDevice() {
  if (isIOS()) return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Apple devices, whose shortcuts use ⌘ rather than Ctrl.
export const isApple = () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

// iPhone and iPad (every iOS browser is WebKit; iPadOS reports itself as a Mac with touch).
// iOS 26 Safari draws its toolbars over the page and can't show the page under them while a View
// Transition runs: the bars go solid for the whole animation, then turn see-through again. So on
// iOS the theme switch and the gallery's grow-out skip View Transitions (ThemeToggle.tsx,
// Gallery.tsx). Browser-only; call after mount.
let ios: boolean | undefined;
export function isIOS() {
  // Worked out once: the lightbox asks on every render (each arrow press).
  ios ??= /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios;
}

// A connection the browser reports as slow (3G speeds or worse) or a visitor asking to save data.
// Only Chromium browsers report this; Safari and Firefox don't, and count as fast. Browser-only;
// call after mount.
export function isSlowConnection() {
  const { connection } = navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } };
  return !!connection && (connection.saveData === true || /2g|3g/.test(connection.effectiveType ?? ''));
}
