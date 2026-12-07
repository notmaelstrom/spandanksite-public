'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { ENTRY_SKILLS, SKILLS, type SkillId } from '@/content/skills';
import { pulseFrom } from './PcbBackground';

// Filters the home page's Experience and Project cards by skill. The provider holds the selected
// skill and keeps it in the URL (?skill=fpga) so a filtered view can be shared; it's read after
// mount, so the page stays statically prerendered and shows every card without JavaScript.

type FilterState = { skill: SkillId | null; setSkill: (skill: SkillId | null) => void };

const FilterContext = createContext<FilterState>({ skill: null, setSkill: () => {} });

const isSkill = (value: string | null): value is SkillId => SKILLS.some(skill => skill.id === value);
const matches = (path: string, skill: SkillId | null) => !skill || (ENTRY_SKILLS[path] ?? []).includes(skill);
const labelOf = (skill: SkillId) => SKILLS.find(s => s.id === skill)?.label ?? skill;

const entries = Object.keys(ENTRY_SKILLS);
const countFor = (skill: SkillId | null) => entries.filter(path => matches(path, skill)).length;

export function SkillFilterProvider({ children }: { children: React.ReactNode }) {
  const [skill, setSkillState] = useState<SkillId | null>(null);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('skill');
    if (isSkill(fromUrl)) setSkillState(fromUrl);
  }, []);

  const setSkill = (next: SkillId | null) => {
    setSkillState(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('skill', next);
    else url.searchParams.delete('skill');
    window.history.replaceState(null, '', url);
  };

  return <FilterContext.Provider value={{ skill, setSkill }}>{children}</FilterContext.Provider>;
}

// Same pill as the detail pages' Technologies Used list, so the Skills section reuses a style the
// site already has; the selected one fills with the accent.
const pillClass = 'px-4 py-2 rounded-full transition-colors';
const pillIdle = 'bg-pill text-pill-text hover:bg-pill-hover';
const pillActive = 'bg-accent text-[var(--bg)]';

// The Skills section's content.
export function SkillFilterBar() {
  const { skill, setSkill } = useContext(FilterContext);

  return (
    <>
      <p id="skill-filter-label" className="mb-4 text-body hover:text-body-hover transition-colors">
        Select a skill to filter my experience and projects.
      </p>
      <div role="group" aria-labelledby="skill-filter-label" className="flex flex-wrap gap-3">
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

// Wraps one card; `path` is its detail page path, the key in ENTRY_SKILLS.
export function FilterItem({ path, children }: { path: string; children: React.ReactNode }) {
  const { skill } = useContext(FilterContext);
  if (!matches(path, skill)) return null;
  // Keyed on the skill so cards fade in again each time the filter changes.
  return <div key={skill ?? 'all'} className="skill-filter-fade">{children}</div>;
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
          {shown ? `${shown} of ${inSection.length} ${noun}` : `No ${noun}`} with {labelOf(skill)}
          {shown ? '' : ' yet'} ·{' '}
          <button type="button" onClick={() => setSkill(null)} className="hover:text-accent transition-colors hover-underline">
            Clear filter
          </button>
        </>
      )}
    </p>
  );
}
