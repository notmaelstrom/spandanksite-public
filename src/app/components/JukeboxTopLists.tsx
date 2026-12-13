'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { TimeRange, TopListsByRange } from '../jukebox/spotify';

type RangeOption = {
  id: TimeRange;
  param: string;
  label: string;
  note: string;
};

// Spotify's /me/top endpoints expose three windows: short_term (~4 weeks), medium_term (~6 months),
// and long_term (~1 year + new data — the longest history window Spotify's Web API provides).
const RANGES: RangeOption[] = [
  { id: 'short_term', param: '4w', label: '4 weeks', note: 'Listening history from roughly the last 4 weeks.' },
  { id: 'medium_term', param: '6m', label: '6 months', note: 'Listening history from roughly the last 6 months.' },
  { id: 'long_term', param: '1y', label: 'Past year', note: 'Listening history from roughly the past year.' },
];

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
const unavailable = <p className="text-muted">Couldn&apos;t load this from Spotify right now.</p>;

function RangeTabs({
  range,
  onChoose,
  label,
}: {
  range: TimeRange;
  onChoose: (option: RangeOption) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap justify-center gap-2">
      {RANGES.map(option => {
        const active = option.id === range;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChoose(option)}
            className={`px-3.5 py-1.5 rounded-full text-sm transition-colors ${
              active
                ? 'bg-accent text-[var(--bg)]'
                : 'bg-pill text-pill-text hover:bg-pill-hover'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function JukeboxTopLists({ data }: { data: TopListsByRange }) {
  const [range, setRange] = useState<TimeRange>('short_term');

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('range');
    const match = RANGES.find(r => r.param === param || r.id === param);
    if (match) {
      // Read after mount so initial SSR output stays deterministic.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRange(match.id);
    }
  }, []);

  const choose = (option: RangeOption) => {
    setRange(option.id);
    const url = new URL(window.location.href);
    if (option.id === 'short_term') url.searchParams.delete('range');
    else url.searchParams.set('range', option.param);
    window.history.replaceState(null, '', url);
  };

  const current = RANGES.find(r => r.id === range) ?? RANGES[0];
  const tracks = data.tracks[range];
  const artists = data.artists[range];

  return (
    <>
      <section className="mb-20">
        <div className="flex flex-col items-center sm:flex-row sm:items-baseline sm:justify-between gap-4 mb-3">
          <h2 className={`text-3xl font-serif font-normal ${headingGradient}`}>My Top Tracks</h2>
          <RangeTabs range={range} onChoose={choose} label="Top tracks time range" />
        </div>
        <p className="text-sm text-muted mb-8 text-center sm:text-left">{current.note}</p>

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
        <div className="flex flex-col items-center sm:flex-row sm:items-baseline sm:justify-between gap-4 mb-3">
          <h2 className={`text-3xl font-serif font-normal ${headingGradient}`}>My Top Artists</h2>
          <RangeTabs range={range} onChoose={choose} label="Top artists time range" />
        </div>
        <p className="text-sm text-muted mb-8 text-center sm:text-left">{current.note}</p>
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
    </>
  );
}
