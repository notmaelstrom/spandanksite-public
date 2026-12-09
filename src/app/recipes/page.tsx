import type { Metadata } from 'next';
import Image from '../components/SizedImage';
import Link from 'next/link';
import { recipeImage, RECIPES } from '@/content/recipes';

export const metadata: Metadata = {
  title: 'Recipes',
  description: 'Recipes Spandan Kottakota cooks, each with a step-by-step cooking mode.',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';

export default function RecipesPage() {
  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-12 md:mb-16">
          <h1 className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Recipes</h1>
          <p className="mt-6 text-lg text-body">Things I cook, each with a step-by-step cooking mode.</p>
          <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        </header>

        <section className="max-w-4xl mx-auto grid grid-cols-1 gap-8">
          {RECIPES.map(({ slug, recipe }, i) => (
            <Link key={slug} href={`/recipes/${slug}`} className="group rounded-lg w-full overflow-hidden sm:flex">
              <div className="relative aspect-[4/3] sm:w-72 sm:shrink-0">
                <Image
                  src={recipeImage(slug, recipe.images.hero)}
                  alt={recipe.images.alt[recipe.images.hero] ?? ''}
                  fill
                  sizes="(min-width: 640px) 288px, 100vw"
                  className="object-cover"
                  preload={i === 0}
                />
              </div>
              <div className="p-6">
                <h2 className="text-xl mb-2 group-hover:text-accent transition-colors">{recipe.title}</h2>
                <p className="text-body group-hover:text-body-hover mb-4 transition-colors">{recipe.description}</p>
                <p className="text-sm text-muted group-hover:text-body transition-colors">
                  Serves {recipe.servings}
                </p>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
