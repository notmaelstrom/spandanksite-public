'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/*
  The theme button, drawn as a tiny schematic: a switch (SPST) wired to an LED. Light mode closes
  the switch and lights the LED; dark mode lifts the lever open and the LED goes dark. Flipping it
  plays a soft click.

  Its look follows <html data-theme> in CSS (globals.css, .theme-toggle), not React state, so the
  saved theme is drawn right from the first paint without the lever animating on load. The lever
  is a transform on one SVG line (compositor only) and the LED's flicker is a short opacity
  animation; nothing runs while it sits still.
*/

// One AudioContext and one noise burst, made on the first flip (browsers allow audio only after a
// user gesture) and reused after.
let audio: AudioContext | null = null;
let noise: AudioBuffer | null = null;

// True while the theme crossfade runs. The browser hit-tests the transition overlay then, so the
// pointer seems to leave the page and land on <html>; CustomCursor ignores those events meanwhile
// instead of hiding the cursor until the next mouse move.
let fading = false;
export const isThemeFading = () => fading;

function playClick(closing: boolean) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    if (!noise) {
      // 25 ms of noise with a steep decay: a small mechanical tick.
      const length = Math.floor(audio.sampleRate * 0.025);
      noise = audio.createBuffer(1, length, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
    }
    const source = audio.createBufferSource();
    source.buffer = noise;
    const tone = audio.createBiquadFilter();
    tone.type = 'bandpass';
    // Closing sounds a touch brighter than opening, like a real switch.
    tone.frequency.value = closing ? 3400 : 2500;
    tone.Q.value = 1.4;
    const volume = audio.createGain();
    volume.gain.value = 0.35;
    source.connect(tone).connect(volume).connect(audio.destination);
    source.start();
  } catch {
    // No Web Audio: the switch still works, silently.
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');
  const button = useRef<HTMLButtonElement>(null);

  // The inline script in layout.tsx may already have applied a saved theme.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read after hydration, which renders 'light' like the server
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    playClick(newTheme === 'light');
    // The LED's flicker only plays after a flip, never on page load.
    button.current?.setAttribute('data-flipped', '');
    // Swapping the theme with every element running its own color transition repaints the whole
    // page (blurred cards included) for 300ms and the gradient headings snap anyway. Instead turn
    // those transitions off and crossfade one snapshot of the page via the View Transitions API.
    // The class goes on in the same style change as the new theme (transitions are read from the
    // new style, so none start), so the swap is one whole-page style pass, not two. The switch
    // itself is left out of the snapshot (view-transition-name in globals.css) so its lever moves
    // live instead of fading.
    const apply = () => {
      root.classList.add('theme-switching');
      root.setAttribute('data-theme', newTheme);
      flushSync(() => setTheme(newTheme));
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition === 'function' && !reduceMotion) {
      fading = true;
      document.startViewTransition(apply).finished.finally(() => {
        fading = false;
        root.classList.remove('theme-switching');
      });
    } else {
      // No crossfade support: switch instantly rather than animate every element.
      apply();
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    }
    try {
      localStorage.setItem('theme', newTheme);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
  };

  return (
    <button
      ref={button}
      onClick={toggleTheme}
      className="theme-toggle px-3 py-3 rounded-full backdrop-blur-md bg-pill hover:bg-pill-hover transition-colors text-body"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      <svg
        width="56"
        height="20"
        viewBox="0 0 56 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="block"
      >
        {/* Switch: wire in, pivot terminal, lever, contact terminal. */}
        <path d="M1 13H6.2" />
        <circle cx="8" cy="13" r="1.8" />
        <line className="theme-toggle__lever" x1="9.8" y1="13" x2="20.2" y2="13" />
        <circle cx="22" cy="13" r="1.8" />
        {/* Wire to the LED: a diode (triangle and bar) with two light arrows, then wire out. */}
        <path d="M23.8 13H30" />
        <path className="theme-toggle__led" d="M30 8.5V17.5L38 13Z" />
        <path d="M38 8.5V17.5M38 13H55" />
        <g className="theme-toggle__light">
          <path d="M33.5 6.5L37 3M37 3H34.8M37 3V5.2" />
          <path d="M37.5 7.5L41 4M41 4H38.8M41 4V6.2" />
        </g>
      </svg>
    </button>
  );
}
