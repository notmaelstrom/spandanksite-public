'use client';

import Image from './SizedImage';
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { formatAmount, recipeImage, stepParts, type Ingredient, type Recipe } from '@/content/recipe-format';
import { loadProgress, saveProgress, type Timers } from './recipeProgress';

// The interactive parts of a recipe page (components/RecipePage.tsx lays them out): batch size
// and ticked-off ingredients are shared between the page and cooking mode (CookingMode.tsx). These,
// the current step and the timers are also saved (recipeProgress.ts), so a reload keeps them.

export const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
export const pillButton = `rounded-full bg-pill text-pill-text hover:bg-pill-hover transition-colors ${focusRing}`;
export const accentButton = `rounded-full bg-accent text-[var(--bg)] hover:opacity-90 transition-opacity ${focusRing}`;

const BATCHES = [
  { value: 0.5, label: '½ batch' },
  { value: 1, label: '1 batch' },
  { value: 2, label: '2 batches' },
];

// An untouched recipe, which isn't worth saving.
const NO_PROGRESS = JSON.stringify({ batch: 1, checked: [], screen: 0, timers: {} });

// What to cook it in at each batch size, keyed by the batch multiplier.
export type BatchNotes = Record<number, string>;

type RecipeContextValue = {
  recipe: Recipe;
  slug: string;
  batch: number;
  setBatch: (batch: number) => void;
  batchNote: string;
  checked: Set<string>;
  toggleChecked: (id: string) => void;
  cooking: boolean;
  setCooking: (cooking: boolean) => void;
  screen: number; // Cooking mode's screen: 0 is the ingredient checklist, then one per step.
  setScreen: (screen: number) => void;
  timers: Timers;
  setTimers: React.Dispatch<React.SetStateAction<Timers>>;
  finishCooking: () => void; // Close cooking mode and start over, with nothing ticked.
};

const RecipeContext = createContext<RecipeContextValue | null>(null);

export function useRecipe() {
  const value = useContext(RecipeContext);
  if (!value) throw new Error('useRecipe must be used inside RecipeProvider');
  return value;
}

export function RecipeProvider({ recipe, slug, batchNotes, children }: {
  recipe: Recipe;
  slug: string;
  batchNotes: BatchNotes;
  children: React.ReactNode;
}) {
  const [batch, setBatch] = useState(1);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [cooking, setCooking] = useState(false);
  const [screen, setScreen] = useState(0);
  const [timers, setTimers] = useState<Timers>({});
  const [restored, setRestored] = useState(false);
  // What's already in storage, so loading the page doesn't by itself make old progress look new.
  const saved = useRef('');

  // Read after mount, which keeps the page static.
  useEffect(() => {
    const progress = loadProgress(slug, recipe, BATCHES.map(({ value }) => value));
    if (progress) {
      saved.current = JSON.stringify(progress);
      /* eslint-disable react-hooks/set-state-in-effect -- browser-only, known after mount */
      setBatch(progress.batch);
      setChecked(new Set(progress.checked));
      setScreen(progress.screen);
      setTimers(progress.timers);
    }
    setRestored(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [slug, recipe]);

  useEffect(() => {
    if (!restored) return;
    const progress = { batch, checked: [...checked], screen, timers };
    const json = JSON.stringify(progress);
    if (json === saved.current || (!saved.current && json === NO_PROGRESS)) return;
    saved.current = json;
    saveProgress(slug, progress);
  }, [restored, slug, batch, checked, screen, timers]);

  // Timers still running (the lasagna's rest) are left to finish; ones already done are cleared.
  const finishCooking = useCallback(() => {
    setCooking(false);
    setScreen(0);
    setChecked(new Set());
    setTimers(previous => Object.fromEntries(Object.entries(previous).filter(([, timer]) => !timer.done)));
  }, []);

  const toggleChecked = useCallback((id: string) => {
    setChecked(previous => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ recipe, slug, batch, setBatch, batchNote: batchNotes[batch] ?? '', checked, toggleChecked, cooking, setCooking, screen, setScreen, timers, setTimers, finishCooking }),
    [recipe, slug, batch, batchNotes, checked, toggleChecked, cooking, screen, timers, finishCooking],
  );

  return <RecipeContext.Provider value={value}>{children}</RecipeContext.Provider>;
}

export function StartCooking() {
  const { setCooking, screen } = useRecipe();

  return (
    <button type="button" onClick={() => setCooking(true)} className={`${accentButton} mt-6 sm:mt-8 inline-flex items-center gap-3 px-6 py-3 text-lg`}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M6 4v12l10-6z" />
      </svg>
      {screen > 0 ? 'Resume cooking' : 'Start cooking'}
    </button>
  );
}

const ingredientAmount = (item: Ingredient, batch: number) => (item.q === null ? '' : formatAmount(item.q * batch, item.u));

// Every ingredient at the current batch size, with a checkbox. `large` is cooking mode's version.
export function IngredientChecklist({ large = false }: { large?: boolean }) {
  const { recipe, batch, checked, toggleChecked } = useRecipe();

  return (
    <ul>
      {recipe.ingredients.map(item => {
        const done = checked.has(item.id);
        return (
          <li key={item.id} className="border-b border-[var(--card-border)] last:border-b-0">
            <label className={`flex items-start gap-3 ${large ? 'py-4 text-xl' : 'py-3'}`}>
              <input
                type="checkbox"
                checked={done}
                onChange={() => toggleChecked(item.id)}
                className={`shrink-0 accent-accent ${large ? 'mt-1 h-6 w-6' : 'mt-0.5 h-5 w-5'} ${focusRing}`}
              />
              <span className={`shrink-0 font-medium tabular-nums text-accent ${large ? 'w-24' : 'w-[4.5rem]'} ${done ? 'opacity-50' : ''}`}>
                {ingredientAmount(item, batch)}
              </span>
              <span className={`min-w-0 ${large ? 'text-primary' : 'text-body'} ${done ? 'line-through opacity-50' : ''}`}>{item.name}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

// The Ingredients panel: batch buttons, the dish note, the photo, the checklist and the equipment.
export function Ingredients({ photoSize }: { photoSize: { width: number; height: number } }) {
  const { recipe, slug, batch, setBatch, batchNote } = useRecipe();
  const photo = recipe.images.ingredients;

  return (
    <>
      <div role="group" aria-label="Batch size" className="flex gap-2">
        {BATCHES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={batch === value}
            onClick={() => setBatch(value)}
            className={`flex-1 py-2 text-sm ${batch === value ? accentButton : pillButton}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{batchNote}</p>

      {/* Shown whole, at its own shape: cropping it cut ingredients out of the frame. */}
      <Image
        src={recipeImage(slug, photo)}
        alt={recipe.images.alt[photo] ?? ''}
        width={photoSize.width}
        height={photoSize.height}
        sizes="(min-width: 1024px) 320px, 100vw"
        className="mt-5 h-auto w-full rounded-lg bg-pill"
      />

      <div className="mt-3">
        <IngredientChecklist />
      </div>

      <p className="mt-5 text-sm text-body">
        <span className="text-primary">You&apos;ll need:</span> {recipe.equipment.join(', ')}.
      </p>
    </>
  );
}

// Step text with its {amounts} highlighted and scaled to the batch size.
export function StepText({ text }: { text: string }) {
  const { batch } = useRecipe();

  return (
    <>
      {stepParts(text, batch).map((part, i) => (
        <Fragment key={i}>
          {typeof part === 'string' ? part : <span className="whitespace-nowrap font-medium text-accent">{part.amount}</span>}
        </Fragment>
      ))}
    </>
  );
}

export function StepPhotos({ photos, large = false }: { photos: string[]; large?: boolean }) {
  const { recipe, slug } = useRecipe();
  if (photos.length === 0) return null;

  return (
    <div className={`grid gap-3 ${large ? 'mt-8 grid-cols-1 sm:grid-cols-2' : 'mt-4 grid-cols-2 sm:grid-cols-3'}`}>
      {photos.map(photo => (
        <div key={photo} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-pill">
          <Image
            src={recipeImage(slug, photo)}
            alt={recipe.images.alt[photo] ?? ''}
            fill
            sizes={large ? '(min-width: 640px) 370px, 100vw' : '(min-width: 640px) 230px, 45vw'}
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}

export const minutes = (seconds: number) => `${Math.round(seconds / 60)} min`;

// The numbered steps, each with its time and photos.
export function Method() {
  const { recipe } = useRecipe();

  return (
    <ol>
      {recipe.steps.map((step, i) => (
        // On phones the number sits beside the title so the text gets the full width; from `sm` it's
        // a column of its own.
        <li key={step.title} className="border-b border-[var(--card-border)] py-5 first:pt-0 last:border-b-0 sm:grid sm:grid-cols-[2.25rem_minmax(0,1fr)] sm:gap-4 sm:py-6">
          <span className="hidden text-3xl font-light leading-none tabular-nums text-accent sm:block" aria-hidden="true">{i + 1}</span>
          <div>
            <h3 className="mb-2 text-xl text-primary">
              <span className="mr-2.5 font-light tabular-nums text-accent sm:hidden" aria-hidden="true">{i + 1}</span>
              {step.title}
            </h3>
            <p className="leading-relaxed text-body"><StepText text={step.text} /></p>
            {step.timer ? (
              <span className="mt-3 inline-block rounded-full bg-pill px-3 py-1 text-sm tabular-nums text-pill-text">{minutes(step.timer)}</span>
            ) : null}
            <StepPhotos photos={step.photos} />
          </div>
        </li>
      ))}
    </ol>
  );
}
