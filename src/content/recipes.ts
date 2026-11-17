// Recipes shown under /recipes. Each recipe's data lives in src/content/recipes/<slug>.json (the
// source of truth: don't reword it) and its photos in public/recipes/<slug>/.

import vegetableLasagna from './recipes/vegetable-lasagna.json';

export const SITE_URL = 'https://spandan.kottakota.com';

export type Ingredient = {
  id: string;
  q: number | null; // Amount for one batch; null means "to taste" or "as needed".
  u: string;
  name: string;
};

export type Step = {
  title: string;
  text: string; // Scalable amounts are written in braces: {3/4 cup}.
  uses: string[]; // Ingredient ids.
  photos: string[];
  timer?: number; // Seconds.
  timerLabel?: string;
};

export type Recipe = {
  title: string;
  firstMade: string;
  description: string;
  yield: string;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  restMinutes: number;
  equipment: string[];
  ingredients: Ingredient[];
  steps: Step[];
  notes: string[];
  source: { name: string; url: string; changes: string[] };
  images: { hero: string; gallery: string[]; ingredients: string; alt: Record<string, string> };
};

// Listed on the /recipes index, newest first.
export const RECIPES: { slug: string; recipe: Recipe }[] = [
  { slug: 'vegetable-lasagna', recipe: vegetableLasagna },
];

export const recipeImage = (slug: string, file: string) => `/recipes/${slug}/${file}`;

const FRACTIONS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];

// 1.375 -> "1⅜". Rounded to the nearest eighth, and never down to nothing.
export function formatQuantity(quantity: number) {
  const eighths = Math.max(1, Math.round(quantity * 8));
  const whole = Math.floor(eighths / 8);
  return `${whole || ''}${FRACTIONS[eighths % 8]}`;
}

// "1 cup", "1½ cups", "¼ tsp"; just the number when there's no unit (2 onions).
export function formatAmount(quantity: number, unit: string) {
  const text = formatQuantity(quantity);
  if (!unit) return text;
  const isCup = unit === 'cup' || unit === 'cups';
  return `${text} ${isCup ? (Math.round(quantity * 8) > 8 ? 'cups' : 'cup') : unit}`;
}

// "1 1/2" -> 1.5
function parseQuantity(text: string) {
  return text.trim().split(/\s+/).reduce((sum, part) => {
    const [top, bottom] = part.split('/');
    return sum + (bottom ? Number(top) / Number(bottom) : Number(top));
  }, 0);
}

// Splits step text into plain strings and amounts scaled to the batch size.
export function stepParts(text: string, batch: number): (string | { amount: string })[] {
  return text.split(/(\{[^}]+\})/).filter(Boolean).map(part => {
    const match = part.match(/^\{([\d/ ]+?)\s+([a-z]+)\}$/);
    return match ? { amount: formatAmount(parseQuantity(match[1]) * batch, match[2]) } : part;
  });
}

// A short name for an ingredient chip: "low-fat cottage cheese (one 16 oz tub), divided" -> "low-fat cottage cheese".
export function shortIngredientName(name: string) {
  return name.replace(/\s*\([^)]*\)/g, '').replace(/, (divided|finely diced|to taste|enough for .*)$/, '');
}
