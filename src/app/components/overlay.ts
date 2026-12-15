import { useEffect, type RefObject } from 'react';
import { lockScroll } from './scrollLock';

// What the full-screen dialogs (the lightbox, cooking mode, the gallery's filter sheet) share.

// While `open`: lock page scroll and move focus to `target`; on close, hand focus back to whatever
// had it (the tile or button that opened the dialog).
export function useDialogFocus(target: RefObject<HTMLElement | null>, open = true) {
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    target.current?.focus();
    return () => {
      unlock();
      // preventScroll: a tile partly off screen was scrolled fully into view, jumping the page.
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open, target]);
}

// Keeps Tab cycling through the dialog's controls. Call it with a Tab keydown.
export function trapTab(e: KeyboardEvent, dialog: HTMLElement) {
  const controls = dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input');
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  const outside = !dialog.contains(active);
  if (e.shiftKey && (active === first || outside)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || outside)) {
    e.preventDefault();
    first.focus();
  }
}
