import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
const link = 'text-body hover:text-accent transition-colors hover-underline';

const destinations = [
  { href: '/', label: 'Home' },
  { href: '/work', label: 'Experience' },
  { href: '/work#projects', label: 'Projects' },
  { href: '/resume', label: 'Resume' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/jukebox', label: 'Jukebox' },
  { href: '/recipes', label: 'Recipes' },
];

// Replaces Next's built-in 404, which brings its own black/white styles keyed to the system color
// scheme instead of the site's theme. Rendered inside the root layout, so the header, theme toggle
// and custom cursor all work here.
export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <section className="max-w-4xl mx-auto text-center">
        <h1 className={`text-7xl md:text-9xl font-serif font-normal ${headingGradient}`}>404</h1>
        <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        <p className="mt-8 text-lg md:text-xl text-secondary">This page doesn&apos;t exist, or it has moved.</p>
        <nav aria-label="Pages" className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {destinations.map(({ href, label }) => (
            <Link key={href} href={href} className={link}>
              {label}
            </Link>
          ))}
        </nav>
      </section>
    </main>
  );
}
