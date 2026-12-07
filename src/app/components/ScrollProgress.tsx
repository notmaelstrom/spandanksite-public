'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

/*
  A thin accent line along the header's bottom edge that fills left to right as the page scrolls,
  on every page and screen size. Hidden on pages too short to scroll.

  Kept cheap: no animation loop. A passive scroll listener writes one transform (compositor only,
  no layout or paint) at most once a frame; the page's height is re-measured only when it changes
  (content loading, the skill filter, a resize) or on navigating to another page. Decoration only,
  so it's hidden from screen readers.
*/
export default function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let maxScroll = 0;
    let raf = 0;

    const update = () => {
      raf = 0;
      const p = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
    };
    const measure = () => {
      maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (barRef.current) barRef.current.style.opacity = maxScroll > 40 ? '1' : '0';
      update();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [pathname]);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="absolute left-0 right-0 -bottom-px h-[2px] pointer-events-none opacity-0 transition-opacity duration-300"
    >
      <div ref={fillRef} className="h-full bg-accent origin-left will-change-transform" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}
