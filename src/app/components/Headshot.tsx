'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { pulseFrom } from './PcbBackground';
import { sizedLoader } from './sizedImageLoader';
import { typeExtra } from './TypingText';

/*
  The hero's headshot, with an easter egg: each click gives it a small bounce and sends pulses
  along the nearest PCB traces; three quick clicks send a ripple across the whole board and the
  tagline types a line of Verilog.
*/
const CLICKS = 3;
const WINDOW_MS = 1200; // the clicks have to come this close together
const COOLDOWN_MS = 4000;
const EGG = 'always @(posedge clk) building.';

export default function Headshot({ className }: { className: string }) {
  const clicks = useRef<number[]>([]);
  const lastEgg = useRef(-Infinity);

  const onClick = (e: React.MouseEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const now = performance.now();
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clicks.current = [...clicks.current.filter(t => now - t < WINDOW_MS), now];

    if (clicks.current.length >= CLICKS && now - lastEgg.current > COOLDOWN_MS) {
      clicks.current = [];
      lastEgg.current = now;
      pulseFrom(img, 'wave');
      typeExtra(EGG);
      if (motion) {
        img.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-4deg)' }, { transform: 'scale(0.97) rotate(2deg)' }, { transform: 'none' }],
          { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        );
      }
      return;
    }
    pulseFrom(img, 'hover');
    if (motion) {
      img.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.95)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    }
  };

  return (
    <Image
      src="/headshot.jpg"
      alt="Spandan Kottakota"
      width={2088}
      height={2088}
      // Served from the build-time sizes (image-sizes.json `files`): it's shown at 112-208px, so even a
      // 3x screen gets the 640px file and a 4x one the 1280px; the 2088px original stays for
      // link previews and the Person data.
      loader={sizedLoader}
      sizes="208px"
      preload
      data-pcb-keepout
      onClick={onClick}
      className={className}
    />
  );
}
