'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { NowPlaying as Track } from '../jukebox/spotify';

const POLL_MS = 30_000;

// A record with the album art as its label. It spins while playing and the tonearm swings onto it;
// the global reduced-motion rule stops both.
function Turntable({ image, playing }: { image: string | null; playing: boolean }) {
  return (
    <div className="relative h-48 w-48 sm:h-56 sm:w-56 shrink-0 rounded-lg bg-pill p-4">
      <div
        className={`vinyl relative h-full w-full rounded-full p-[6%] animate-[spin_6s_linear_infinite] ${playing ? '' : '[animation-play-state:paused]'}`}
      >
        {image && (
          <Image src={image} alt="" width={224} height={224} loading="eager" className="h-full w-full rounded-full object-cover" />
        )}
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--bg)]" aria-hidden="true" />
      </div>
      <div
        className={`absolute right-5 top-4 h-[55%] w-1.5 origin-top rounded-full bg-primary transition-transform duration-700 ${playing ? 'rotate-[28deg]' : 'rotate-[8deg]'}`}
        aria-hidden="true"
      >
        <span className="absolute -left-1 -top-1 h-3.5 w-3.5 rounded-sm bg-primary" />
        <span className="absolute -bottom-1 -left-[3px] h-3 w-3 rounded-full bg-primary" />
      </div>
      {/* Hi-fi plinth speed silkscreen + power/strobe LED (lit only while spinning). */}
      <span
        className="pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-1.5 font-mono text-[10px] leading-none tracking-[0.06em] text-muted"
        aria-hidden="true"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full transition-colors ${
            playing ? 'bg-accent shadow-[0_0_6px_var(--accent-soft)]' : 'bg-muted opacity-40'
          }`}
        />
        33⅓
      </span>
    </div>
  );
}

export default function NowPlaying() {
  const [track, setTrack] = useState<Track | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/now-playing', { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Track | null;
        if (!cancelled) {
          setTrack(data);
          setStatus('ready');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    };

    load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener('visibilitychange', load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center sm:flex-row gap-6" aria-busy="true">
        <div className="h-48 w-48 sm:h-56 sm:w-56 rounded-lg bg-pill" />
        <div className="flex flex-col items-center sm:items-start space-y-2">
          <div className="h-5 w-48 rounded bg-pill" />
          <div className="h-4 w-28 rounded bg-pill" />
        </div>
      </div>
    );
  }

  if (!track) {
    return <p className="text-muted text-center sm:text-left">{status === 'error' ? 'Couldn’t reach Spotify right now.' : 'Nothing playing right now.'}</p>;
  }

  return (
    <a
      href={track.url}
      target="_blank"
      rel="noopener noreferrer"
      // Centered on phones, where the turntable sits above the text; side by side from `sm`.
      className="flex flex-col items-center text-center sm:flex-row sm:text-left gap-6 w-fit mx-auto sm:mx-0"
    >
      <Turntable image={track.image} playing={track.isPlaying} />
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2.5 text-sm text-muted mb-1">
          <span className={`vu-meter ${track.isPlaying ? 'vu-meter--live' : ''}`} aria-hidden="true">
            <span /><span /><span /><span />
          </span>
          <span>
            {track.isPlaying ? (
              <>
                Listening now <span className="font-mono text-xs text-accent">· 33⅓ RPM</span>
              </>
            ) : (
              'Last played'
            )}
          </span>
        </p>
        <p className="text-xl text-primary hover:text-accent transition-colors">{track.title}</p>
        <p className="text-body">{track.artists}</p>
      </div>
    </a>
  );
}
