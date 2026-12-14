import type { Metadata } from 'next';
import JukeboxTopLists from '../components/JukeboxTopLists';
import NowPlaying from '../components/NowPlaying';
import { getAllTopLists } from './spotify';

export const metadata: Metadata = {
  title: 'Jukebox',
  description: 'What Spandan Kottakota has been listening to on Spotify.',
};

// Top tracks and artists are re-fetched from Spotify at most once an hour, in the background (the page
// is static between rebuilds; see getAccessToken). Now Playing polls /api/now-playing on its own.
export const revalidate = 3600;

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';

export default async function JukeboxPage() {
  const topLists = await getAllTopLists();

  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-12 md:mb-16">
          <h1 className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Jukebox</h1>
          <p className="mt-6 text-lg text-body">What I&apos;ve been listening to lately, straight from Spotify.</p>
          <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        </header>

        <section className="mb-20 text-center sm:text-left">
          <h2 className={`text-3xl font-serif font-normal mb-8 ${headingGradient}`}>Now Playing</h2>
          <NowPlaying />
        </section>

        <JukeboxTopLists data={topLists} />
      </div>
    </main>
  );
}
