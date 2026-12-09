import type { Metadata } from 'next';
import RecipePage, { recipePanel, recipePanelHeading } from '../../components/RecipePage';
import recipe from '@/content/recipes/vegetable-lasagna.json';
import schema from '@/content/recipes/vegetable-lasagna.schema.json';
import nutrition from '@/content/recipes/vegetable-lasagna.nutrition.json';

export const metadata: Metadata = {
  title: 'Vegetable Lasagna',
  description: recipe.description,
};

// The layer diagram, in the theme's own colors so it reads in light and dark: marinara is the
// filled accent, mozzarella an accent outline, the filling a pill and noodles a dashed outline.
const layerStyles = {
  mozzarella: 'border border-accent text-accent',
  marinara: 'border border-accent bg-accent text-[var(--bg)]',
  noodles: 'border border-dashed border-[var(--card-border-hover)] text-body',
  filling: 'border border-pill bg-pill text-pill-text',
};

const layers: { kind: keyof typeof layerStyles; label: string }[] = [
  { kind: 'mozzarella', label: 'Mozzarella, all the way to the edges' },
  { kind: 'marinara', label: 'Marinara' },
  { kind: 'noodles', label: 'Noodles' },
  { kind: 'mozzarella', label: 'Mozzarella' },
  { kind: 'filling', label: 'Second half of the filling (no sauce)' },
  { kind: 'noodles', label: 'Noodles' },
  { kind: 'mozzarella', label: 'Mozzarella' },
  { kind: 'marinara', label: 'Marinara' },
  { kind: 'filling', label: 'First half of the filling' },
  { kind: 'noodles', label: 'Noodles' },
  { kind: 'marinara', label: 'Marinara on the bottom' },
];

export default function VegetableLasagna() {
  return (
    <RecipePage
      slug="vegetable-lasagna"
      recipe={recipe}
      schema={schema}
      nutrition={{ data: nutrition, servingSize: '1 piece (⅛ of the dish)' }}
      facts={['425°F oven', '9×13 dish', 'Serves 8', 'About 1 hr 20 min', 'Vegetarian']}
      batchNotes={{
        0.5: 'Half batch: use an 8×8 or 9×9 dish. Times stay the same.',
        1: 'One 9×13 dish.',
        2: 'Double batch: two 9×13 dishes, baked side by side.',
      }}
    >
      <div className={recipePanel}>
        <h2 className={recipePanelHeading}>Layer order, top to bottom</h2>
        <ol className="max-w-md space-y-1.5">
          {layers.map(({ kind, label }, i) => (
            <li key={i} className={`rounded-md px-4 py-1.5 text-sm ${layerStyles[kind]}`}>{label}</li>
          ))}
        </ol>
      </div>
    </RecipePage>
  );
}
