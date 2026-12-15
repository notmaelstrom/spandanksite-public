'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { shortIngredientName } from '@/content/recipes';
import { accentButton, focusRing, IngredientChecklist, pillButton, StepPhotos, StepText, useRecipe } from './Recipe';
import type { Timer, Timers } from './recipeProgress';
import { lockScroll } from './scrollLock';

const SWIPE_THRESHOLD = 50;
const headingGradient = 'bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';

const secondsLeft = (timer: Timer, now: number) => (timer.endsAt === null ? timer.left : Math.max(0, (timer.endsAt - now) / 1000));

function clock(seconds: number) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

// Marks running timers that have reached their end as done.
function finishElapsed(timers: Timers, now: number) {
  let next = timers;
  for (const [key, timer] of Object.entries(timers)) {
    if (timer.endsAt !== null && timer.endsAt <= now) {
      next = { ...next, [key]: { left: 0, endsAt: null, done: true } };
    }
  }
  return next;
}

function beep(audio: AudioContext | null) {
  try {
    if (audio) {
      for (const offset of [0, 0.35, 0.7]) {
        const start = audio.currentTime + offset;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.frequency.value = 880;
        oscillator.connect(gain);
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
        oscillator.start(start);
        oscillator.stop(start + 0.32);
      }
    }
  } catch {
    // No sound; the chip and the timer card still show "Done".
  }
  try {
    navigator.vibrate?.([300, 150, 300]);
  } catch {
    // Vibration is optional.
  }
}

// The full-screen, one-step-at-a-time view opened by "Start cooking". Like the gallery lightbox
// it's a fixed overlay portaled to <body> rather than a <dialog>, which would render above the
// custom cursor. It stays mounted while closed so timers keep running if you step out of it.
export default function CookingMode() {
  const { recipe, batch, cooking: open, setCooking, screen, setScreen, timers, setTimers, finishCooking } = useRecipe();
  const { steps } = recipe;
  const count = steps.length;

  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const announced = useRef(new Set<string>());
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const [now, setNow] = useState(0);
  const [doneMessage, setDoneMessage] = useState('');
  const [wake, setWake] = useState<'on' | 'off' | null>(null);

  const go = useCallback((next: number) => setScreen(Math.min(Math.max(next, 0), count)), [count, setScreen]);
  const close = useCallback(() => setCooking(false), [setCooking]);

  // Browsers only allow sound after a tap, so the AudioContext is made on the first timer start
  // (or, for timers still running after a reload, on the first tap on the page).
  const ensureAudio = useCallback(() => {
    try {
      if (!audioRef.current) {
        const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) audioRef.current = new AudioContextClass();
      }
      if (audioRef.current?.state === 'suspended') audioRef.current.resume();
    } catch {
      // No Web Audio: timers still work, silently.
    }
  }, []);

  // Start, pause, resume, or restart a finished timer.
  const toggleTimer = (index: number) => {
    ensureAudio();
    const total = steps[index].timer ?? 0;
    const at = Date.now();
    setNow(at);
    setTimers(previous => {
      const timer = previous[index];
      if (!timer || timer.done) return { ...previous, [index]: { left: total, endsAt: at + total * 1000, done: false } };
      if (timer.endsAt !== null) return { ...previous, [index]: { left: secondsLeft(timer, at), endsAt: null, done: false } };
      return { ...previous, [index]: { ...timer, endsAt: at + timer.left * 1000 } };
    });
  };

  const clearTimer = (index: number) => {
    setTimers(previous => {
      const next = { ...previous };
      delete next[index];
      return next;
    });
  };

  // Redraw the countdowns while any timer runs, and again as soon as a hidden tab is shown.
  const running = Object.values(timers).some(timer => timer.endsAt !== null);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      setTimers(previous => finishElapsed(previous, at));
    };
    tick(); // At once, for timers brought back by a reload.
    const interval = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running, setTimers]);

  useEffect(() => {
    if (!running || audioRef.current) return;
    document.addEventListener('click', ensureAudio, { once: true });
    return () => document.removeEventListener('click', ensureAudio);
  }, [running, ensureAudio]);

  // Beep once when a timer finishes.
  useEffect(() => {
    for (const key of announced.current) {
      if (!timers[Number(key)]?.done) announced.current.delete(key);
    }
    for (const [key, timer] of Object.entries(timers)) {
      if (timer.done && !announced.current.has(key)) {
        announced.current.add(key);
        beep(audioRef.current);
        const step = steps[Number(key)];
        setDoneMessage(`${step.timerLabel ?? step.title} timer done`);
      }
    }
  }, [timers, steps]);

  // Lock page scroll, move focus into the dialog, and hand it back to "Start cooking" on close.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    nextRef.current?.focus();

    return () => {
      unlock();
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open]);

  // Keep the screen on. The lock is dropped whenever the tab is hidden, so ask again when it's back.
  useEffect(() => {
    if (!open) return;
    if (!('wakeLock' in navigator)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only, known once cooking mode opens
      setWake('off');
      return;
    }

    let sentinel: WakeLockSentinel | null = null;
    let requesting = false;
    let closed = false;

    const request = async () => {
      if (sentinel || requesting || document.visibilityState !== 'visible') return;
      requesting = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (closed) {
          lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        lock.addEventListener('release', () => {
          if (sentinel === lock) sentinel = null;
        });
        setWake('on');
      } catch {
        if (!closed) setWake('off'); // Refused, e.g. in battery saver mode.
      } finally {
        requesting = false;
      }
    };

    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', request);
      sentinel?.release().catch(() => {});
      sentinel = null;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return; // Leave browser shortcuts like Alt+Left alone.
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(screen + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(screen - 1);
      } else if (e.key === 'Tab' && dialogRef.current) {
        // Keep Tab cycling through the dialog's controls.
        const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input'));
        const first = controls[0];
        const last = controls[controls.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, screen, go, close]);

  // Each screen starts at its top.
  useEffect(() => {
    if (open && bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [open, screen]);

  if (!open) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') swipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || e.pointerType !== 'touch') return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? screen + 1 : screen - 1);
  };

  const stepIndex = screen - 1;
  const step = screen > 0 ? steps[stepIndex] : null;
  const timer = step ? timers[stepIndex] : undefined;
  const usedIngredients = step ? step.uses.flatMap(id => recipe.ingredients.filter(item => item.id === id)) : [];
  // Timers for the other steps; the current step's shows in its own card.
  const trayTimers = Object.entries(timers).map(([key, value]) => [Number(key), value] as const).filter(([index]) => index !== stepIndex);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooking-title"
      className="fixed inset-0 z-[100] flex touch-pan-y touch-pinch-zoom flex-col bg-[var(--bg)] text-primary"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { swipeStart.current = null; }}
    >
      <div className="flex items-center gap-4 border-b border-[var(--card-border)] px-4 py-3">
        <button type="button" onClick={close} className={`${pillButton} px-4 py-2`}>Exit</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-pill" aria-hidden="true">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(screen / count) * 100}%` }} />
        </div>
        <span className="whitespace-nowrap text-sm tabular-nums text-muted" aria-hidden="true">
          {step ? `Step ${screen} of ${count}` : 'Get ready'}
        </span>
        <span className="sr-only" aria-live="polite">
          {step ? `Step ${screen} of ${count}: ${step.title}` : 'Gather your ingredients'}
        </span>
      </div>

      {trayTimers.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-4 pt-3" aria-label="Timers for other steps">
          {trayTimers.map(([index, trayTimer]) => {
            const label = steps[index].timerLabel ?? steps[index].title;
            const chipButton = `grid h-8 w-8 place-items-center rounded-full text-base transition-colors ${focusRing} ${trayTimer.done ? 'hover:bg-black/10' : 'hover:bg-pill-hover'}`;
            return (
              <li
                key={index}
                className={`flex items-center gap-1 rounded-full py-1 pl-4 pr-1 text-sm tabular-nums ${
                  trayTimer.done ? 'animate-pulse bg-accent text-[var(--bg)]' : 'bg-pill text-pill-text'
                }`}
              >
                <span className="mr-1">
                  {label} · {trayTimer.done ? 'Done' : clock(secondsLeft(trayTimer, now))}
                  {!trayTimer.done && trayTimer.endsAt === null ? ' (paused)' : ''}
                </span>
                <button type="button" onClick={() => go(index + 1)} className={chipButton} aria-label={`Go to the ${label} step`}>
                  <span aria-hidden="true">→</span>
                </button>
                <button type="button" onClick={() => clearTimer(index)} className={chipButton} aria-label={`Clear the ${label} timer`}>
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <span className="sr-only" role="status">{doneMessage}</span>

      <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-8 md:py-12">
        <div className="mx-auto max-w-3xl">
          <p className="mb-2 text-muted">{step ? `Step ${screen}` : 'Before you start'}</p>
          <h2 id="cooking-title" className={`mb-6 inline-block text-4xl font-serif font-normal md:text-5xl ${headingGradient}`}>
            {step ? step.title : 'Gather your ingredients'}
          </h2>

          {step ? (
            <>
              <p className="text-xl leading-relaxed md:text-2xl md:leading-relaxed"><StepText text={step.text} /></p>

              {usedIngredients.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-3" aria-label="Ingredients in this step">
                  {usedIngredients.map(item => (
                    <li key={item.id} className="rounded-full bg-pill px-4 py-2 text-pill-text">{shortIngredientName(item.name)}</li>
                  ))}
                </ul>
              )}

              {step.timer ? (
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)]">
                  <span className="min-w-[8rem] text-5xl font-light leading-none tabular-nums text-accent">
                    {timer?.done ? 'Done' : clock(timer ? secondsLeft(timer, now) : step.timer)}
                  </span>
                  <span className="min-w-[8rem] flex-1 text-body">{step.timerLabel ?? step.title}</span>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => toggleTimer(stepIndex)} className={`${accentButton} px-6 py-3`}>
                      {!timer ? 'Start timer' : timer.done ? 'Restart' : timer.endsAt !== null ? 'Pause' : 'Resume'}
                    </button>
                    {timer && (
                      <button type="button" onClick={() => clearTimer(stepIndex)} className={`${pillButton} px-6 py-3`}>Reset</button>
                    )}
                  </div>
                </div>
              ) : null}

              <StepPhotos photos={step.photos} large />
            </>
          ) : (
            <>
              <p className="text-xl leading-relaxed">
                Check things off as you set them out.
                {batch !== 1 && ` Amounts are for a ${batch < 1 ? 'half' : 'double'} batch.`}
              </p>
              <div className="mt-4">
                <IngredientChecklist large />
              </div>
              {wake && (
                <p className="mt-6 text-sm text-muted">
                  {wake === 'on' ? 'Your screen will stay on while cooking mode is open.' : 'Tip: turn off auto-lock so your screen stays on.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex gap-3 border-t border-[var(--card-border)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <button type="button" onClick={() => go(screen - 1)} disabled={screen === 0} className={`${pillButton} flex-1 py-4 text-lg disabled:opacity-40 disabled:hover:bg-pill`}>
          Back
        </button>
        <button ref={nextRef} type="button" onClick={screen === count ? finishCooking : () => go(screen + 1)} className={`${accentButton} flex-[2] py-4 text-lg`}>
          {screen === 0 ? 'Start step 1' : screen === count ? 'Finish' : 'Next'}
        </button>
      </div>
    </div>,
    document.body,
  );
}
