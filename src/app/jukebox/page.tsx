import type { Metadata } from 'next';
import Image from 'next/image';
import NowPlaying from '../components/NowPlaying';
import { getTopArtists, getTopTracks } from './spotify';

export const metadata: Metadata = {
  title: 'Jukebox',
  description: 'What Spandan Kottakota has been listening to on Spotify.',
};

// Top tracks and artists are re-fetched from Spotify at most once an hour; Now Playing polls on its own.
export const revalidate = 3600;

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
const unavailable = <p className="text-muted">Couldn&apos;t load this from Spotify right now.</p>;

export default async function JukeboxPage() {
  const [tracks, artists] = await Promise.all([getTopTracks(), getTopArtists()]);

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

        <section className="mb-20">
          {/* Centered on phones like Now Playing; the list below keeps its own alignment. */}
          <div className="text-center sm:text-left">
            <h2 className={`text-3xl font-serif font-normal mb-8 ${headingGradient}`}>My Top Tracks</h2>
          </div>
          {tracks?.length ? (
            // `group/track` rather than `group`: plain `.group` gets the frosted card styling in globals.css.
            <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-10">
              {tracks.map(track => (
                <li key={track.id}>
                  <a href={track.url} target="_blank" rel="noopener noreferrer" className="group/track block">
                    <div className="relative">
                      {/* A record tucked behind the cover that slides up on hover. */}
                      <div className="vinyl absolute inset-x-[6%] top-0 aspect-square rounded-full transition-transform duration-500 group-hover/track:-translate-y-[22%]" aria-hidden="true" />
                      {track.image ? (
                        <Image
                          src={track.image}
                          alt=""
                          width={300}
                          height={300}
                          sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
                          className="relative aspect-square w-full rounded-lg object-cover shadow-[var(--card-shadow)]"
                        />
                      ) : (
                        <div className="relative aspect-square w-full rounded-lg bg-pill" />
                      )}
                    </div>
                    <p className="mt-3 text-primary group-hover/track:text-accent transition-colors truncate">{track.title}</p>
                    <p className="text-sm text-body truncate">{track.artists}</p>
                  </a>
                </li>
              ))}
            </ol>
          ) : unavailable}
        </section>

        <section>
          <div className="text-center sm:text-left">
            <h2 className={`text-3xl font-serif font-normal mb-8 ${headingGradient}`}>My Top Artists</h2>
          </div>
          {artists?.length ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-8">
              {artists.map(artist => (
                <li key={artist.id}>
                  <a href={artist.url} target="_blank" rel="noopener noreferrer" className="group/artist flex items-center gap-6">
                    {artist.image ? (
                      <Image src={artist.image} alt="" width={80} height={80} className="h-20 w-20 shrink-0 rounded-full object-cover" />
                    ) : (
                      <div className="h-20 w-20 shrink-0 rounded-full bg-pill" />
                    )}
                    <div className="min-w-0">
                      <p className="text-lg text-primary group-hover/artist:text-accent transition-colors truncate">{artist.name}</p>
                      {artist.followers !== null && (
                        <p className="text-body">{artist.followers.toLocaleString('en-US')} followers</p>
                      )}
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          ) : unavailable}
        </section>
      </div>
    </main>
  );
}
