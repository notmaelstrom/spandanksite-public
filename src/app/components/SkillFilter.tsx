'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ENTRY_SKILLS, SKILLS, type SkillId } from '@/content/skills';
import { pulseFrom } from './PcbBackground';

// Filters the Experience and Project cards on /work by skill. The provider holds the selected
// skill and keeps it in the URL (?skill=fpga) so a filtered view can be shared; it's read after
// mount, so the page stays statically prerendered and shows every card without JavaScript.
//
// Changing the filter is animated: cards that drop out fade first, then the rest glide from where
// they were to where they land (FLIP, with the Web Animations API) and newly shown cards rise in.

// `skill` is the latest choice, which the pills, the URL and the counts show at once; `shown` is the
// one the cards are filtered by, which catches up after the leaving cards have faded out.
type FilterState = {
  skill: SkillId | null;
  shown: SkillId | null;
  setSkill: (skill: SkillId | null) => void;
  cards: Map<string, HTMLElement>;
};

const FilterContext = createContext<FilterState>({ skill: null, shown: null, setSkill: () => {}, cards: new Map() });

const LEAVE_MS = 160;
const MOVE_MS = 380;
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isSkill = (value: string | null): value is SkillId => SKILLS.some(skill => skill.id === value);
const matches = (path: string, skill: SkillId | null) => !skill || (ENTRY_SKILLS[path] ?? []).includes(skill);
const labelOf = (skill: SkillId) => SKILLS.find(s => s.id === skill)?.label ?? skill;

const entries = Object.keys(ENTRY_SKILLS);
const countFor = (skill: SkillId | null) => entries.filter(path => matches(path, skill)).length;

export function SkillFilterProvider({ children }: { children: React.ReactNode }) {
  const [skill, setSkillState] = useState<SkillId | null>(null);
  const [shown, setShown] = useState<SkillId | null>(null);
  // One map for the provider's lifetime (useState, since a ref can't be read during render).
  const [cards] = useState(() => new Map<string, HTMLElement>());
  // Where each card was before a change, read in the layout effect after it renders.
  const before = useRef<Map<string, DOMRect> | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('skill');
    if (isSkill(fromUrl)) {
      // Read after mount so the prerendered page stays the same for every link.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSkillState(fromUrl);
      setShown(fromUrl);
    }
  }, []);

  const apply = (next: SkillId | null) => {
    const rects = new Map<string, DOMRect>();
    cards.forEach((el, path) => {
      // A card that was fading out but matches again (a quick second click) comes straight back.
      el.getAnimations().forEach(a => a.cancel());
      rects.set(path, el.getBoundingClientRect());
    });
    before.current = rects;
    setShown(next);
  };

  const setSkill = (next: SkillId | null) => {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('skill', next);
    else url.searchParams.delete('skill');
    window.history.replaceState(null, '', url);

    setSkillState(next);
    clearTimeout(pending.current);
    if (reducedMotion()) {
      setShown(next);
      return;
    }
    const leaving = [...cards].filter(([path]) => !matches(path, next));
    if (!leaving.length) {
      apply(next);
      return;
    }
    for (const [, el] of leaving) {
      el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.98)' }], { duration: LEAVE_MS, easing: 'ease-in', fill: 'forwards' });
    }
    pending.current = setTimeout(() => apply(next), LEAVE_MS);
  };

  useEffect(() => () => clearTimeout(pending.current), []);

  useLayoutEffect(() => {
    const rects = before.current;
    if (!rects) return;
    before.current = null;
    let entering = 0;
    cards.forEach((el, path) => {
      const was = rects.get(path);
      if (was) {
        const dy = was.top - el.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) {
          el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: EASE });
        }
      } else {
        // Newly shown cards rise in one after another, once the others have started moving.
        el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
          duration: MOVE_MS,
          delay: 90 + entering++ * 60,
          easing: EASE,
          fill: 'backwards',
        });
      }
    });
  }, [shown, cards]);

  return <FilterContext.Provider value={{ skill, shown, setSkill, cards }}>{children}</FilterContext.Provider>;
}

// Same pill as the detail pages' Technologies Used list, so the Skills section reuses a style the
// site already has; the selected one fills with the accent.
// Smaller on phones so the eight skills fit in three rows instead of five (still a 32px tap target).
const pillClass = 'px-3 py-1.5 text-sm sm:px-4 sm:py-2 sm:text-base rounded-full transition-colors';
const pillIdle = 'bg-pill text-pill-text hover:bg-pill-hover';
const pillActive = 'bg-accent text-[var(--bg)]';

// The Skills section's content.
export function SkillFilterBar() {
  const { skill, setSkill } = useContext(FilterContext);

  return (
    <>
      <p id="skill-filter-label" className="mb-3 sm:mb-4 text-body hover:text-body-hover transition-colors">
        Select a skill to filter my experience and projects.
      </p>
      <div role="group" aria-labelledby="skill-filter-label" className="flex flex-wrap gap-2 sm:gap-3">
        {SKILLS.map(({ id, label }) => {
          const active = skill === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              // Clicking the selected skill again clears the filter. Choosing one sends pulses
              // down the PCB background toward the cards; hovering or tabbing to a pill lights the
              // traces nearest it.
              onClick={e => {
                setSkill(active ? null : id);
                if (!active) pulseFrom(e.currentTarget, 'burst');
              }}
              onPointerEnter={e => e.pointerType === 'mouse' && pulseFrom(e.currentTarget, 'hover')}
              onFocus={e => e.currentTarget.matches(':focus-visible') && pulseFrom(e.currentTarget, 'hover')}
              className={`${pillClass} ${active ? pillActive : pillIdle}`}
            >
              {label} <span className={active ? '' : 'text-muted'} aria-label={`, ${countFor(id)} entries`}>{countFor(id)}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// Wraps one card; `path` is its detail page path, the key in ENTRY_SKILLS. It registers its element
// with the provider, which animates it when the filter changes.
export function FilterItem({ path, children }: { path: string; children: React.ReactNode }) {
  const { shown, cards } = useContext(FilterContext);
  if (!matches(path, shown)) return null;
  return (
    <div
      ref={el => {
        if (!el) return;
        cards.set(path, el);
        return () => {
          cards.delete(path);
        };
      }}
    >
      {children}
    </div>
  );
}

// Counts from the number it showed last to the new one, so a change in the filter reads at a glance.
function TickingNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || reducedMotion()) {
      setShown(value);
      return;
    }
    const steps = Math.abs(value - start);
    const stepMs = Math.min(90, 360 / steps);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setShown(start + Math.sign(value - start) * i);
      if (i >= steps) clearInterval(id);
    }, stepMs);
    return () => clearInterval(id);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
}

// Under each section's heading while a filter is on, so either section shows it's filtered (and
// says so when nothing matches, so the nav anchor still lands on something).
export function FilterStatus({ section, noun }: { section: 'experience' | 'projects'; noun: string }) {
  const { skill, setSkill } = useContext(FilterContext);
  const inSection = entries.filter(path => path.startsWith(`/${section}/`));
  const shown = inSection.filter(path => matches(path, skill)).length;

  return (
    <p className={`text-sm text-muted ${skill ? '-mt-3 mb-6' : ''}`} aria-live="polite">
      {skill && (
        <>
          {shown ? (
            <>
              <TickingNumber value={shown} /> of {inSection.length} {noun}
            </>
          ) : (
            `No ${noun}`
          )}{' '}
          with {labelOf(skill)}
          {shown ? '' : ' yet'} ·{' '}
          <button type="button" onClick={() => setSkill(null)} className="hover:text-accent transition-colors hover-underline">
            Clear filter
          </button>
        </>
      )}
    </p>
  );
}
