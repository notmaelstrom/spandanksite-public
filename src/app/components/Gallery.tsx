'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CAMERAS, SUBJECTS, isCamera, isSubject } from '@/content/gallery-filters';
import type { Photo } from '../gallery/photos';
import { GalleryFilterBar, KEYS, NONE, isActive, type Filters, type Group } from './GalleryFilters';
import Lightbox from './Lightbox';

type GalleryProps = {
  photos: Photo[];
};

// One layout per breakpoint, all rendered so there's no layout shift on hydration; CSS shows one.
// Images in hidden layouts are lazy and display: none, so the browser doesn't fetch them.
// Phones get two columns too (one column made the page ~42 screens long); a tap opens the photo
// full size in the lightbox.
const LAYOUTS = [
  { columns: 2, className: 'flex lg:hidden' },
  { columns: 3, className: 'hidden lg:flex' },
];

// Same value in every layout so the first photo's preload is shared rather than fetched per layout.
// `sizes` only picks which resolution to download; the layout sets the displayed size. On laptop and
// desktop widths (3 columns, ~368px each) it asks for twice the column width, so a 1x screen gets
// ~768px instead of ~384px and thumbnails stay sharp. Phones and tablets show two columns, so half
// the width (phones download half-size thumbnails).
const SIZES = '(min-width: 1280px) 736px, (min-width: 1024px) 66vw, 50vw';

// Above Next's default of 75: at thumbnail size AVIF's smoothing showed as softness and blocky
// edges on laptop screens. Thumbnails are small, so the extra bytes are cheap.
const QUALITY = 90;

// Masonry that keeps data order reading left to right, top to bottom: each photo goes into the
// currently shortest column. (CSS columns would fill top to bottom, putting the newest photos
// down the first column instead of across the top.)
function distribute(photos: Photo[], columns: number) {
  const cols = Array.from({ length: columns }, () => ({ height: 0, indexes: [] as number[] }));
  photos.forEach((photo, i) => {
    const shortest = cols.reduce((min, col) => (col.height < min.height ? col : min));
    shortest.indexes.push(i);
    shortest.height += photo.height / photo.width;
  });
  return cols.map(col => col.indexes);
}

/*
  Filters: one choice each of subject, camera and year (content/gallery-filters.ts); a photo shows
  when it matches all of them. Like the /work skill filter: the choice is kept in the URL
  (/gallery?subject=night&camera=r6) and read after mount, so the page stays static and shows every
  photo without JavaScript. When it changes, photos that drop out fade first, then the rest slide
  to their new places (FLIP with the Web Animations API) and new ones rise in.
*/
const LEAVE_MS = 160;
const MOVE_MS = 420;
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const matches = (photo: Photo, filters: Filters) =>
  (!filters.subject || (photo.subjects ?? []).includes(filters.subject)) &&
  (!filters.camera || photo.camera === filters.camera) &&
  (!filters.year || photo.year === filters.year);

function readUrl(years: string[]): Filters {
  const params = new URLSearchParams(window.location.search);
  const subject = params.get('subject');
  const camera = params.get('camera');
  const year = params.get('year');
  return {
    subject: isSubject(subject) ? subject : null,
    camera: isCamera(camera) ? camera : null,
    year: year && years.includes(year) ? year : null,
  };
}

function writeUrl(filters: Filters) {
  const url = new URL(window.location.href);
  for (const key of KEYS) {
    const value = filters[key];
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, '', url);
}

// Named Tailwind groups (group/grid, group/photo) because a bare `group` class picks up the
// frosted-card styles in globals.css.
export default function Gallery({ photos }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // `filters` drives the pills and URL at once; `shown` filters the grid, after leaving photos fade.
  const [filters, setFilters] = useState<Filters>(NONE);
  const [shown, setShown] = useState<Filters>(NONE);
  // Each rendered photo's <figure>, keyed by layout and src (both layouts are in the page).
  const [figures] = useState(() => new Map<string, { el: HTMLElement; photo: Photo }>());
  const before = useRef<Map<string, DOMRect> | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);

  const years = useMemo(
    () => [...new Set(photos.flatMap(photo => (photo.year ? [photo.year] : [])))].sort().reverse(),
    [photos],
  );
  const groups: Group[] = useMemo(
    () => [
      { key: 'subject', label: 'Subject', options: SUBJECTS },
      { key: 'camera', label: 'Camera', options: CAMERAS },
      { key: 'year', label: 'Year', options: years.map(year => ({ id: year, label: year })) },
    ],
    [years],
  );

  const visible = useMemo(() => photos.filter(photo => matches(photo, shown)), [photos, shown]);
  const layouts = useMemo(
    () => LAYOUTS.map(layout => ({ ...layout, cols: distribute(visible, layout.columns) })),
    [visible],
  );

  useEffect(() => {
    const fromUrl = readUrl(years);
    if (isActive(fromUrl)) {
      // Read after mount so the prerendered page stays the same for every link.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFilters(fromUrl);
      setShown(fromUrl);
    }
  }, [years]);

  useEffect(() => () => clearTimeout(pending.current), []);

  // Only the layout on screen (the other is display: none) is measured or animated.
  const onScreen = () => [...figures].filter(([, { el }]) => el.getClientRects().length > 0);

  const apply = (next: Filters) => {
    const rects = new Map<string, DOMRect>();
    for (const [key, { el }] of onScreen()) {
      // A photo that was fading out but matches again (a quick second click) comes straight back.
      el.getAnimations().forEach(animation => animation.cancel());
      rects.set(key, el.getBoundingClientRect());
    }
    before.current = rects;
    setShown(next);
  };

  const change = (next: Filters) => {
    writeUrl(next);
    setFilters(next);
    clearTimeout(pending.current);
    if (reducedMotion()) {
      setShown(next);
      return;
    }
    const leaving = onScreen().filter(([, { photo }]) => !matches(photo, next));
    if (!leaving.length) {
      apply(next);
      return;
    }
    for (const [, { el }] of leaving) {
      el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.97)' }], { duration: LEAVE_MS, easing: 'ease-in', fill: 'forwards' });
    }
    pending.current = setTimeout(() => apply(next), LEAVE_MS);
  };

  useLayoutEffect(() => {
    const rects = before.current;
    if (!rects) return;
    before.current = null;
    let entering = 0;
    for (const [key, { el }] of onScreen()) {
      const was = rects.get(key);
      if (was) {
        const now = el.getBoundingClientRect();
        const dx = was.left - now.left;
        const dy = was.top - now.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: EASE });
        }
      } else {
        // Newly shown photos rise in one after another (capped, so a long list doesn't trail on).
        el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
          duration: MOVE_MS,
          delay: 90 + Math.min(entering++, 12) * 45,
          easing: EASE,
          fill: 'backwards',
        });
      }
    }
    // onScreen reads the figures map, which is stable; this runs once per applied filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const countMatching = (next: Filters) => photos.filter(photo => matches(photo, next)).length;

  return (
    <>
      <GalleryFilterBar groups={groups} filters={filters} total={photos.length} countMatching={countMatching} onChange={change} />

      {layouts.map(({ columns, className, cols }) => (
        <div key={columns} className={`group/grid ${className} gap-2.5 sm:gap-4 md:gap-5`}>
          {cols.map((indexes, c) => (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-4 md:gap-5">
              {indexes.map(i => {
                const photo = visible[i];
                const key = `${columns}|${photo.src}`;
                return (
                  <figure
                    key={photo.src}
                    ref={el => {
                      if (!el) return;
                      figures.set(key, { el, photo });
                      return () => {
                        figures.delete(key);
                      };
                    }}
                    className="transition-opacity duration-500 group-hover/grid:opacity-60 hover:!opacity-100"
                  >
                    <button
                      type="button"
                      data-cursor="focus"
                      data-ev={photo.ev}
                      onClick={() => setOpenIndex(i)}
                      className="group/photo relative block w-full overflow-hidden rounded-lg sm:rounded-xl bg-pill shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg)]"
                      aria-label={`Open photo: ${photo.alt}`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        sizes={SIZES}
                        quality={QUALITY}
                        placeholder="blur"
                        blurDataURL={photo.blurDataURL}
                        preload={i === 0}
                        className="block w-full h-auto transition-transform duration-700 ease-out group-hover/photo:scale-[1.03]"
                      />
                      <span
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 transition-opacity duration-500 group-hover/photo:opacity-100"
                        aria-hidden="true"
                      />
                    </button>
                    {photo.caption && (
                      <figcaption className="mt-1.5 sm:mt-3 text-center text-xs sm:text-sm text-muted">{photo.caption}</figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          ))}
        </div>
      ))}

      {openIndex !== null && (
        <Lightbox
          photos={visible}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  );
}
