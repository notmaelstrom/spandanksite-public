'use client';

import { useEffect, useState } from 'react';

type TypingTextProps = {
  phrases: string[];
};

// The whole current phrase is always laid out, with the part not yet typed invisible, so the
// parent's balanced line breaks (text-balance) are settled per phrase and words don't hop between
// lines as letters appear. The caret is the typed span's right border, which sits on its last line.
export default function TypingText({ phrases }: TypingTextProps) {
  const [{ index, length }, setState] = useState({ index: 0, length: phrases[0].length });
  const phrase = phrases[index];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let currentIndex = 0;
    let isDeleting = false;
    let current = 0;
    let timeout: ReturnType<typeof setTimeout>;

    function tick() {
      const target = phrases[currentIndex];
      current = isDeleting ? current - 1 : current + 1;
      setState({ index: currentIndex, length: current });

      let delta = isDeleting ? 35 : 65;
      if (!isDeleting && current === target.length) {
        delta = 1500;
        isDeleting = true;
      } else if (isDeleting && current === 0) {
        isDeleting = false;
        currentIndex = (currentIndex + 1) % phrases.length;
        delta = 250;
      }

      timeout = setTimeout(tick, delta);
    }

    current = 0;
    tick();
    return () => clearTimeout(timeout);
  }, [phrases]);

  return (
    <>
      <span aria-hidden="true">
        <span className="typing-text">{phrase.slice(0, length)}</span>
        <span className="invisible">{phrase.slice(length)}</span>
      </span>
      <span className="sr-only">{phrases.map(p => p.replace(/\.$/, '')).join(', ')}.</span>
    </>
  );
}
