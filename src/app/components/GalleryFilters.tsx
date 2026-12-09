'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CameraId, SubjectId } from '@/content/gallery-filters';

/*
  The gallery's filter controls (state and filtering live in Gallery.tsx). Two layouts:
  - md and up (tablets, laptops): one line per group, label then pills. A line never wraps; if a
    narrow window can't fit it, it scrolls sideways instead.
  - Phones: a single row with a Filters button and a removable chip for each choice. The button
    opens a bottom sheet with the full pill groups; choices there apply when it closes, so the grid
    animates into place as the sheet slides away rather than behind it.
*/

export type Filters = { subject: SubjectId | null; camera: CameraId | null; year: string | null };
export type FilterKey = keyof Filters;
export type Group = { key: FilterKey; label: string; options: readonly { id: string; label: string }[] };

export const NONE: Filters = { subject: null, camera: null, year: null };
export const KEYS: FilterKey[] = ['subject', 'camera', 'year'];
export const isActive = (filters: Filters) => KEYS.some(key => filters[key]);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Same pills as the /work Skills filter (and the detail pages' Technologies Used); the selected one
// fills with the accent. Options that would leave no photos are dimmed and disabled. Smaller on
// tablets (13px text, tighter padding and gaps) so Subject, the longest group, fits on one line at
// 768px; full size from xl.
//
// Camera touches on top of that (globals.css, `.filter-pill`): the selected pill gets the autofocus
// brackets the cursor shows over photos, snapping in when chosen ("focus locked" on that choice);
// counts read like a camera's frame counter, `[32]`; group labels use the film caption's copper
// monospace capitals; and years are printed like the date stamp old film cameras burned into the
// corner of a photo, `'24`.
const pillBase = 'filter-pill relative shrink-0 rounded-full transition-colors whitespace-nowrap';
const pillSize = 'px-2.5 py-1.5 text-[13px] lg:px-3 lg:text-sm xl:px-4 xl:py-2 xl:text-base';
const pillIdle = 'bg-pill text-pill-text hover:bg-pill-hover';
const pillActive = 'bg-accent text-[var(--bg)]';
const pillEmpty = 'bg-pill text-pill-text opacity-40';
const groupLabel = 'filter-label shrink-0';

// Years as a film camera's date stamp ('24); everything else as written.
const shortLabel = (key: FilterKey, label: string) => (key === 'year' ? `'${label.slice(-2)}` : label);

type BarProps = {
  groups: Group[];
  filters: Filters;
  total: number;
  // How many photos a set of filters would show.
  countMatching: (filters: Filters) => number;
  onChange: (next: Filters) => void;
};

function Pills({
  group: { key, options },
  filters,
  countMatching,
  onChange,
}: {
  group: Group;
  filters: Filters;
  countMatching: (filters: Filters) => number;
  onChange: (next: Filters) => void;
}) {
  return options.map(({ id, label }) => {
    const active = filters[key] === id;
    const count = countMatching({ ...filters, [key]: id });
    const empty = !active && count === 0;
    return (
      <button
        key={id}
        type="button"
        aria-pressed={active}
        disabled={empty}
        // Choosing the selected option again clears that filter.
        onClick={() => onChange({ ...filters, [key]: active ? null : id })}
        aria-label={`${label}, ${count} photos`}
        className={`${pillBase} ${pillSize} ${active ? `${pillActive} is-locked` : empty ? pillEmpty : pillIdle}`}
      >
        <span className={key === 'year' ? 'filter-pill__stamp' : undefined}>{shortLabel(key, label)}</span>{' '}
        <span className={`filter-pill__count${active ? '' : ' text-muted'}`}>[{count}]</span>
      </button>
    );
  });
}

function Status({ filters, total, countMatching, onChange }: Omit<BarProps, 'groups'>) {
  const shown = countMatching(filters);
  return (
    <p className="min-h-5 text-center text-sm text-muted" aria-live="polite">
      {isActive(filters) && (
        <>
          {shown ? `${shown} of ${total} photos` : 'No photos match'} ·{' '}
          <button type="button" onClick={() => onChange(NONE)} className="hover:text-accent transition-colors hover-underline">
            Clear filters
          </button>
        </>
      )}
    </p>
  );
}

// Tablets and up: a line per group. `safe center` centers a line that fits and starts one that
// doesn't at the left edge, so its overflow scrolls instead of being cut off on both sides.
function Rows(props: BarProps) {
  const { groups, filters, countMatching, onChange } = props;
  // The rows' own py-1.5 (room for the brackets) adds 12px between them, so with no space-y the
  // gap is the original 12px, and with xl:space-y-1 the original 16px.
  return (
    <div className="hidden md:block xl:space-y-1">
      {groups.map(group => (
        <div
          key={group.key}
          role="group"
          aria-label={group.label}
          // py-1.5 px-1.5: room for the selected pill's brackets, which sit outside it and would
          // otherwise be clipped by the scroll box.
          className="flex flex-nowrap items-center justify-[safe_center] gap-1.5 overflow-x-auto px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:gap-2 xl:gap-3"
        >
          <span className={`${groupLabel} mr-1`}>{group.label}</span>
          <Pills group={group} filters={filters} countMatching={countMatching} onChange={onChange} />
        </div>
      ))}
      {/* pt-1.5: with the last row's bottom padding (and xl's space-y-1), the original 12px
          (16px at xl) above it. Padding, not margin: space-y's own margin would override mt-*. */}
      <div className="pt-1.5">
        <Status {...props} />
      </div>
    </div>
  );
}

const chipClass = 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent py-1.5 pl-3 pr-2.5 text-sm text-[var(--bg)]';

// Phones: a Filters button and chips for what's chosen; the groups live in a bottom sheet.
function PhoneBar(props: BarProps) {
  const { groups, filters, total, countMatching, onChange } = props;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const chosen = groups.flatMap(group => {
    const option = group.options.find(o => o.id === filters[group.key]);
    return option ? [{ key: group.key, label: shortLabel(group.key, option.label), full: option.label }] : [];
  });

  const openSheet = () => {
    setDraft(filters);
    setOpen(true);
  };
  const closeSheet = (apply: boolean) => {
    setOpen(false);
    if (apply) onChange(draft);
  };

  return (
    <div className="md:hidden">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={openSheet}
          aria-haspopup="dialog"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-pill px-4 py-1.5 text-sm text-pill-text hover:bg-pill-hover transition-colors"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
            <path d="M3 5h14M5.5 10h9M8 15h4" />
          </svg>
          Filters
          {chosen.length > 0 && <span className="text-muted">{chosen.length}</span>}
        </button>
        {chosen.map(({ key, label, full }) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...filters, [key]: null })}
            aria-label={`Remove filter ${full}`}
            className={chipClass}
          >
            {label}
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="h-3 w-3" aria-hidden="true">
              <path d="M3 3l6 6M9 3l-6 6" />
            </svg>
          </button>
        ))}
      </div>
      {isActive(filters) && (
        <div className="mt-2.5">
          <Status filters={filters} total={total} countMatching={countMatching} onChange={onChange} />
        </div>
      )}
      {open && (
        <FilterSheet
          groups={groups}
          draft={draft}
          countMatching={countMatching}
          onDraft={setDraft}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}

// A fixed overlay portaled to <body> (like the lightbox and cooking mode), below the custom
// cursor's z-index. Escape or a tap on the backdrop closes it and applies the choices too.
function FilterSheet({
  groups,
  draft,
  countMatching,
  onDraft,
  onClose,
}: {
  groups: Group[];
  draft: Filters;
  countMatching: (filters: Filters) => number;
  onDraft: (next: Filters) => void;
  onClose: (apply: boolean) => void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const shown = countMatching(draft);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    if (!reducedMotion()) {
      panel.current?.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      backdrop.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    }
    return () => {
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end">
      <div ref={backdrop} className="absolute inset-0 bg-black/50" onClick={() => onClose(true)} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[85vh] w-full flex-col rounded-t-2xl border-t border-[var(--card-border)] bg-[var(--bg)] shadow-[var(--card-shadow)] focus:outline-none"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-pill-hover" aria-hidden="true" />
        <div className="flex items-center justify-between px-6 pb-2 pt-3">
          <h2 id={titleId} className="text-xl font-serif font-normal text-primary">
            Filters
          </h2>
          {isActive(draft) && (
            <button type="button" onClick={() => onDraft(NONE)} className="text-sm text-muted hover:text-accent transition-colors">
              Clear all
            </button>
          )}
        </div>
        <div className="space-y-5 overflow-y-auto px-6 pb-4 pt-2">
          {groups.map(group => (
            <div key={group.key} role="group" aria-label={group.label}>
              <p className={`${groupLabel} mb-2.5`}>{group.label}</p>
              <div className="flex flex-wrap gap-2.5 p-1">
                <Pills group={group} filters={draft} countMatching={countMatching} onChange={onDraft} />
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-[var(--card-border)] px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            onClick={() => onClose(true)}
            className="w-full rounded-full bg-accent py-3 text-base text-[var(--bg)] transition-opacity hover:opacity-90"
          >
            {shown ? `Show ${shown} photo${shown === 1 ? '' : 's'}` : 'No photos match'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function GalleryFilterBar(props: BarProps) {
  return (
    <div className="mb-8 md:mb-14">
      <PhoneBar {...props} />
      <Rows {...props} />
    </div>
  );
}
