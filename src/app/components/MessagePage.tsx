import Link from 'next/link';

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

// The centered page the 404 (not-found.tsx) and error (error.tsx) pages share: a big title, a line
// of text, an optional action, and links to the main pages.
export default function MessagePage({ title, titleClass, text, children }: {
  title: string;
  titleClass: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex items-center p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <section className="max-w-4xl mx-auto text-center">
        <h1 className={`${titleClass} font-serif font-normal ${headingGradient}`}>{title}</h1>
        <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        <p className="mt-8 text-lg md:text-xl text-secondary">{text}</p>
        {children}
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
