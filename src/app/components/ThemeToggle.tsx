'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { setThemeColor } from '@/content/theme';
import { isIOS } from './device';

/*
  The theme button, drawn as a tiny schematic: a switch (SPST) wired to an LED. Light mode closes
  the switch and lights the LED; dark mode lifts the lever open and the LED goes dark. Flipping it
  plays a soft click and, on touch devices with haptics, a short haptic tap.

  Its look follows <html data-theme> in CSS (globals.css, .theme-toggle), not React state, so the
  saved theme is drawn right from the first paint without the lever animating on load. The lever
  is a transform on one SVG line (compositor only) and the LED's flicker is a short opacity
  animation; nothing runs while it sits still.
*/

// One AudioContext, made on the first flip (browsers allow audio only after a user gesture) and
// reused after.
let audio: AudioContext | null = null;

// True while the theme crossfade runs. The browser hit-tests the transition overlay then, so the
// pointer seems to leave the page and land on <html>; CustomCursor ignores those events meanwhile
// instead of hiding the cursor until the next mouse move.
let fading = false;
export const isThemeFading = () => fading;

const TOGGLE_EVENT = 'toggle-theme';
export function triggerThemeToggle() {
  window.dispatchEvent(new CustomEvent(TOGGLE_EVENT));
}

// A toggle-switch click built only from short bursts of filtered noise, never a pitched tone (a
// tone lasting long enough to have a pitch reads as a beep or a "note", not a switch; the owner
// tried a bass "thock", a ringing metal aircraft toggle and a sine thunk, and found each off).
// Three parts: a faint tick as the lever leaves its detent, then 10 ms later the snap, a crisp
// mid-range click, with low-passed noise underneath at the same moment for weight you feel
// rather than hear. Each part is a few ms of noise with an exponential decay. Every flip varies
// pitch by a few percent so repeats don't sound canned, and flipping to dark sits ~12% lower.
// Muted when the visitor asks for reduced motion (there's no reduced-audio preference yet).
function playClick(closing: boolean) {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const ctx = audio;
    const t = ctx.currentTime + 0.005;
    const k = closing ? 1 : 0.88;
    const vary = () => 1 + (Math.random() * 2 - 1) * 0.06;

    const master = ctx.createGain();
    master.gain.value = 2;
    master.connect(ctx.destination);

    // `ms` of white noise decaying with time constant `tau` ms, through `filter`, at `gain`.
    const burst = (at: number, ms: number, tau: number, filter: BiquadFilterNode, gain: number) => {
      const length = Math.floor((ctx.sampleRate * ms) / 1000);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      const decay = (ctx.sampleRate * tau) / 1000;
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / decay);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(master);
      src.start(at);
      src.onended = () => g.disconnect();
    };
    const filter = (type: BiquadFilterType, freq: number, q: number) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      return f;
    };

    const snapAt = t + 0.01;
    burst(t, 4, 0.6, filter('bandpass', 3200 * k * vary(), 2.5), 0.12); // detent tick
    burst(snapAt, 8, 1.2, filter('bandpass', 2200 * k * vary(), 2.2), 0.9); // snap
    burst(snapAt, 12, 2.5, filter('lowpass', 550 * k * vary(), Math.SQRT1_2), 1.6); // weight
  } catch {
    // No Web Audio: the switch still works, silently.
  }
}

// A short buzz on Android (and other browsers with the Vibration API). iPhones get theirs from the
// switch overlay in the component instead (see `iosSwitch` below). Mouse devices are skipped.
// 25–30 ms, not shorter: many Android vibration motors (most non-Pixel phones) skip pulses under
// ~20 ms, so a 10 ms tick never registered.
function playHaptic(closing: boolean) {
  try {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    if (typeof navigator.vibrate === 'function') navigator.vibrate(closing ? 30 : 25);
  } catch {
    // No haptics: nothing to do.
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');
  const [touch, setTouch] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<() => void>(() => {});

  // The inline script in layout.tsx may already have applied a saved theme.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read after hydration, which renders 'light' like the server
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    // Until the visitor picks a theme themselves, keep following the device if it switches
    // (e.g. automatic dark mode at sunset). Silent: no click, haptic or crossfade.
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      try {
        if (localStorage.getItem('theme')) return;
      } catch {
        // No storage: there's no saved choice to respect, so follow the device.
      }
      const next = scheme.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      setThemeColor(next);
      setTheme(next);
    };
    scheme.addEventListener('change', follow);
    const onToggle = () => toggleRef.current();
    window.addEventListener(TOGGLE_EVENT, onToggle);
    return () => {
      scheme.removeEventListener('change', follow);
      window.removeEventListener(TOGGLE_EVENT, onToggle);
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    playClick(newTheme === 'light');
    playHaptic(newTheme === 'light');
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
      setThemeColor(newTheme);
      flushSync(() => setTheme(newTheme));
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // On iOS the switch is instant: during a View Transition iOS 26 Safari can't draw the page
    // under its toolbars, so they went solid for the fade and then see-through again (isIOS).
    if (typeof document.startViewTransition === 'function' && !reduceMotion && !isIOS()) {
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

  useEffect(() => {
    toggleRef.current = toggleTheme;
  });

  return (
    <span className="relative inline-flex">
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
      {/*
        iPhone haptics. Safari has no Vibration API, but its native switch control
        (<input type="checkbox" switch>) plays the system haptic when toggled. Since iOS 26.5 only a
        real tap does it (a script clicking a hidden switch, the old trick, stays silent), so on
        touch devices a transparent label covers the button with a hidden switch inside: the tap
        lands on the label, which hands a trusted click to the switch (haptic) and flips the theme.
        The click the switch sends back up through the label is ignored, or it would flip twice.
        The button underneath stays for keyboard and screen-reader users; the overlay is hidden
        from them. Elsewhere the switch does nothing.
      */}
      {touch && (
        <label
          aria-hidden="true"
          className="absolute inset-0 rounded-full [-webkit-tap-highlight-color:transparent]"
          onClick={event => {
            if (event.target === event.currentTarget) toggleTheme();
          }}
        >
          <input
            ref={iosSwitch}
            type="checkbox"
            tabIndex={-1}
            className="absolute h-px w-px opacity-0 pointer-events-none"
          />
        </label>
      )}
    </span>
  );
}

// React has no `switch` prop for inputs, so the attribute is set directly.
function iosSwitch(input: HTMLInputElement | null) {
  input?.setAttribute('switch', '');
}
