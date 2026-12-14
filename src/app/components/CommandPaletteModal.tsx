'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ENTRY_SKILLS, SKILLS } from '@/content/skills';
import { isLowEndDevice } from './device';
import { triggerThemeToggle } from './ThemeToggle';

type CommandGroup = 'Pages' | 'Experience' | 'Projects' | 'Skills' | 'Recipes' | 'Actions';

type CommandItem = {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle?: string;
  keywords?: string;
  href?: string;
  external?: boolean;
  action?: 'toggle-theme' | 'copy-email';
};

type IndexedItem = CommandItem & {
  titleLower: string;
  subtitleLower: string;
  groupLower: string;
  haystack: string;
};

type GroupSection = {
  label: string;
  entries: { item: IndexedItem; index: number }[];
};

const EMAIL = 'spandankottakota@gmail.com';
const GROUP_ORDER: CommandGroup[] = ['Pages', 'Experience', 'Projects', 'Skills', 'Recipes', 'Actions'];

// Keep recipe entries lightweight here instead of importing the full recipe JSONs into the modal chunk.
const RAW_ITEMS: CommandItem[] = [
  // Pages
  { id: 'page-home', group: 'Pages', title: 'Home', subtitle: 'About, Education & pinned work', keywords: 'start top bio ucsd sjsu', href: '/' },
  { id: 'page-work', group: 'Pages', title: 'Experience & Projects', subtitle: `All ${Object.keys(ENTRY_SKILLS).length} roles and projects with skill filter`, keywords: 'work portfolio all roles filter', href: '/work' },
  { id: 'page-resume-rtl', group: 'Pages', title: 'Resume — Digital Design & RTL', subtitle: 'View & download RTL / ASIC / FPGA PDF', keywords: 'cv pdf verilog systemverilog silicon', href: '/resume?version=rtl' },
  { id: 'page-resume-embedded', group: 'Pages', title: 'Resume — Embedded & Hardware', subtitle: 'View & download Embedded / PCB / Robotics PDF', keywords: 'cv pdf firmware kicad esp32', href: '/resume?version=embedded' },
  { id: 'page-gallery', group: 'Pages', title: 'Gallery', subtitle: 'Photography archive with light meter & film barcode', keywords: 'photos camera canon r6 t3i iphone film', href: '/gallery' },
  { id: 'page-jukebox', group: 'Pages', title: 'Jukebox', subtitle: 'Live Spotify turntable, top tracks & artists', keywords: 'music spotify vinyl now playing songs', href: '/jukebox' },
  { id: 'page-recipes', group: 'Pages', title: 'Recipes', subtitle: 'Interactive recipes with step-by-step cooking mode', keywords: 'cooking food kitchen', href: '/recipes' },
  { id: 'page-contact', group: 'Pages', title: 'Contact', subtitle: 'Email, LinkedIn, GitHub & Instagram', keywords: 'reach out message social', href: '/#contact' },

  // Experience
  {
    id: 'exp-ga',
    group: 'Experience',
    title: 'Autonomous Magnetic Mapping Rover',
    subtitle: 'General Atomics Capstone · Engineering Team Lead',
    keywords: 'magnav ros2 jetson orin lidar opm quantum magnetometer gnss ins python esp32 roboclaw autonomous robotics',
    href: '/experience/general-atomics',
  },
  {
    id: 'exp-ee',
    group: 'Experience',
    title: 'Lorenz Attractor VGA Display',
    subtitle: 'SJSU EE Research · Verilog RTL on Arty-S7 FPGA',
    keywords: 'fpga rtl verilog vga chaos neuron qif vivado hardware',
    href: '/experience/ee-research',
  },
  {
    id: 'exp-tt',
    group: 'Experience',
    title: '4-Bit Stochastic Multiplier ASIC',
    subtitle: 'TinyTapeout 6 (#173) · Sky130 130 nm Tapeout',
    keywords: 'asic tapeout tinytapeout tt06 sky130 wokwi verilog oscilloscope silicon validation',
    href: '/experience/project-engineering-success',
  },
  {
    id: 'exp-spartan',
    group: 'Experience',
    title: 'Spartan Racing Formula SAE',
    subtitle: 'Electrical Team · Dashboard Breakout PCB',
    keywords: 'fsae pcb soldering hardware testing car',
    href: '/experience/spartan-racing',
  },
  {
    id: 'exp-callhealth',
    group: 'Experience',
    title: 'Programming Intern at CallHealth',
    subtitle: 'Medical-Record OCR & API Automation',
    keywords: 'python tesseract google vision ocr rest api software',
    href: '/experience/callhealth',
  },

  // Projects
  {
    id: 'proj-retromp3',
    group: 'Projects',
    title: 'RetroMP3',
    subtitle: 'ESP32 MP3 Player · Custom KiCad PCB & Bluetooth Audio',
    keywords: 'esp32 vs1053b i2s dac oled sd kicad pcb embedded c++',
    href: '/projects/retromp3',
  },
  {
    id: 'proj-riscv',
    group: 'Projects',
    title: 'RISC-V SoC',
    subtitle: '32-bit RV32I Multi-Cycle Core · Wishbone & UVM on FPGA',
    keywords: 'systemverilog rtl uvm sva wishbone vga uart spartan-7 fpga verification',
    href: '/projects/risc-v-soc',
  },
  {
    id: 'proj-music',
    group: 'Projects',
    title: 'Room-Aware Music Controller',
    subtitle: 'Always-Listening TinyML on XIAO ESP32-S3 Sense',
    keywords: 'tinyml edge ai dsp microphone spotify knock voice windows audio python tensorflow',
    href: '/projects/room-aware-music-controller',
  },
  {
    id: 'proj-airamp',
    group: 'Projects',
    title: 'AirAmp',
    subtitle: 'LM386 Bluetooth Speaker · KiCad PCB & 3D-Printed Enclosure',
    keywords: 'analog amplifier audio esp32 kicad pcb fusion 3d printing',
    href: '/projects/airamp',
  },
  {
    id: 'proj-buck',
    group: 'Projects',
    title: 'Multi-Rail Buck Power Supply',
    subtitle: 'Texas Instruments UNVS 190 · 12V to 5V / 3.3V / 1.8V',
    keywords: 'power electronics dc-dc pspice webench ti transient simulation',
    href: '/projects/buck-power-supply',
  },
  {
    id: 'proj-togobot',
    group: 'Projects',
    title: 'To-Go Bot',
    subtitle: 'Autonomous Delivery Robot · Raspberry Pi Navigation',
    keywords: 'robotics gps imu i2c spi python navigation',
    href: '/projects/togobot',
  },
  {
    id: 'proj-news',
    group: 'Projects',
    title: 'News Network',
    subtitle: 'Native Java Android News Reader · Retrofit 2 & NewsAPI',
    keywords: 'android java app mobile rest api gson picasso ui',
    href: '/projects/newsnetwork',
  },

  // Skills
  ...SKILLS.map(skill => ({
    id: `skill-${skill.id}`,
    group: 'Skills' as const,
    title: `Filter by ${skill.label}`,
    subtitle: 'Open /work filtered to this skill',
    keywords: `${skill.label} skill filter work`,
    href: `/work?skill=${skill.id}#skills`,
  })),

  // Recipes
  {
    id: 'recipe-vegetable-lasagna',
    group: 'Recipes',
    title: 'Vegetable Lasagna',
    subtitle: 'Serves 9 · Cooking Mode, Timers & Nutrition Facts',
    keywords: 'recipe cook food pasta spinach zucchini cottage cheese',
    href: '/recipes/vegetable-lasagna',
  },

  // Actions
  {
    id: 'action-theme',
    group: 'Actions',
    title: 'Toggle Light / Dark Theme',
    subtitle: 'Flip the schematic switch with sound & crossfade',
    keywords: 'theme dark mode light mode color switch appearance',
    action: 'toggle-theme',
  },
  {
    id: 'action-email',
    group: 'Actions',
    title: 'Copy Email Address',
    subtitle: EMAIL,
    keywords: 'mail contact clipboard copy address',
    action: 'copy-email',
  },
  {
    id: 'action-github',
    group: 'Actions',
    title: 'Open GitHub',
    subtitle: 'github.com/notmaelstrom',
    keywords: 'code repos source profile',
    href: 'https://github.com/notmaelstrom',
    external: true,
  },
  {
    id: 'action-linkedin',
    group: 'Actions',
    title: 'Open LinkedIn',
    subtitle: 'linkedin.com/in/spandankottakota',
    keywords: 'network profile career connect',
    href: 'https://linkedin.com/in/spandankottakota',
    external: true,
  },
];

// Pre-compute lowercase search strings and default grouped layout once per module load so
// opening the palette and typing allocate minimal work per keystroke.
const INDEXED_ITEMS: IndexedItem[] = RAW_ITEMS.map(item => {
  const titleLower = item.title.toLowerCase();
  const subtitleLower = (item.subtitle ?? '').toLowerCase();
  const groupLower = item.group.toLowerCase();
  const keywordsLower = (item.keywords ?? '').toLowerCase();
  return {
    ...item,
    titleLower,
    subtitleLower,
    groupLower,
    haystack: `${titleLower} ${subtitleLower} ${groupLower} ${keywordsLower}`,
  };
});

const DEFAULT_GROUPS: GroupSection[] = (() => {
  const groups: GroupSection[] = [];
  let cursor = 0;
  for (const group of GROUP_ORDER) {
    const inGroup = INDEXED_ITEMS.filter(item => item.group === group);
    if (inGroup.length) {
      groups.push({
        label: group,
        entries: inGroup.map(item => ({ item, index: cursor++ })),
      });
    }
  }
  return groups;
})();

const DEFAULT_FLAT: IndexedItem[] = DEFAULT_GROUPS.flatMap(g => g.entries.map(e => e.item));

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
const LOW_END = typeof navigator !== 'undefined' && isLowEndDevice();

function scoreItem(item: IndexedItem, terms: string[]): number {
  let score = 0;
  for (const term of terms) {
    if (!item.haystack.includes(term)) return 0;
    if (item.titleLower.startsWith(term)) score += 12;
    else if (item.titleLower.includes(term)) score += 8;
    else if (item.subtitleLower.includes(term)) score += 4;
    else if (item.groupLower.includes(term)) score += 3;
    else score += 2;
  }
  return score;
}

const kbdClass = 'inline-flex items-center justify-center rounded border border-[var(--card-border)] bg-pill px-1.5 py-0.5 font-mono text-[10px] leading-none text-body';

export default function CommandPaletteModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [dark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Autofocus on open, restore focus on close, and block background wheel/touch scrolling without
  // toggling body overflow (hiding the Windows scrollbar widens the page and makes PcbBackground
  // re-route the traces behind the modal).
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());

    const preventBackgroundScroll = (e: Event) => {
      const list = listRef.current;
      if (list && list.contains(e.target as Node) && list.scrollHeight > list.clientHeight) return;
      e.preventDefault();
    };

    window.addEventListener('wheel', preventBackgroundScroll, { passive: false });
    window.addEventListener('touchmove', preventBackgroundScroll, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', preventBackgroundScroll);
      window.removeEventListener('touchmove', preventBackgroundScroll);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        requestAnimationFrame(() => prevFocus.focus({ preventScroll: true }));
      }
    };
  }, []);

  // Auto-close briefly after copying email so the confirmation registers.
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(onClose, 700);
    return () => clearTimeout(id);
  }, [copied, onClose]);

  const { grouped, flatItems } = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return { grouped: DEFAULT_GROUPS, flatItems: DEFAULT_FLAT };

    const terms = trimmed.toLowerCase().split(/\s+/);
    const scored: { item: IndexedItem; score: number }[] = [];
    for (const item of INDEXED_ITEMS) {
      const score = scoreItem(item, terms);
      if (score > 0) scored.push({ item, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const flat = scored.map(s => s.item);
    return {
      grouped: flat.length ? [{ label: 'Matches', entries: flat.map((item, index) => ({ item, index })) }] : [],
      flatItems: flat,
    };
  }, [query]);

  const safeIndex = flatItems.length ? Math.min(activeIndex, flatItems.length - 1) : 0;

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmd-index="${safeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [safeIndex]);

  const execute = useCallback(
    (item: IndexedItem) => {
      if (item.action === 'toggle-theme') {
        onClose();
        triggerThemeToggle();
        return;
      }
      if (item.action === 'copy-email') {
        navigator.clipboard?.writeText(EMAIL).catch(() => {});
        setCopied(true);
        return;
      }
      if (item.href) {
        if (item.external) {
          window.open(item.href, '_blank', 'noopener,noreferrer');
          onClose();
        } else {
          onClose();
          router.push(item.href);
        }
      }
    },
    [onClose, router],
  );

  const onDialogKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (!flatItems.length) return;
    if (e.key === 'ArrowDown' || (e.ctrlKey && e.key.toLowerCase() === 'n')) {
      e.preventDefault();
      setActiveIndex(i => (i + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
      e.preventDefault();
      setActiveIndex(i => (i - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[safeIndex];
      if (target) execute(target);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onKeyDown={onDialogKeyDown}
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh] sm:pt-[15vh] ${
        LOW_END ? 'bg-[rgba(10,9,8,0.78)]' : 'bg-[rgba(10,9,8,0.72)] backdrop-blur-sm'
      }`}
    >
      <div className="w-full max-w-xl rounded-xl border border-[var(--card-border)] bg-[var(--bg)] shadow-[var(--card-shadow)] overflow-hidden">
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--card-border)]">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="text-muted shrink-0"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a page, project, skill, or action..."
            aria-label="Search commands and pages"
            className="w-full bg-transparent text-primary placeholder:text-muted text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className={`${kbdClass} hover:text-primary transition-colors`}
            aria-label="Close command palette"
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          role="listbox"
          aria-label="Results"
          className="max-h-[55vh] overflow-y-auto overscroll-contain p-2"
        >
          {grouped.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted">
              No matches for &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            grouped.map(group => (
              <div key={group.label} className="mb-2 last:mb-0">
                <p className="px-3 pt-2 pb-1 text-[11px] font-mono uppercase tracking-wider text-muted">
                  {group.label}
                </p>
                {group.entries.map(({ item, index }) => {
                  const selected = index === safeIndex;
                  const isCopied = copied && item.action === 'copy-email';
                  const label = isCopied
                    ? 'Copied email to clipboard'
                    : item.id === 'action-theme'
                      ? `Switch to ${dark ? 'Light' : 'Dark'} Theme`
                      : item.title;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      data-cmd-index={index}
                      onPointerEnter={e => {
                        if (e.pointerType === 'mouse' && activeIndex !== index) setActiveIndex(index);
                      }}
                      onClick={() => execute(item)}
                      className={`w-full flex items-center justify-between gap-4 px-3 py-2.5 rounded-lg text-left transition-colors ${
                        selected ? 'bg-pill text-primary' : 'text-body hover:bg-pill'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm sm:text-[15px] text-primary truncate">{label}</p>
                        {item.subtitle && (
                          <p className={`text-xs truncate mt-0.5 ${selected ? 'text-body' : 'text-muted'}`}>
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className={`shrink-0 text-sm transition-colors ${
                          selected ? 'text-accent' : 'text-muted'
                        }`}
                      >
                        {isCopied ? '✓' : item.external ? '↗' : item.action ? '↵' : '→'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer hints (desktop) */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2.5 border-t border-[var(--card-border)] text-[11px] font-mono text-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className={kbdClass}>↑</kbd>
              <kbd className={kbdClass}>↓</kbd>
              <span>navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className={kbdClass}>↵</kbd>
              <span>open</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className={kbdClass}>/</kbd>
              <span>search</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className={kbdClass}>{IS_MAC ? '⌘' : 'Ctrl'}</kbd>
            <kbd className={kbdClass}>K</kbd>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
