// Recipes shown under /recipes. Each recipe's data lives in src/content/recipes/<slug>.json (the
// source of truth: don't reword it) and its photos in public/recipes/<slug>/.

import vegetableLasagna from './recipes/vegetable-lasagna.json';
import type { Recipe } from './recipe-format';

// Listed on the /recipes index, newest first.
export const RECIPES: { slug: string; recipe: Recipe }[] = [
  { slug: 'vegetable-lasagna', recipe: vegetableLasagna },
];
