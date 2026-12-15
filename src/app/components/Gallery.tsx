'use client';

import Image from './SizedImage';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CAMERAS, SUBJECTS, isCamera, isSubject } from '@/content/gallery-filters';
import type { Photo } from '../gallery/photos';
import { GalleryFilterBar, KEYS, NONE, isActive, type Filters, type Group } from './GalleryFilters';
import ColorBarcode from './ColorBarcode';
import { THUMB_SIZES, setPhotoMorphing } from './galleryImage';
import { isIOS, isLowEndDevice, reducedMotion } from './device';
import Lightbox from './Lightbox';
import { setMeterRest } from './LightMeter';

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

// THUMB_SIZES (galleryImage.ts) is the same in every layout, so the first
// photo's preload is shared rather than fetched per layout, and the lightbox can reuse the copy.

// The View Transition name the opened photo morphs under: the tile (or barcode bar) carries it in
// the old state and the lightbox's photo frame in the new one, and the reverse on close.
const MORPH = 'gallery-photo';
const MORPH_WAIT_MS = 120; // cap on waiting for the lightbox's cached tile copy to decode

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
const REVEAL_AT = 0.7; // share of a closing flight after which the tile reappears under its copy
const ROW_WAVE = 0.35; // ms of rise-in delay per px a new photo sits below the first one
const MAX_WAVE_MS = 360;
const DECODE_WAIT_MS = 100; // cap on holding the filter animation for on-screen photos to decode

// How much of a tile's top sits under the fixed header, in px.
function underHeader(tile: DOMRect) {
  const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  return Math.max(0, Math.min(tile.height, headerBottom - tile.top));
}

// The grow-out without View Transitions, for iOS (see isIOS in device.ts): the lightbox's photo
// frame flies between the tile's box and its own with a transform (FLIP), while the backdrop and
// controls fade. Tiles keep their photo's shape, so a uniform scale lines them up. Returns the
// animations paused on their first frame; the caller plays them.
function flight(tile: HTMLElement, opening: boolean) {
  const frame = document.querySelector<HTMLElement>('[data-lightbox-frame]');
  if (!frame) return [];
  const from = tile.getBoundingClientRect();
  const to = frame.getBoundingClientRect();
  const scale = from.width / to.width;
  const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
  // A tile partly under the fixed header is only seen below it, so at the tile's end of the
  // flight the copy is clipped at the header's bottom edge too. Unclipped, a photo closing onto a
  // tile scrolled under the header landed on top of the header (and opened from on top of it).
  // The clip is in the frame's own, unscaled pixels.
  const atTile = {
    transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})`,
    clipPath: `inset(${underHeader(from) / scale}px 0px 0px 0px round ${radius / scale}px)`,
  };
  const atFrame = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' };
  const options: KeyframeAnimationOptions = { duration: MOVE_MS, easing: EASE, fill: 'both' };
  frame.style.transformOrigin = '0 0';
  frame.style.overflow = 'hidden';
  const animations = [
    frame.animate(opening ? [atTile, atFrame] : [atFrame, atTile], options),
    ...Array.from(document.querySelectorAll<HTMLElement>('[data-lightbox-fade]'), el =>
      el.animate(opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], options),
    ),
  ];
  animations.forEach(animation => animation.pause());
  return animations;
}

// iOS 26 Safari paints its toolbars in the color of the opaque fixed backdrop and ignores its
// opacity, so while the backdrop faded out on close the bars stayed dark, then snapped back to
// see-through when the viewer unmounted: a flicker at the end of every close. Taking the backdrop
// out of fixed positioning as the close starts (absolute, pinned where the viewport is, tall
// enough to run under both bars) hands the bars back right away, and the fade then shows through
// them like the rest of the page. Page scroll is locked while the viewer is open, so it stays put.
function releaseToolbars() {
  const backdrop = document.querySelector<HTMLElement>('[data-lightbox-backdrop]');
  if (!backdrop) return;
  Object.assign(backdrop.style, {
    position: 'absolute',
    top: `${window.scrollY - 160}px`,
    bottom: 'auto',
    height: 'calc(100lvh + 320px)',
  });
}

// The View Transitions version of the header clip in `flight`: the morphing photo is drawn above
// the whole page, header included, so opening from or closing onto a tile scrolled partly under
// the fixed header drew the photo over the header. The morph's group is clipped at the header's
// bottom edge at the tile's end. The group animates its width and height (not a scale), so the
// clip is in plain pixels.
function clipMorphUnderHeader(transition: ViewTransition, tile: DOMRect, opening: boolean) {
  const covered = underHeader(tile);
  if (!covered) return;
  const atTile = `inset(${covered}px 0px 0px 0px)`;
  const atFrame = 'inset(0px 0px 0px 0px)';
  transition.ready
    .then(() => {
      const clip = document.documentElement.animate(
        { clipPath: opening ? [atTile, atFrame] : [atFrame, atTile] },
        { duration: MOVE_MS, easing: EASE, fill: 'both', pseudoElement: `::view-transition-group(${MORPH})` },
      );
      // A filled animation on <html> outlives the transition and would apply again to the next
      // morph's group (and pile up, one per open), so it goes when the transition does.
      transition.finished.finally(() => clip.cancel());
    })
    .catch(() => {});
}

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

/*
  Photo links: the open photo is kept in the URL (/gallery?photo=full-moon, beside any filters), so a
  single photo can be shared. Opening one adds a history entry, so the back button (Android's
  included) closes the viewer instead of leaving the gallery; stepping through photos updates that
  entry in place. A link with ?photo= opens the photo after mount, without the grow-out morph.
*/
const PHOTO_KEY = 'photo';
// "/gallery/full-moon.jpg" -> "full-moon".
const photoId = (photo: Photo) => photo.src.replace(/^.*\//, '').replace(/\.[^.]+$/, '');

function photoUrl(photo: Photo | null) {
  const url = new URL(window.location.href);
  if (photo) url.searchParams.set(PHOTO_KEY, photoId(photo));
  else url.searchParams.delete(PHOTO_KEY);
  return url;
}

// The link the viewer's share button hands out: just the photo, without the visitor's filters.
const shareUrl = (photo: Photo) => `${window.location.origin}/gallery?${PHOTO_KEY}=${encodeURIComponent(photoId(photo))}`;

// The grid's copies carry no signature, so its tiles don't offer the browser's save menu (long
// press, right click) or drag-to-desktop. The viewer's signed copies still do. iPhones don't send
// `contextmenu`; `.gallery-grid` in globals.css turns their menu off.
const blockSave = (e: React.SyntheticEvent) => e.preventDefault();

// Each rendered photo's <figure>, keyed by layout and src (both layouts are in the page).
type Figures = Map<string, { el: HTMLElement; photo: Photo }>;

// The tiles. Memoized: they only change with the filters, but the gallery re-renders on every arrow
// press in the lightbox. Named Tailwind group (group/photo) because a bare `group` class picks up
// the frosted-card styles in globals.css.
const PhotoGrid = memo(function PhotoGrid({ photos, figures, onOpen }: {
  photos: Photo[];
  figures: Figures;
  onOpen: (index: number, tile: HTMLElement) => void;
}) {
  return LAYOUTS.map(({ columns, className }) => (
    <div key={columns} className={`gallery-grid ${className} gap-2.5 sm:gap-4 md:gap-5`}>
      {distribute(photos, columns).map((indexes, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-4 md:gap-5">
          {indexes.map(i => {
            const photo = photos[i];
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
                // Contact-sheet hover: the photo under the mouse stays as it is while the rest
                // soften (dimmer and less saturated), like frames on a sheet around the one
                // you're looking at. The rule is `.gallery-grid` in globals.css.
                className="transition-[opacity,filter] duration-500"
              >
                <button
                  type="button"
                  data-cursor="focus"
                  data-ev={photo.ev}
                  onClick={e => onOpen(i, e.currentTarget)}
                  onContextMenu={blockSave}
                  onDragStart={blockSave}
                  className="group/photo relative block w-full overflow-hidden rounded-lg sm:rounded-xl bg-pill shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg)]"
                  aria-label={`Open photo: ${photo.alt}`}
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes={THUMB_SIZES}
                    variant="thumb"
                    // The 16px copy itself, which stretching already blurs. placeholder="blur" wraps it
                    // in an SVG with blur filters; a page of those held up the first paint by a second
                    // on a slow phone, for a softening of a pixel or two.
                    placeholder={photo.blurDataURL}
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
  ));
});

export default function Gallery({ photos }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // `filters` drives the pills and URL at once; `shown` filters the grid, after leaving photos fade.
  const [filters, setFilters] = useState<Filters>(NONE);
  const [shown, setShown] = useState<Filters>(NONE);
  const [figures] = useState((): Figures => new Map());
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

  useEffect(() => {
    const fromUrl = readUrl(years);
    if (isActive(fromUrl)) {
      // Read after mount so the prerendered page stays the same for every link.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFilters(fromUrl);
      setShown(fromUrl);
    }
    const id = new URLSearchParams(window.location.search).get(PHOTO_KEY);
    if (id) {
      const index = photos.filter(photo => matches(photo, fromUrl)).findIndex(photo => photoId(photo) === id);
      // An unknown photo (renamed, or outside the linked filters) is dropped from the URL.
      if (index >= 0) setOpenIndex(index);
      else window.history.replaceState(window.history.state, '', photoUrl(null));
    }
  }, [years, photos]);

  useEffect(() => () => clearTimeout(pending.current), []);

  // Low-end devices get the contact-sheet hover without the desaturation (globals.css): a filter on
  // every photo is the heaviest effect on the page, while the dimming alone is nearly free.
  useEffect(() => {
    if (!isLowEndDevice()) return;
    document.documentElement.classList.add('low-end-device');
    return () => document.documentElement.classList.remove('low-end-device');
  }, []);

  // The light meter reads the filtered set: it rests on the average reading of the photos shown
  // (in stops, rounded to thirds like the scale), or 0 with no filter.
  useEffect(() => {
    const evs = visible.flatMap(photo => (photo.ev === undefined ? [] : [photo.ev]));
    const average = isActive(shown) && evs.length ? evs.reduce((a, b) => a + b, 0) / evs.length : 0;
    setMeterRest(Math.max(-2, Math.min(2, Math.round(average * 3) / 3)));
  }, [visible, shown]);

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

  // Runs once per applied filter. All reads come first (one layout), then all the animations.
  // Two things keep a row from arriving in pieces:
  // - New photos rise in by height on screen (ROW_WAVE ms per px below the first), a top-to-bottom
  //   wave in which photos at the same height start together. They used to stagger by list order,
  //   45ms apart, so a row of three came in one at a time.
  // - Changing the filter remounts most tiles (photos change columns), and a remounted <img> can
  //   paint a frame or two after the rest even from cache. So every animation is held on its first
  //   frame (paused) until the on-screen photos have decoded, at most DECODE_WAIT_MS, and then they
  //   all start together.
  useLayoutEffect(() => {
    const rects = before.current;
    if (!rects) return;
    before.current = null;
    const vh = window.innerHeight;
    const items = onScreen().map(([key, { el }]) => ({ el, now: el.getBoundingClientRect(), was: rects.get(key) }));
    const enteringTops = items.filter(i => !i.was && i.now.top < vh).map(i => i.now.top);
    const firstTop = enteringTops.length ? Math.min(...enteringTops) : 0;

    const animations: Animation[] = [];
    for (const { el, now, was } of items) {
      if (was) {
        const dx = was.left - now.left;
        const dy = was.top - now.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          animations.push(el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: EASE }));
        }
      } else {
        const below = Math.max(0, Math.min(now.top, vh) - firstTop);
        animations.push(
          el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
            duration: MOVE_MS,
            delay: 90 + Math.min(below * ROW_WAVE, MAX_WAVE_MS),
            easing: EASE,
            fill: 'backwards',
          }),
        );
      }
    }

    const images = items
      .filter(({ now }) => now.bottom > 0 && now.top < vh)
      .flatMap(({ el }) => el.querySelector('img') ?? []);
    if (!animations.length || !images.length) return;
    animations.forEach(animation => animation.pause());
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      animations.forEach(animation => animation.play());
    };
    Promise.all(images.map(image => image.decode().catch(() => {}))).then(start);
    setTimeout(start, DECODE_WAIT_MS);
    // onScreen reads the figures map, which is stable; this runs once per applied filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const countMatching = useCallback((next: Filters) => photos.filter(photo => matches(photo, next)).length, [photos]);

  // The on-screen tile for a photo, if it's in view (tiles scrolled off can't be morphed to).
  const tileFor = (photo: Photo) => {
    for (const [, entry] of onScreen()) {
      if (entry.photo !== photo) continue;
      const button = entry.el.querySelector('button');
      const r = button?.getBoundingClientRect();
      if (button && r && r.bottom > 0 && r.top < window.innerHeight) return button;
    }
    return null;
  };

  const canMorph = () => typeof document.startViewTransition === 'function' && !reducedMotion();
  const canFly = () => isIOS() && !reducedMotion();

  // Opening grows the photo out of what was clicked (a tile or a barcode bar) into the lightbox.
  // The new state is captured as soon as the lightbox's copy of the tile (already in the browser's
  // cache) has decoded, capped at MORPH_WAIT_MS, so it never morphs from a blur. Waiting for the
  // full-size photo instead (tried first, 250ms) left a visible pause between click and motion;
  // it fills in over the tile copy when it arrives.
  // The iOS flight's animations, so closing mid-flight can stop the opening one first.
  const flying = useRef<Animation[]>([]);
  const land = () => {
    flying.current.forEach(animation => animation.cancel());
    flying.current = [];
  };

  // Whether the open photo's history entry was added here (so closing can go back over it) rather
  // than loaded from a link (closing then just drops ?photo= from the URL).
  const pushed = useRef(false);
  // Set while closing goes back over that entry, so its popstate isn't taken for the back button.
  const goingBack = useRef(false);

  const open = (index: number, from: HTMLElement | null) => {
    window.history.pushState(window.history.state, '', photoUrl(visible[index]));
    pushed.current = true;
    if (from && canFly()) {
      // The tile stays hidden while its copy is out, so the photo isn't seen twice. With
      // visibility, not opacity: every element has a 300ms opacity transition (the `*` rule in
      // globals.css), so the tile used to fade out under the opening photo and fade back in after
      // closing, a dim flicker on the tile once the viewer had gone.
      from.style.visibility = 'hidden';
      flushSync(() => setOpenIndex(index));
      const animations = (flying.current = flight(from, true));
      const done = () => {
        from.style.visibility = '';
        if (flying.current === animations) land();
      };
      const thumb = document.querySelector<HTMLImageElement>('[data-lightbox-thumb]');
      const ready = thumb && !thumb.complete ? thumb.decode().catch(() => {}) : Promise.resolve();
      Promise.race([ready, new Promise(r => setTimeout(r, MORPH_WAIT_MS))]).then(() => {
        animations.forEach(animation => animation.play());
        Promise.all(animations.map(animation => animation.finished)).then(done, done);
      });
      return;
    }
    if (!from || !canMorph()) {
      setOpenIndex(index);
      return;
    }
    from.style.viewTransitionName = MORPH;
    const fromRect = from.getBoundingClientRect();
    setPhotoMorphing(true);
    const transition = document.startViewTransition(async () => {
      from.style.viewTransitionName = '';
      flushSync(() => setOpenIndex(index));
      const thumb = document.querySelector<HTMLImageElement>('[data-lightbox-thumb]');
      if (thumb && !thumb.complete) {
        await Promise.race([thumb.decode().catch(() => {}), new Promise(r => setTimeout(r, MORPH_WAIT_MS))]);
      }
    });
    clipMorphUnderHeader(transition, fromRect, true);
    transition.finished.finally(() => setPhotoMorphing(false));
  };

  // Closing shrinks it back into its tile when that tile is on screen (after stepping through
  // photos it may not be), else the lightbox just fades.
  const close = () => {
    const photo = openIndex === null ? null : visible[openIndex];
    if (photo && canFly()) {
      land();
      const tile = tileFor(photo);
      if (!tile) {
        setOpenIndex(null);
        return;
      }
      // The tile hides while its copy flies back (visibility, as in open), reappears under the copy
      // shortly before it lands (the ease-out has it almost there by then), and the viewer goes
      // only once the tile is decoded and painted, so nothing shows through for a frame.
      tile.style.visibility = 'hidden';
      releaseToolbars();
      const image = tile.querySelector('img');
      const decoded = image ? image.decode().catch(() => {}) : Promise.resolve();
      const animations = (flying.current = flight(tile, false));
      animations.forEach(animation => animation.play());
      const reveal = setTimeout(() => {
        tile.style.visibility = '';
      }, MOVE_MS * REVEAL_AT);
      const done = () => {
        tile.style.visibility = '';
        flying.current = [];
        // Two frames: one to paint the revealed tile, one to be sure it's on screen.
        requestAnimationFrame(() => requestAnimationFrame(() => setOpenIndex(null)));
      };
      Promise.all([...animations.map(animation => animation.finished), decoded]).then(done, () => {
        // Cancelled (opened again mid-flight): the tile still comes back.
        clearTimeout(reveal);
        tile.style.visibility = '';
      });
      return;
    }
    if (!photo || !canMorph()) {
      setOpenIndex(null);
      return;
    }
    let target: HTMLElement | null = null;
    setPhotoMorphing(true);
    const transition = document.startViewTransition(() => {
      flushSync(() => setOpenIndex(null));
      target = tileFor(photo);
      if (target) {
        target.style.viewTransitionName = MORPH;
        clipMorphUnderHeader(transition, target.getBoundingClientRect(), false);
      }
    });
    transition.finished.finally(() => {
      if (target) target.style.viewTransitionName = '';
      setPhotoMorphing(false);
    });
  };

  // Closing from the viewer (its button, Escape, a click off the photo) also leaves its URL.
  const closeFromViewer = () => {
    close();
    if (pushed.current) {
      pushed.current = false;
      goingBack.current = true;
      window.history.back();
    } else {
      window.history.replaceState(window.history.state, '', photoUrl(null));
    }
  };

  const step = useCallback(
    (index: number) => {
      setOpenIndex(index);
      window.history.replaceState(window.history.state, '', photoUrl(visible[index]));
    },
    [visible],
  );

  // Back and forward: leaving a photo's entry closes the viewer; returning to one reopens it.
  const latest = useRef({ openIndex, visible, open, close, change });
  useEffect(() => {
    latest.current = { openIndex, visible, open, close, change };
  });
  // Stable versions for the memoized grid and filter bar, so they skip the lightbox's re-renders.
  const openTile = useCallback((index: number, from: HTMLElement) => latest.current.open(index, from), []);
  const changeFilters = useCallback((next: Filters) => latest.current.change(next), []);
  useEffect(() => {
    const onPop = () => {
      if (goingBack.current) {
        goingBack.current = false;
        return;
      }
      const { openIndex, visible, close } = latest.current;
      const id = new URLSearchParams(window.location.search).get(PHOTO_KEY);
      if (!id && openIndex !== null) {
        pushed.current = false;
        close();
      } else if (id && openIndex === null) {
        const index = visible.findIndex(photo => photoId(photo) === id);
        if (index >= 0) {
          pushed.current = true;
          setOpenIndex(index);
        }
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <>
      <ColorBarcode
        photos={photos}
        isShown={photo => matches(photo, shown)}
        onOpen={(photo, bar) => {
          const index = visible.indexOf(photo);
          if (index >= 0) open(index, tileFor(photo) ?? bar);
        }}
      />

      <GalleryFilterBar groups={groups} filters={filters} total={photos.length} countMatching={countMatching} onChange={changeFilters} />

      <PhotoGrid photos={visible} figures={figures} onOpen={openTile} />

      {openIndex !== null && (
        <Lightbox
          photos={visible}
          index={openIndex}
          onIndexChange={step}
          onClose={closeFromViewer}
          morphName={MORPH}
          shareUrl={shareUrl}
        />
      )}
    </>
  );
}
