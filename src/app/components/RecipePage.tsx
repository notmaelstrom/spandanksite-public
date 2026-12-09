import Image from './SizedImage';
import Link from 'next/link';
import path from 'node:path';
import sharp from 'sharp';
import { recipeImage, SITE_URL, type Recipe } from '@/content/recipes';
import { nutritionFacts, nutritionSchema, type NutritionData } from '@/content/nutrition';
import CookingMode from './CookingMode';
import NutritionFacts from './NutritionFacts';
import { Ingredients, Method, RecipeProvider, StartCooking, type BatchNotes } from './Recipe';

type RecipePageProps = {
  slug: string; // Folder name under /recipes and public/recipes.
  recipe: Recipe;
  schema: object; // schema.org Recipe data, with image paths written as `images/<file>`.
  facts: string[];
  batchNotes: BatchNotes;
  children?: React.ReactNode; // Extra panels shown between the steps and the notes.
  // Per-serving Nutrition Facts, from src/content/recipes/<slug>.nutrition.json. Shown before the notes
  // and added to the structured data.
  nutrition?: { data: NutritionData; servingSize: string };
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
// The home page cards' frosted look, without their hover lift: these panels aren't links. Less
// padding on phones so ingredient names and notes get the width.
export const recipePanel = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 sm:p-6 shadow-[var(--card-shadow)]';
export const recipePanelHeading = `text-3xl font-serif font-normal mb-4 sm:mb-6 ${headingGradient}`;

export default async function RecipePage({ slug, recipe, schema, facts, batchNotes, children, nutrition }: RecipePageProps) {
  const { images } = recipe;
  const nutritionPerServing = nutrition && nutritionFacts(recipe, nutrition.data);
  // The ingredients photo is shown uncropped, so the page needs its real shape (read at build time).
  const { width = 4, height = 3 } = await sharp(path.join(process.cwd(), 'public', recipeImage(slug, images.ingredients))).metadata();
  // Structured data needs the photos' full public URLs; `<` is escaped so the JSON can't end the script tag.
  const jsonLd = JSON.stringify(nutritionPerServing ? { ...schema, nutrition: nutritionSchema(nutritionPerServing) } : schema)
    .replaceAll('"images/', `"${SITE_URL}${recipeImage(slug, '')}`)
    .replace(/</g, '\\u003c');

  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="max-w-6xl mx-auto">
        <RecipeProvider recipe={recipe} slug={slug} batchNotes={batchNotes}>
          <div className="mb-6 sm:mb-8">
            <Link href="/recipes" className="text-muted hover:text-accent transition-colors hover-underline">
              ← Back to recipes
            </Link>
          </div>

          <header className="mb-8 sm:mb-12">
            <h1 className={`text-4xl md:text-6xl font-serif font-normal mb-5 sm:mb-8 ${headingGradient}`}>{recipe.title}</h1>
            <p className="max-w-3xl text-body hover:text-body-hover sm:text-lg leading-relaxed transition-colors">{recipe.description}</p>
            <ul className="mt-6 sm:mt-8 flex flex-wrap gap-2 sm:gap-3">
              {facts.map(fact => (
                <li key={fact} className="px-3 py-1.5 text-sm sm:px-4 sm:py-2 sm:text-base rounded-full bg-pill text-pill-text">{fact}</li>
              ))}
            </ul>
            <StartCooking />
          </header>

          <section aria-label="Photos" className="mb-10 sm:mb-16 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-[2fr_1fr_1fr]">
            <div className="relative col-span-2 aspect-[4/3] overflow-hidden rounded-lg bg-pill md:col-span-1">
              <Image
                src={recipeImage(slug, images.hero)}
                alt={images.alt[images.hero] ?? ''}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
                preload
              />
            </div>
            {images.gallery.map(photo => (
              <div key={photo} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-pill md:aspect-auto">
                <Image src={recipeImage(slug, photo)} alt={images.alt[photo] ?? ''} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 items-start gap-10 sm:gap-12 lg:grid-cols-[22rem_minmax(0,1fr)]">
            {/* Stays in view beside the steps on wide screens, scrolling on its own if it's taller than the window. */}
            <aside aria-labelledby="ingredients-heading" className={`${recipePanel} lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto [scrollbar-width:thin]`}>
              <h2 id="ingredients-heading" className={recipePanelHeading}>Ingredients</h2>
              <Ingredients photoSize={{ width, height }} />
            </aside>

            <div className="space-y-10 sm:space-y-12">
              <div>
                <h2 className={recipePanelHeading}>Method</h2>
                <Method />
              </div>

              {children}

              {nutrition && nutritionPerServing && (
                <div className={recipePanel}>
                  <h2 className={recipePanelHeading}>Nutrition</h2>
                  <NutritionFacts facts={nutritionPerServing} servingSize={nutrition.servingSize} />
                </div>
              )}

              <div className={recipePanel}>
                <h2 className={recipePanelHeading}>Notes</h2>
                <ul className="list-disc pl-5 space-y-3 text-body">
                  {recipe.notes.map(note => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div className="mt-12 sm:mt-16 border-t border-[var(--card-border)] pt-8 text-body">
            <p>
              Adapted from{' '}
              <a href={recipe.source.url} target="_blank" rel="noopener noreferrer" className="text-accent hover-underline">
                {recipe.source.name}
              </a>
              . What&apos;s different in this version:
            </p>
            <ul className="mt-4 list-disc pl-5 space-y-2">
              {recipe.source.changes.map(change => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </div>

          <CookingMode />
        </RecipeProvider>
      </div>
    </main>
  );
}
