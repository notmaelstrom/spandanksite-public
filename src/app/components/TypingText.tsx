'use client';

import { useEffect, useState } from 'react';

type TypingTextProps = {
  phrases: string[];
};

/*
  Other components can make it type a one-off phrase (the headshot easter egg): it deletes what it
  is typing, types this, holds it a little longer, then carries on with the next regular phrase.
*/
const EXTRA_EVENT = 'typing-extra';

export function typeExtra(text: string) {
  window.dispatchEvent(new CustomEvent<string>(EXTRA_EVENT, { detail: text }));
}

// The whole current phrase is always laid out, with the part not yet typed invisible, so the
// parent's balanced line breaks (text-balance) are settled per phrase and words don't hop between
// lines as letters appear. The caret is the typed span's right border, which sits on its last line.
export default function TypingText({ phrases }: TypingTextProps) {
  const [{ text, length }, setState] = useState({ text: phrases[0], length: phrases[0].length });

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No typing: show a one-off phrase whole for a few seconds instead.
      const onExtra = (e: Event) => {
        const extra = (e as CustomEvent<string>).detail;
        clearTimeout(timeout);
        setState({ text: extra, length: extra.length });
        timeout = setTimeout(() => setState({ text: phrases[0], length: phrases[0].length }), 4000);
      };
      window.addEventListener(EXTRA_EVENT, onExtra);
      return () => {
        clearTimeout(timeout);
        window.removeEventListener(EXTRA_EVENT, onExtra);
      };
    }

    let currentIndex = 0;
    let target = phrases[0];
    let extra: string | null = null; // queued one-off phrase
    let showingExtra = false;
    let isDeleting = false;
    let current = 0;

    function tick() {
      // Clamped: a one-off phrase can arrive in the pause after a phrase is fully deleted, which
      // flips back to deleting with nothing left. Unclamped, the count went negative, never hit 0
      // again and the tagline stayed blank for good; clamped, that tick just switches phrases.
      current = isDeleting ? Math.max(0, current - 1) : Math.min(target.length, current + 1);
      setState({ text: target, length: current });

      let delta = isDeleting ? (extra ? 20 : 35) : 65;
      if (!isDeleting && current === target.length) {
        delta = showingExtra ? 3500 : 1500;
        isDeleting = true;
      } else if (isDeleting && current === 0) {
        isDeleting = false;
        if (extra) {
          target = extra;
          extra = null;
          showingExtra = true;
        } else {
          showingExtra = false;
          currentIndex = (currentIndex + 1) % phrases.length;
          target = phrases[currentIndex];
        }
        delta = 250;
      }

      timeout = setTimeout(tick, delta);
    }

    const onExtra = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next === target || next === extra) return;
      extra = next;
      // Start deleting now rather than after the rest of this phrase or its pause.
      if (!isDeleting) isDeleting = true;
      clearTimeout(timeout);
      timeout = setTimeout(tick, 120);
    };
    window.addEventListener(EXTRA_EVENT, onExtra);

    current = 0;
    tick();
    return () => {
      clearTimeout(timeout);
      window.removeEventListener(EXTRA_EVENT, onExtra);
    };
  }, [phrases]);

  return (
    <>
      <span aria-hidden="true">
        <span className="typing-text">{text.slice(0, length)}</span>
        <span className="invisible">{text.slice(length)}</span>
      </span>
      <span className="sr-only">{phrases.map(p => p.replace(/\.$/, '')).join(', ')}.</span>
    </>
  );
}
