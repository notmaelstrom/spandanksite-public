import type { Nutrient, NutritionFacts as Facts } from '@/content/nutrition';

// A US Nutrition Facts label drawn in the site's theme colors (the label's heavy black rules become
// the primary text color, so it reads in light and dark), with the assumptions beside it. Values are
// per serving and don't change with the batch size, since a bigger batch makes more servings.

type Row = { nutrient: Nutrient; label: string; indent?: boolean; bold?: boolean };

const ROWS: Row[] = [
  { nutrient: 'fat', label: 'Total Fat', bold: true },
  { nutrient: 'saturatedFat', label: 'Saturated Fat', indent: true },
  { nutrient: 'cholesterol', label: 'Cholesterol', bold: true },
  { nutrient: 'sodium', label: 'Sodium', bold: true },
  { nutrient: 'carbohydrate', label: 'Total Carbohydrate', bold: true },
  { nutrient: 'fiber', label: 'Dietary Fiber', indent: true },
  { nutrient: 'sugars', label: 'Total Sugars', indent: true },
  { nutrient: 'protein', label: 'Protein', bold: true },
];

export default function NutritionFacts({ facts, servingSize, className = '' }: { facts: Facts; servingSize: string; className?: string }) {
  const { rows, servings, assumptions } = facts;

  return (
    <div className={`flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8 ${className}`}>
      <section aria-label="Nutrition Facts label" className="w-full max-w-xs shrink-0 border border-primary p-2 text-primary">
        <p className="font-serif text-4xl leading-none font-semibold tracking-tight">Nutrition Facts</p>
        <div className="mt-1 border-b border-primary pb-1 text-sm">{servings} servings per recipe</div>
        <div className="flex justify-between gap-3 border-b-[10px] border-primary py-1 font-semibold">
          <span className="whitespace-nowrap">Serving size</span>
          <span className="text-right">{servingSize}</span>
        </div>

        <p className="pt-1 text-xs font-semibold">Amount per serving</p>
        <div className="flex items-end justify-between border-b-[5px] border-primary pb-1 leading-none">
          <span className="text-3xl font-bold">Calories</span>
          <span className="text-4xl font-bold">{rows.calories.amount}</span>
        </div>

        <p className="border-b border-primary py-1 text-right text-xs font-semibold">% Daily Value*</p>
        <table className="w-full text-sm">
          <tbody>
            {ROWS.map(({ nutrient, label, indent, bold }, i) => {
              const row = rows[nutrient];
              const rule = i === ROWS.length - 1 ? 'border-b-[10px]' : 'border-b';
              return (
                <tr key={nutrient} className={`${rule} border-primary`}>
                  <th scope="row" className={`py-1 text-left font-normal ${indent ? 'pl-4' : ''}`}>
                    <span className={bold ? 'font-semibold' : ''}>{label}</span> {row.amount}
                  </th>
                  <td className="py-1 pl-3 text-right font-semibold">{row.dailyValue !== undefined && `${row.dailyValue}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="pt-1.5 text-xs leading-snug text-body">
          * The % Daily Value tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000
          calories a day is used for general nutrition advice.
        </p>
      </section>

      <div className="text-body">
        <p className="font-semibold text-primary">These are estimates.</p>
        <p className="mt-2">
          Worked out from USDA data and the products&apos; labels for one batch, divided by {servings}. They assume:
        </p>
        <ul className="mt-3 list-disc pl-5 space-y-2">
          {assumptions.map(assumption => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
