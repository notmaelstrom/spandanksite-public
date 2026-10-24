'use client';

import { useEffect, useState } from 'react';

type TypingTextProps = {
  phrases: string[];
};

export default function TypingText({ phrases }: TypingTextProps) {
  const [text, setText] = useState(phrases[0]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let currentIndex = 0;
    let isDeleting = false;
    let current = '';
    let timeout: ReturnType<typeof setTimeout>;

    function tick() {
      const phrase = phrases[currentIndex];
      current = isDeleting ? phrase.substring(0, current.length - 1) : phrase.substring(0, current.length + 1);
      setText(current);

      let delta = isDeleting ? 100 : 200;
      if (!isDeleting && current === phrase) {
        delta = 2000;
        isDeleting = true;
      } else if (isDeleting && current === '') {
        isDeleting = false;
        currentIndex = (currentIndex + 1) % phrases.length;
      }

      timeout = setTimeout(tick, delta);
    }

    tick();
    return () => clearTimeout(timeout);
  }, [phrases]);

  return (
    <>
      <span className="typing-text" aria-hidden="true">{text}</span>
      <span className="sr-only">{phrases.map(phrase => phrase.replace(/\.$/, '')).join(', ')}.</span>
    </>
  );
}
