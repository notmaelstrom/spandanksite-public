// Per-serving Nutrition Facts for a recipe, worked out from its src/content/recipes/<slug>.nutrition.json:
// each ingredient's totals for one batch (from USDA data or the product's label, noted in `basis`),
// summed, divided by the recipe's servings and rounded the way a US Nutrition Facts label is
// (FDA, 21 CFR 101.9). The numbers are estimates, so the page shows the assumptions with them.

import type { Recipe } from './recipes';

const NUTRIENTS = ['calories', 'fat', 'saturatedFat', 'cholesterol', 'sodium', 'carbohydrate', 'fiber', 'sugars', 'protein'] as const;
export type Nutrient = (typeof NUTRIENTS)[number];

export type NutritionData = {
  assumptions: string[];
  ingredients: ({ id: string; basis: string } & Record<Nutrient, number>)[];
};

// FDA Daily Values for adults (2,000 calorie diet). Sugars and protein carry no %DV on a standard label.
const DAILY_VALUES: Partial<Record<Nutrient, number>> = {
  fat: 78,
  saturatedFat: 20,
  cholesterol: 300,
  sodium: 2300,
  carbohydrate: 275,
  fiber: 28,
};

const UNITS: Record<Nutrient, string> = {
  calories: '',
  fat: 'g',
  saturatedFat: 'g',
  cholesterol: 'mg',
  sodium: 'mg',
  carbohydrate: 'g',
  fiber: 'g',
  sugars: 'g',
  protein: 'g',
};

const toNearest = (value: number, step: number) => Math.round(value / step) * step;

// The label's rounding rules, returned as the text the label prints ("19g", "less than 1g").
function labelAmount(nutrient: Nutrient, value: number): string {
  const unit = UNITS[nutrient];
  switch (nutrient) {
    case 'calories':
      return String(value < 5 ? 0 : value <= 50 ? toNearest(value, 5) : toNearest(value, 10));
    case 'fat':
    case 'saturatedFat':
      return `${value < 0.5 ? 0 : value < 5 ? toNearest(value, 0.5) : Math.round(value)}${unit}`;
    case 'cholesterol':
      return value < 2 ? `0${unit}` : value <= 5 ? `less than 5${unit}` : `${toNearest(value, 5)}${unit}`;
    case 'sodium':
      return `${value < 5 ? 0 : value <= 140 ? toNearest(value, 5) : toNearest(value, 10)}${unit}`;
    default:
      if (value < 0.5) return `0${unit}`;
      if (value < 1) return `less than 1${unit}`;
      return `${Math.round(value)}${unit}`;
  }
}

export type NutritionRow = { nutrient: Nutrient; value: number; amount: string; dailyValue?: number };

export type NutritionFacts = {
  servings: number;
  rows: Record<Nutrient, NutritionRow>;
  assumptions: string[];
};

export function nutritionFacts(recipe: Recipe, data: NutritionData): NutritionFacts {
  // A typo'd id would quietly drop an ingredient from the totals, so fail the build instead.
  const ids = new Set(recipe.ingredients.map(ingredient => ingredient.id));
  for (const { id } of data.ingredients) {
    if (!ids.has(id)) throw new Error(`Nutrition data names "${id}", which isn't an ingredient of ${recipe.title}.`);
  }

  const rows = Object.fromEntries(
    NUTRIENTS.map(nutrient => {
      const value = data.ingredients.reduce((sum, ingredient) => sum + ingredient[nutrient], 0) / recipe.servings;
      const daily = DAILY_VALUES[nutrient];
      const row: NutritionRow = { nutrient, value, amount: labelAmount(nutrient, value) };
      if (daily) row.dailyValue = Math.round((value / daily) * 100);
      return [nutrient, row];
    }),
  ) as Record<Nutrient, NutritionRow>;

  return { servings: recipe.servings, rows, assumptions: data.assumptions };
}

// schema.org NutritionInformation for the recipe's JSON-LD, per serving, in the label's rounded amounts.
export function nutritionSchema({ rows, servings }: NutritionFacts) {
  const text = (nutrient: Nutrient) => rows[nutrient].amount.replace(/(\d)(m?g)$/, '$1 $2');
  return {
    '@type': 'NutritionInformation',
    servingSize: `1/${servings} of the recipe`,
    calories: `${rows.calories.amount} calories`,
    fatContent: text('fat'),
    saturatedFatContent: text('saturatedFat'),
    cholesterolContent: text('cholesterol'),
    sodiumContent: text('sodium'),
    carbohydrateContent: text('carbohydrate'),
    fiberContent: text('fiber'),
    sugarContent: text('sugars'),
    proteinContent: text('protein'),
  };
}
