'use client';

import { useEffect, useRef } from 'react';

/*
  The gallery's answer to the home page's PCB board: its title sits inside a camera viewfinder.
  Corner frame marks, rule-of-thirds lines, a grid of autofocus points and a shot counter (the
  number of photos, where a camera shows shots remaining).

  The AF point nearest the mouse lights up and its neighbours glow, like zone AF tracking; a click
  or tap locks focus there (a cluster snaps on and blinks); every so often a cluster locks on by
  itself, as if the camera found a subject. Points are kept clear of the text (elements marked
  data-viewfinder-keepout: the title, the accent rule and the counter), like the PCB's keepouts.

  Kept cheap in the same way as PcbBackground: the grid is built once (and again on resize), the
  mouse handler does grid math on a cached rect and only flips classes that change, and ambient
  locks wake from a timer, only while the viewfinder is on screen and the tab is visible. No
  requestAnimationFrame loop. With reduced motion it's a static grid.
*/

const KEEPOUT_PAD = 14; // px of clearance around keepout elements
const LOCK_MS = 1100;

type Point = { el: HTMLSpanElement; r: number; c: number } | null;

export default function Viewfinder({ count, children }: { count: number; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const layer = grid.current;
    if (!el || !layer) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cols = 0;
    let rows = 0;
    let points: Point[] = []; // row-major; null where a keepout hides the point
    let lit = new Set<HTMLSpanElement>();
    let rect: DOMRect | null = null;
    let inside = false;
    let onScreen = false;
    let ambient: ReturnType<typeof setTimeout> | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const lockTimers = new Set<ReturnType<typeof setTimeout>>();

    const at = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= cols ? null : points[r * cols + c]);

    function build() {
      const box = el!.getBoundingClientRect();
      const w = box.width;
      const h = box.height;
      cols = w < 640 ? 7 : w < 1024 ? 11 : 15;
      rows = w < 640 ? 4 : 5;
      // Keepouts relative to the viewfinder, read once per build.
      const keepouts = [...el!.querySelectorAll('[data-viewfinder-keepout]')].map(k => {
        const b = k.getBoundingClientRect();
        return {
          left: b.left - box.left - KEEPOUT_PAD,
          right: b.right - box.left + KEEPOUT_PAD,
          top: b.top - box.top - KEEPOUT_PAD,
          bottom: b.bottom - box.top + KEEPOUT_PAD,
        };
      });
      const frag = document.createDocumentFragment();
      points = [];
      lit = new Set();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ((c + 0.5) / cols) * w;
          const y = ((r + 0.5) / rows) * h;
          if (keepouts.some(k => x > k.left && x < k.right && y > k.top && y < k.bottom)) {
            points.push(null);
            continue;
          }
          const p = document.createElement('span');
          p.className = 'vf-point';
          // Percentages, so a resize only needs a rebuild for the keepouts, not to stay in place.
          p.style.left = `${((c + 0.5) / cols) * 100}%`;
          p.style.top = `${((r + 0.5) / rows) * 100}%`;
          frag.appendChild(p);
          points.push({ el: p, r, c });
        }
      }
      layer!.replaceChildren(frag);
      layer!.classList.add('is-ready');
    }

    // Light exactly this set (the tracked point and its neighbours), flipping only what changed.
    function track(next: Map<HTMLSpanElement, 'lit' | 'near'>) {
      for (const p of lit) {
        if (!next.has(p)) p.classList.remove('is-lit', 'is-near');
      }
      for (const [p, kind] of next) {
        p.classList.toggle('is-lit', kind === 'lit');
        p.classList.toggle('is-near', kind === 'near');
      }
      lit = new Set(next.keys());
    }

    function cellAt(clientX: number, clientY: number) {
      if (!rect) rect = el!.getBoundingClientRect();
      const c = Math.floor(((clientX - rect.left) / rect.width) * cols);
      const r = Math.floor(((clientY - rect.top) / rect.height) * rows);
      return { r: Math.min(rows - 1, Math.max(0, r)), c: Math.min(cols - 1, Math.max(0, c)) };
    }

    // A small cluster snaps on and blinks: focus locked.
    function lock(r: number, c: number) {
      const cluster = [at(r, c), at(r, c + 1), at(r + 1, c), at(r + 1, c + 1)].filter(Boolean) as NonNullable<Point>[];
      if (!cluster.length) return;
      for (const p of cluster) {
        p.el.classList.remove('is-lock');
        // Restart the blink if this point is still mid-lock. One forced style read per lock (a
        // click or an ambient tick), never per mouse move.
        void p.el.offsetWidth;
        p.el.classList.add('is-lock');
      }
      const t = setTimeout(() => {
        lockTimers.delete(t);
        for (const p of cluster) p.el.classList.remove('is-lock');
      }, LOCK_MS);
      lockTimers.add(t);
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const { r, c } = cellAt(e.clientX, e.clientY);
      const next = new Map<HTMLSpanElement, 'lit' | 'near'>();
      const center = at(r, c);
      if (center) next.set(center.el, 'lit');
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const n = at(r + dr, c + dc);
        if (n) next.set(n.el, 'near');
      }
      track(next);
    };
    const onEnter = () => {
      inside = true;
      rect = null;
    };
    const onLeave = () => {
      inside = false;
      track(new Map());
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest('a, button')) return;
      const { r, c } = cellAt(e.clientX, e.clientY);
      lock(r, c);
    };
    const onScroll = () => {
      rect = null;
    };

    function scheduleAmbient() {
      ambient = setTimeout(() => {
        if (onScreen && !inside && document.visibilityState === 'visible') {
          const live = points.filter(Boolean) as NonNullable<Point>[];
          const p = live[Math.floor(Math.random() * live.length)];
          if (p) lock(p.r, p.c);
        }
        scheduleAmbient();
      }, 3500 + Math.random() * 4000);
    }

    let built = false;
    const start = () => {
      build();
      built = true;
    };
    // Build after web fonts load, so the title's keepout is measured at its real size.
    document.fonts.ready.then(() => {
      if (root.current) start();
    });

    const resize = new ResizeObserver(() => {
      if (!built) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        rect = null;
        build();
      }, 150);
    });
    resize.observe(el);

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    io.observe(el);

    if (!reduceMotion) {
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('pointerdown', onDown);
      window.addEventListener('scroll', onScroll, { passive: true });
      scheduleAmbient();
    }

    return () => {
      clearTimeout(ambient);
      clearTimeout(resizeTimer);
      for (const t of lockTimers) clearTimeout(t);
      resize.disconnect();
      io.disconnect();
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div ref={root} className="viewfinder relative mb-10 md:mb-14 py-10 md:py-14">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="vf-thirds vf-thirds--v absolute inset-0" />
        <div className="vf-thirds vf-thirds--h absolute inset-0" />
        <div className="vf-frame absolute inset-0" />
        <div ref={grid} className="vf-grid absolute inset-0" />
        <span data-viewfinder-keepout className="vf-count absolute bottom-3 right-9 font-mono text-[11px] tracking-wider">[{count}]</span>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
