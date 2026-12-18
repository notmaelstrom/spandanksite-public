import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { headingGradient } from '../../components/styles';

// Platen's public homepage, for Google's brand verification of its Drive sign-in (and for anyone curious).
// Platen itself is the separate app at /platen (platen-app/), outside the site's layout.

export const metadata: Metadata = {
  title: 'Platen',
  description: 'Platen is a typewriter-style writing app with outlines, word goals and optional Google Drive sync, made by Spandan Kottakota.',
};

const link = 'text-accent hover-underline';

export default function PlatenAboutPage() {
  return (
    <main className="min-h-page p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <article className="max-w-4xl mx-auto">
        <p className="text-xs font-mono uppercase tracking-wider text-accent">Writing app</p>
        <h1 className={`mt-3 text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Platen</h1>
        <p className="mt-6 text-lg sm:text-xl text-body leading-relaxed max-w-2xl">
          A quiet, typewriter-style place to write. The line you&apos;re on stays near the middle of the screen, the
          way paper sits on a typewriter&apos;s platen, and everything else fades while you type.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/platen" className="rounded-full bg-accent px-5 py-2.5 text-[var(--bg)] font-medium hover:opacity-90 transition-opacity">
            Open Platen →
          </a>
          <Link href="/platen/privacy" className="rounded-full border border-[var(--card-border)] bg-pill px-5 py-2.5 text-pill-text hover:bg-pill-hover transition-colors">
            Privacy policy
          </Link>
        </div>

        <figure className="mt-12 -mx-4 sm:mx-0">
          <Image src="/platen-about/platen-ink.webp" alt="Platen with a document open: a page of serif text in the middle, the list of documents on the left, and an outline with word counts for each section on the right." width={1600} height={1000} unoptimized preload className="platen-shot-dark w-full h-auto rounded-xl border border-[var(--card-border)]" />
          <Image src="/platen-about/platen-paper.webp" alt="Platen with a document open: a page of serif text in the middle, the list of documents on the left, and an outline with word counts for each section on the right." width={1600} height={1000} unoptimized className="platen-shot-light w-full h-auto rounded-xl border border-[var(--card-border)]" />
        </figure>

        <div className="deep-dive mt-12">
          <h2>What it does</h2>
          <ul>
            <li>Typewriter scrolling and soft key sounds, with a zen mode that hides everything but the page.</li>
            <li>An outline beside the page, where each section follows a paragraph and shows its word count against a budget.</li>
            <li>Word goals, deadlines, daily stats and saved versions of each draft.</li>
            <li>Import from Word, OpenDocument, Rich Text, Markdown, HTML and plain text, and export to Word, Markdown, plain text or PDF.</li>
            <li>Works on phones and tablets, and can be added to a home screen as an app.</li>
          </ul>

          <h2>Your writing stays yours</h2>
          <p>
            Platen runs entirely in your browser. There&apos;s no account and no Platen server, so your documents are
            saved in your browser&apos;s own storage and nowhere else unless you choose otherwise.
          </p>

          <h2>Google Drive sync (optional)</h2>
          <p>
            If you turn it on in Settings, Platen signs in with your Google account and saves each document as a
            Markdown file in a &ldquo;Platen&rdquo; folder in your own Google Drive, along with your Platen settings, so
            your writing follows you between devices. You can also open a document from your Drive with Google&apos;s
            file picker. Each device&apos;s documents sync with one Google account, so if you sign in as someone else,
            Platen asks first, and switching accounts keeps each account&apos;s documents in its own Drive.
          </p>
          <p>
            Platen asks only for Google&apos;s narrowest Drive permission, which lets it see the files it creates and
            the files you choose to open with it, and nothing else in your Drive. It talks to Google directly from your
            browser, and you can disconnect at any time in Settings. The{' '}
            <Link href="/platen/privacy" className={link}>
              privacy policy
            </Link>{' '}
            explains exactly what&apos;s stored and where.
          </p>

          <h2>Who makes it</h2>
          <p>
            Platen is made by{' '}
            <Link href="/" className={link}>
              Spandan Kottakota
            </Link>
            , an electrical engineering student at UC San Diego. Questions or problems:{' '}
            <a href="mailto:spandankottakota@gmail.com" className={link}>
              spandankottakota@gmail.com
            </a>
            .
          </p>
        </div>
      </article>
    </main>
  );
}
