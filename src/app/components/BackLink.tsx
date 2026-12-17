'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type BackTarget = {
  href: string;
  label: string;
};

type BackLinkProps = {
  fallback: BackTarget;
  // Used when the visitor navigated here from /work (preserving any active ?skill= query).
  fromWork: BackTarget;
  // Used when the visitor navigated here from / (the home page).
  fromHome?: BackTarget;
};

type StoredOrigin = {
  to: string;
  fromPath: string;
  fromSearch: string;
};

const STORAGE_KEY = 'back-origin';

const isDetail = (path: string) => path.startsWith('/experience/') || path.startsWith('/projects/');

// Record the page a visitor is leaving when they click an internal link, before Next.js updates
// window.location. Kept in sessionStorage keyed to the target path so URLs stay clean (no
// ?from=work clutter) and a page refresh still remembers where they came from. Stepping between
// detail pages via Prev/Next carries forward the original / or /work origin.
export function recordLinkOrigin(target: EventTarget | null) {
  if (!(target instanceof Element)) return;
  const anchor = target.closest('a[href]');
  if (!(anchor instanceof HTMLAnchorElement)) return;
  if (anchor.origin !== window.location.origin) return;
  const to = anchor.pathname;
  const fromPath = window.location.pathname;
  if (to === fromPath) return;
  try {
    let originPath = fromPath;
    let originSearch = window.location.search;
    if (isDetail(fromPath) && isDetail(to)) {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const prev = JSON.parse(raw) as Partial<StoredOrigin>;
        if (prev.to === fromPath && prev.fromPath) {
          originPath = prev.fromPath;
          originSearch = prev.fromSearch ?? '';
        }
      }
    }
    const data: StoredOrigin = { to, fromPath: originPath, fromSearch: originSearch };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors (private browsing / disabled storage).
  }
}

function withSearch(href: string, search: string) {
  if (!search) return href;
  const [base, hash] = href.split('#');
  return `${base}${search}${hash ? `#${hash}` : ''}`;
}

export default function BackLink({ fallback, fromWork, fromHome }: BackLinkProps) {
  const pathname = usePathname();
  const [target, setTarget] = useState<BackTarget>(fallback);
  const workHref = fromWork.href;
  const workLabel = fromWork.label;
  const homeHref = fromHome?.href;
  const homeLabel = fromHome?.label;

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const stored = JSON.parse(raw) as Partial<StoredOrigin>;
      if (stored.to !== pathname) return;

      if (stored.fromPath === '/work') {
        const search = stored.fromSearch && stored.fromSearch.startsWith('?') ? stored.fromSearch : '';
        // Read after mount so the prerendered page stays static for every visitor.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTarget({ href: withSearch(workHref, search), label: workLabel });
      } else if (stored.fromPath === '/' && homeHref && homeLabel) {
        setTarget({ href: homeHref, label: homeLabel });
      }
    } catch {
      // Ignore storage / parse errors and keep fallback.
    }
  }, [pathname, workHref, workLabel, homeHref, homeLabel]);

  return (
    <Link href={target.href} className="tap-area text-muted hover:text-accent transition-colors hover-underline">
      ← {target.label}
    </Link>
  );
}
