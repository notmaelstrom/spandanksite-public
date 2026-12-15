import type { Recipe } from '@/content/recipe-format';

// Cooking progress kept in localStorage, so a phone that reloads the tab mid-recipe doesn't lose
// the ticked ingredients, batch size, step or running timers.

// A running timer has `endsAt` (a Date.now() time) and counts down from the clock, so it stays
// right when the tab is throttled or reloaded; a paused one keeps the seconds it had `left`.
export type Timer = { left: number; endsAt: number | null; done: boolean };
export type Timers = Record<number, Timer>; // Keyed by step index.

export type Progress = { batch: number; checked: string[]; screen: number; timers: Timers };

// Older progress is from another day's cooking, so it's dropped.
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const storageKey = (slug: string) => `recipe:${slug}`;

function isTimer(value: unknown): value is Timer {
  const timer = value as Timer | null;
  return (
    typeof timer === 'object' && timer !== null &&
    Number.isFinite(timer.left) &&
    (timer.endsAt === null || Number.isFinite(timer.endsAt)) &&
    typeof timer.done === 'boolean'
  );
}

// Checked against the recipe, which may have changed since the progress was saved.
export function loadProgress(slug: string, recipe: Recipe, batches: number[]): Progress | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(slug)) ?? 'null');
    if (!saved || !(Date.now() - saved.savedAt < MAX_AGE_MS)) return null;

    const timers: Timers = {};
    for (const [key, timer] of Object.entries(saved.timers ?? {})) {
      if (recipe.steps[Number(key)]?.timer && isTimer(timer)) timers[Number(key)] = timer;
    }
    return {
      batch: batches.includes(saved.batch) ? saved.batch : 1,
      checked: recipe.ingredients.map(item => item.id).filter(id => saved.checked?.includes(id)),
      screen: Number.isInteger(saved.screen) && saved.screen >= 0 && saved.screen <= recipe.steps.length ? saved.screen : 0,
      timers,
    };
  } catch {
    return null; // Storage blocked or unreadable: start fresh.
  }
}

export function saveProgress(slug: string, progress: Progress) {
  try {
    localStorage.setItem(storageKey(slug), JSON.stringify({ ...progress, savedAt: Date.now() }));
  } catch {
    // Storage blocked or full: progress lasts until the page is closed.
  }
}
