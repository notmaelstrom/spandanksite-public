'use client';

import { useEffect, useRef } from 'react';

/*
  The gallery title's underline, drawn as a camera's exposure scale (-2 … 0 … +2 in third stops).
  It meters the photos: hovering one swings the marker to that photo's reading (`data-ev`, worked
  out at build time in gallery/photos.ts), so night shots read under and bright skies over; off the
  photos it settles back to its rest reading: 0, or with a gallery filter on, the average of the
  photos that filter leaves (setMeterRest). On load it wakes up like a needle meter: it swings up from -2,
  overshoots, and wobbles back and forth a few times, each swing smaller, before settling on 0
  (a CSS animation, `.is-waking`, so it runs before JavaScript loads and not at all with reduced
  motion).

  Cheap: one delegated mouseover listener that writes a custom property only when the reading
  changes, and the marker moves by a transitioned transform (compositor only). No loops, no layout
  reads. Touch devices just see the settle on load.
*/

// The reading the marker rests on off the photos: 0 normally, or the average of the photos a
// gallery filter leaves (Gallery.tsx calls this when the filters change), so choosing Night
// swings it well under and Sky over. A window event keeps the two components decoupled.
const REST_EVENT = 'light-meter-rest';
export function setMeterRest(ev: number) {
  window.dispatchEvent(new CustomEvent<number>(REST_EVENT, { detail: ev }));
}

const SETTLE_MS = 350; // wait before returning to 0, so crossing the gap between photos doesn't flick it back

// Ticks every third of a stop from -2 to +2; whole stops are the tall ones.
const TICKS = Array.from({ length: 13 }, (_, i) => (i - 6) / 3);

export default function LightMeter() {
  const scale = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scale.current;
    if (!el) return;
    let reading = 0;
    let rest = 0;
    let onPhoto = false;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const set = (ev: number) => {
      if (ev === reading) return;
      reading = ev;
      el.style.setProperty('--ev', String(ev));
    };

    // Once the wake-up dance ends, hand the marker to --ev and its transition. The dance is CSS, so
    // on a slow load it can finish before this runs; listening for animationend then would wait
    // forever and leave the marker pinned at 0 by the animation's fill. Asking the animation itself
    // covers both cases (and reduced motion, where there's no animation at all).
    const track = el.querySelector('.light-meter__track');
    const awake = () => el.classList.remove('is-waking');
    const dance = track?.getAnimations().find(a => (a as CSSAnimation).animationName === 'meter-wake');
    if (!dance || dance.playState === 'finished') awake();
    else dance.finished.then(awake, awake);

    const onOver = (e: MouseEvent) => {
      const photo = (e.target as Element).closest?.('[data-ev]');
      onPhoto = Boolean(photo);
      if (photo) {
        clearTimeout(settle);
        settle = undefined;
        set(Number((photo as HTMLElement).dataset.ev) || 0);
      } else if (reading !== rest && settle === undefined) {
        settle = setTimeout(() => {
          settle = undefined;
          set(rest);
        }, SETTLE_MS);
      }
    };
    document.addEventListener('mouseover', onOver);

    const onRest = (e: Event) => {
      rest = (e as CustomEvent<number>).detail;
      if (!onPhoto) set(rest);
    };
    window.addEventListener(REST_EVENT, onRest);

    return () => {
      clearTimeout(settle);
      document.removeEventListener('mouseover', onOver);
      window.removeEventListener(REST_EVENT, onRest);
    };
  }, []);

  return (
    <div ref={scale} className="light-meter is-waking mx-auto mt-7" style={{ '--ev': 0 } as React.CSSProperties} aria-hidden="true">
      <div className="light-meter__labels">
        <span>-2</span>
        <span>1</span>
        <span>0</span>
        <span>1</span>
        <span>+2</span>
      </div>
      <div className="light-meter__ticks">
        {TICKS.map(t => (
          <span
            key={t}
            className={`light-meter__tick${Number.isInteger(t) ? ' is-whole' : ''}${t === 0 ? ' is-zero' : ''}`}
            style={{ left: `${((t + 2) / 4) * 100}%` }}
          />
        ))}
      </div>
      <div className="light-meter__track">
        <span className="light-meter__marker" />
      </div>
    </div>
  );
}
