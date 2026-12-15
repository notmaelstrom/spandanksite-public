'use client';

import { useEffect, useRef, useState } from 'react';
import { copyText } from './copyText';

type Status = 'idle' | 'copied' | 'failed';

// Shares a link (never a file): the system share sheet on phones and tablets, a copied link on
// laptops, where browsers' share dialogs are clumsier than a paste.
export default function ShareButton({ getUrl, className }: { getUrl: () => string; className: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const url = getUrl();
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return; // Closed the sheet without sharing.
      }
    }
    setStatus((await copyText(url)) ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 2000);
  };

  const message = status === 'copied' ? 'Link copied' : status === 'failed' ? 'Couldn’t copy the link' : '';

  return (
    <span className="relative flex">
      <button type="button" onClick={share} className={className} aria-label="Share photo link">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          {status === 'copied' ? <path d="M4 10.5l4 4 8-9" /> : <path d="M10 12.5V3M6.5 6L10 2.5 13.5 6M6 9H4.5v8h11V9H14" />}
        </svg>
      </button>
      <span
        role="status"
        className={message ? 'pointer-events-none absolute right-0 top-full z-10 mt-2 whitespace-nowrap rounded-full bg-black/80 px-3 py-1.5 text-sm text-white' : 'sr-only'}
      >
        {message}
      </span>
    </span>
  );
}
