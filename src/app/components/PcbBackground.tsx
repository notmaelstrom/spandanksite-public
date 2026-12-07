'use client';

import { useEffect, useRef } from 'react';

/*
  Faint copper traces behind the hero, drawn on a canvas. Traces are generated on a grid with
  45-degree bends and one cell of clearance, ending in vias or pads. Near the mouse they light up,
  and passing over one sends a pulse along it to its ends; on touch, a tap does the same. A few
  pulses also run on their own. Everything uses the theme's accent color, redrawn on theme change.
  Elements marked `data-pcb-keepout` get a keepout zone, like on a real board: no copper is
  routed under their text, buttons or images, so the text stays readable. Only the lines of text
  are kept clear, not the whole element, which leaves room beside short lines like headings; use
  `data-pcb-keepout="box"` to keep the whole box clear (the typing tagline, whose text grows).
  The grid is finer on small screens so traces still fit in the margins and gaps. With reduced motion only the static traces are
  drawn.
*/

type Pt = [number, number];
type Trace = { pts: Pt[]; cum: number[]; len: number; lastHit: number };
type Pulse = { trace: Trace; pos: number; dir: 1 | -1; arrived?: boolean };
type Flash = { x: number; y: number; t: number };
type End = { x: number; y: number; kind: 'via' | 'pad' };

const LIGHT_RADIUS = 150;
const HIT_DISTANCE = 10;
const PULSE_SPEED = 420; // px per second
const PULSE_TAIL = 70;
const MAX_PULSES = 40;
// px of clear space around a keepout. Traces may run in the next cell over, so copper stays at
// least this plus half a cell (20-26px) from text. A fixed distance rather than a whole extra
// cell matters at medium widths, where the open space is thin strips between text blocks.
const KEEPOUT_PAD = 14;
const BLOCKED = -2;
const COVERAGE = 0.38; // share of open grid cells that get copper
const MIN_CELLS = 4; // shortest trace, in cells
const BOARD_OVERHANG = 64; // px the board runs past the last keepout
const DIRS: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Box = { left: number; top: number; right: number; bottom: number };

/** Grid pitch in px: finer on narrow screens, where the margins and gaps are small. */
function gridFor(width: number) {
  return width < 640 ? 12 : width < 1200 ? 16 : 24;
}

/**
  How far an element is currently shifted by transforms on it and its ancestors. Sections slide
  up as they fade in (`fadeInUp` in globals.css) and lift on hover; measuring without that shift
  gives where the text settles, so the board is routed once instead of re-routing as each lands.
*/
function transformShift(el: Element) {
  let x = 0;
  let y = 0;
  for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
    const t = getComputedStyle(a).transform;
    if (t && t !== 'none') {
      const m = new DOMMatrixReadOnly(t);
      x += m.m41;
      y += m.m42;
    }
  }
  return { x, y };
}

/** Areas to keep clear, relative to the canvas, where they sit once nothing is moving. */
function measureKeepouts(origin: DOMRect): Box[] {
  const boxes: Box[] = [];
  let shift = { x: 0, y: 0 };
  const add = (r: DOMRect) => {
    if (r.width && r.height) {
      const left = r.left - origin.left - shift.x;
      const top = r.top - origin.top - shift.y;
      boxes.push({ left, top, right: left + r.width, bottom: top + r.height });
    }
  };
  const range = document.createRange();
  document.querySelectorAll<HTMLElement>('[data-pcb-keepout]').forEach((el) => {
    shift = transformShift(el);
    if (el.dataset.pcbKeepout === 'box' || el.tagName === 'IMG') {
      add(el.getBoundingClientRect());
      return;
    }
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) add(r);
    }
    el.querySelectorAll('img, button, svg').forEach((child) => add(child.getBoundingClientRect()));
  });
  return boxes;
}

function generate(width: number, height: number, keepouts: Box[], grid: number) {
  const rand = mulberry32(2027);
  const cols = Math.floor(width / grid);
  const rows = Math.floor(height / grid);
  const owner = new Int32Array(cols * rows).fill(-1);
  for (const k of keepouts) {
    const c0 = Math.max(0, Math.floor((k.left - KEEPOUT_PAD) / grid));
    const c1 = Math.min(cols - 1, Math.floor((k.right + KEEPOUT_PAD) / grid));
    const r0 = Math.max(0, Math.floor((k.top - KEEPOUT_PAD) / grid));
    const r1 = Math.min(rows - 1, Math.floor((k.bottom + KEEPOUT_PAD) / grid));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) owner[r * cols + c] = BLOCKED;
  }
  const traces: Trace[] = [];
  const ends: End[] = [];
  // Route until this share of the open cells carries copper, so the board looks equally full at
  // any width and around any amount of text (the one-cell spacing caps it near half).
  let open = 0;
  for (let i = 0; i < owner.length; i++) if (owner[i] === -1) open++;
  const target = open * COVERAGE;
  let used = 0;

  // Each cell's position along its trace, to tell a trace's own last steps from the rest of it.
  const step = new Int32Array(cols * rows);

  /**
    Whether trace `id`, currently `len` cells long, can take cell (c, r). It keeps a cell of space
    from other traces (keepouts have their own pad) and from its own earlier cells, apart from the
    two it is stepping from; that also stops it crossing or looping back on itself.
  */
  const free = (c: number, r: number, id: number, len: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows || owner[r * cols + c] !== -1) return false;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const i = nr * cols + nc;
        const o = owner[i];
        if (o >= 0 && (o !== id || step[i] < len - 2)) return false;
      }
    }
    return true;
  };
  const take = (c: number, r: number, id: number, cells: Pt[]) => {
    owner[r * cols + c] = id;
    step[r * cols + c] = cells.length;
    cells.push([c, r]);
  };

  /** Routes one trace from a cell; returns its cells, or null if it came out too short. */
  const route = (c: number, r: number, id: number): Pt[] | null => {
    if (!free(c, r, id, 0)) return null;
    const cells: Pt[] = [];
    take(c, r, id, cells);
    // Start in whichever orthogonal direction has room, tried in random order.
    const starts = [0, 2, 4, 6].sort(() => rand() - 0.5);
    let dir = starts.find((d) => free(c + DIRS[d][0], r + DIRS[d][1], id, 1)) ?? 0;
    const maxCells = 6 + Math.floor(rand() * 26);

    while (cells.length < maxCells) {
      // Diagonal runs are short and turn back to orthogonal; straight runs are longer.
      const run = dir % 2 ? 1 + Math.floor(rand() * 3) : 2 + Math.floor(rand() * 6);
      let moved = 0;
      for (let i = 0; i < run && cells.length < maxCells; i++) {
        const nc = c + DIRS[dir][0];
        const nr = r + DIRS[dir][1];
        if (!free(nc, nr, id, cells.length)) break;
        c = nc;
        r = nr;
        take(c, r, id, cells);
        moved++;
      }
      const turn = rand() < 0.5 ? 1 : 7;
      if (moved === 0) {
        // Blocked: bend 45 degrees either way before giving up.
        const next = [(dir + turn) % 8, (dir + 8 - turn) % 8].find((d) => free(c + DIRS[d][0], r + DIRS[d][1], id, cells.length));
        if (next === undefined) break;
        dir = next;
        continue;
      }
      dir = (dir + turn) % 8;
    }

    if (cells.length < MIN_CELLS) {
      for (const [cc, rr] of cells) owner[rr * cols + cc] = -1;
      return null;
    }
    return cells;
  };

  // Random starts first for an organic layout, then a sweep over every cell in random order so
  // leftover gaps (narrow margins, spaces between headings) get filled too.
  const sweep = Array.from({ length: cols * rows }, (_, i) => i).sort(() => rand() - 0.5);
  const startCells = [
    ...Array.from({ length: Math.ceil(open / 4) }, () => Math.floor(rand() * cols * rows)),
    ...sweep,
  ];
  for (const cell of startCells) {
    if (used >= target) break;
    const cells = route(cell % cols, Math.floor(cell / cols), traces.length);
    if (!cells) continue;
    used += cells.length;

    // Keep only the corners of the cell path.
    const pts: Pt[] = [];
    for (let i = 0; i < cells.length; i++) {
      const prev = cells[i - 1];
      const cur = cells[i];
      const next = cells[i + 1];
      if (prev && next && cur[0] - prev[0] === next[0] - cur[0] && cur[1] - prev[1] === next[1] - cur[1]) continue;
      pts.push([cur[0] * grid + grid / 2, cur[1] * grid + grid / 2]);
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    traces.push({ pts, cum, len: cum[cum.length - 1], lastHit: -Infinity });
    for (const p of [pts[0], pts[pts.length - 1]]) {
      ends.push({ x: p[0], y: p[1], kind: rand() < 0.6 ? 'via' : 'pad' });
    }
  }
  return { traces, ends };
}

function pointAt(t: Trace, d: number): Pt {
  d = Math.max(0, Math.min(t.len, d));
  let i = 1;
  while (i < t.cum.length - 1 && t.cum[i] < d) i++;
  const seg = t.cum[i] - t.cum[i - 1] || 1;
  const k = (d - t.cum[i - 1]) / seg;
  const a = t.pts[i - 1];
  const b = t.pts[i];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/** Adds the part of a trace between distances a and b to the current path. */
function subPath(ctx: CanvasRenderingContext2D, t: Trace, a: number, b: number) {
  if (a > b) [a, b] = [b, a];
  a = Math.max(0, a);
  b = Math.min(t.len, b);
  if (b <= a) return;
  const start = pointAt(t, a);
  ctx.moveTo(start[0], start[1]);
  for (let i = 1; i < t.pts.length - 1; i++) {
    if (t.cum[i] > a && t.cum[i] < b) ctx.lineTo(t.pts[i][0], t.pts[i][1]);
  }
  const end = pointAt(t, b);
  ctx.lineTo(end[0], end[1]);
}

/** Distance from p to the trace, and how far along the trace the nearest point is. */
function nearest(t: Trace, x: number, y: number) {
  let best = Infinity;
  let along = 0;
  for (let i = 1; i < t.pts.length; i++) {
    const [ax, ay] = t.pts[i - 1];
    const [bx, by] = t.pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lenSq));
    const dist = Math.hypot(x - (ax + dx * k), y - (ay + dy * k));
    if (dist < best) {
      best = dist;
      along = t.cum[i - 1] + k * Math.sqrt(lenSq);
    }
  }
  return { dist: best, along };
}

/** Distance from a trace to a box, and how far along the trace its nearest point is. */
function nearestToBox(t: Trace, b: Box) {
  let best = Infinity;
  let along = 0;
  for (let d = 0; d <= t.len; d += 4) {
    const [x, y] = pointAt(t, d);
    const dist = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
    if (dist < best) {
      best = dist;
      along = d;
    }
  }
  return { dist: best, along };
}

/*
  Other components can make the board react to an element: `hover` sends pulses along the few
  traces nearest it, `burst` sends pulses down more traces, each toward its lower end (the skill
  pills use it to point at the filtered cards below). Nothing happens with reduced motion.
*/
const PULSE_EVENT = 'pcb-pulse';
type PulseRequest = { box: Box; kind: 'hover' | 'burst' };

export function pulseFrom(el: Element, kind: PulseRequest['kind']) {
  const r = el.getBoundingClientRect();
  const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  window.dispatchEvent(new CustomEvent<PulseRequest>(PULSE_EVENT, { detail: { box, kind } }));
}

export default function PcbBackground({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = document.createElement('canvas');
    const lit = document.createElement('canvas');
    const scratch = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let grid = 24;
    let traces: Trace[] = [];
    let ends: End[] = [];
    let accent = '#e07a5c';
    let pulses: Pulse[] = [];
    let flashes: Flash[] = [];
    let pointer: { x: number; y: number } | null = null; // viewport coordinates
    let pointerMoved = false;
    let nextAmbient = 0;
    let raf = 0;
    let last = 0;
    let onScreen = true;

    const drawLayer = (layer: HTMLCanvasElement, alpha: number) => {
      layer.width = Math.round(width * dpr);
      layer.height = Math.round(height * dpr);
      const c = layer.getContext('2d');
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = alpha;
      c.strokeStyle = accent;
      c.fillStyle = accent;
      const k = Math.max(0.65, grid / 24);
      c.lineWidth = 1.5 * k;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      for (const t of traces) {
        c.moveTo(t.pts[0][0], t.pts[0][1]);
        for (let i = 1; i < t.pts.length; i++) c.lineTo(t.pts[i][0], t.pts[i][1]);
      }
      c.stroke();
      for (const e of ends) {
        c.beginPath();
        if (e.kind === 'via') {
          c.arc(e.x, e.y, 3.5 * k, 0, Math.PI * 2);
          c.stroke();
        } else {
          c.roundRect(e.x - 3.5 * k, e.y - 3.5 * k, 7 * k, 7 * k, 1.5 * k);
          c.fill();
        }
      }
    };

    const rebuild = () => {
      // The board runs down to just past the last keepout (Skills), however tall the content is
      // at this width; the className's height is the fallback before this runs.
      let rect = canvas.getBoundingClientRect();
      let keepouts = measureKeepouts(rect);
      if (keepouts.length) {
        const bottom = Math.ceil(Math.max(...keepouts.map((k) => k.bottom)) + BOARD_OVERHANG);
        if (Math.abs(bottom - rect.height) > 1) {
          canvas.style.height = `${bottom}px`;
          rect = canvas.getBoundingClientRect();
          keepouts = measureKeepouts(rect);
        }
      }
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || accent;
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      grid = gridFor(width);
      ({ traces, ends } = generate(width, height, keepouts, grid));
      pulses = [];
      flashes = [];
      drawLayer(base, light ? 0.2 : 0.16);
      drawLayer(lit, 1);
      const s = Math.round(LIGHT_RADIUS * 2 * dpr);
      scratch.width = s;
      scratch.height = s;
      render(0);
    };

    const spawnAt = (x: number, y: number, now: number) => {
      for (const t of traces) {
        if (pulses.length >= MAX_PULSES) break;
        if (now - t.lastHit < 900) continue;
        const { dist, along } = nearest(t, x, y);
        if (dist > HIT_DISTANCE) continue;
        t.lastHit = now;
        pulses.push({ trace: t, pos: along, dir: 1 }, { trace: t, pos: along, dir: -1 });
      }
    };

    const render = (dt: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      if (reduceMotion) return;

      const rect = canvas.getBoundingClientRect();
      const now = performance.now();

      // Copper near the mouse lights up, fading out toward the edge of the light.
      if (pointer) {
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        if (px > -LIGHT_RADIUS && py > -LIGHT_RADIUS && px < width + LIGHT_RADIUS && py < height + LIGHT_RADIUS) {
          const sctx = scratch.getContext('2d');
          if (sctx) {
            const s = scratch.width;
            const sx = (px - LIGHT_RADIUS) * dpr;
            const sy = (py - LIGHT_RADIUS) * dpr;
            sctx.globalCompositeOperation = 'source-over';
            sctx.clearRect(0, 0, s, s);
            sctx.drawImage(lit, sx, sy, s, s, 0, 0, s, s);
            sctx.globalCompositeOperation = 'destination-in';
            const g = sctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
            g.addColorStop(0, 'rgba(0,0,0,0.6)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = g;
            sctx.fillRect(0, 0, s, s);
            ctx.drawImage(scratch, sx, sy);
          }
          if (pointerMoved) spawnAt(px, py, now);
        }
        pointerMoved = false;
      }

      if (now > nextAmbient && traces.length) {
        const t = traces[Math.floor(Math.random() * traces.length)];
        const fromStart = Math.random() < 0.5;
        pulses.push({ trace: t, pos: fromStart ? 0 : t.len, dir: fromStart ? 1 : -1 });
        nextAmbient = now + 1400 + Math.random() * 1800;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const scale = Math.max(0.65, grid / 24);
      const tail = PULSE_TAIL * scale;
      ctx.lineWidth = 2 * scale;
      const alive: Pulse[] = [];
      for (const p of pulses) {
        p.pos += p.dir * PULSE_SPEED * dt;
        const tailEnd = p.pos - p.dir * tail;
        if ((p.dir === 1 && tailEnd >= p.trace.len) || (p.dir === -1 && tailEnd <= 0)) continue;
        const headOff = (p.dir === 1 && p.pos >= p.trace.len) || (p.dir === -1 && p.pos <= 0);
        if (headOff && !p.arrived) {
          p.arrived = true;
          const [x, y] = p.dir === 1 ? p.trace.pts[p.trace.pts.length - 1] : p.trace.pts[0];
          flashes.push({ x, y, t: now });
        }
        // Tail in three steps, brightest at the head.
        for (let k = 0; k < 3; k++) {
          ctx.globalAlpha = [0.2, 0.45, 0.9][k];
          ctx.beginPath();
          subPath(ctx, p.trace, p.pos - p.dir * tail * (1 - k / 3), p.pos - p.dir * tail * (1 - (k + 1) / 3));
          ctx.stroke();
        }
        if (!headOff) {
          const [hx, hy] = pointAt(p.trace, p.pos);
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.25 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        alive.push(p);
      }
      pulses = alive;

      // A ring spreads from a via or pad when a pulse arrives.
      ctx.lineWidth = 1.5 * scale;
      flashes = flashes.filter((f) => now - f.t < 450);
      for (const f of flashes) {
        const k = (now - f.t) / 450;
        ctx.globalAlpha = 0.8 * (1 - k);
        ctx.beginPath();
        ctx.arc(f.x, f.y, (4 + k * 9) * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (time: number) => {
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      render(dt);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduceMotion || !ready || raf || !onScreen || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Build once the web fonts have loaded (text lines move when they do), then fade the board in
    // with the page instead of popping in and re-routing. A slow font load waits at most a second.
    let ready = false;
    let alive = true;
    let fontsDone = false;
    const fontsLoaded = (document.fonts?.ready ?? Promise.resolve()).then(() => {
      fontsDone = true;
    });
    Promise.race([fontsLoaded, new Promise((resolve) => setTimeout(resolve, 1000))]).then(() => {
      if (!alive) return;
      ready = true;
      rebuild();
      canvas.style.opacity = '1';
      start();
      // If the fonts arrived after the timeout, route once more around the final text.
      if (!fontsDone) fontsLoaded.then(() => alive && rebuild());
    });

    let resizeRaf = 0;
    // Keepouts change size too, e.g. when the name's web font loads. Height-only changes are
    // ignored: the typing tagline wraps and unwraps as it types, and redrawing the board on each
    // wrap would make it jump.
    const widths = new WeakMap<Element, number>();
    const resizeObserver = new ResizeObserver((entries) => {
      const changed = entries.some((e) => {
        // Ignores the canvas resizing to the height rebuild() just gave it.
        if (e.target === canvas) return Math.abs(e.contentRect.width - width) > 0.5 || Math.abs(e.contentRect.height - height) > 0.5;
        const w = e.contentRect.width;
        const before = widths.get(e.target);
        widths.set(e.target, w);
        return before !== undefined && before !== w;
      });
      if (!changed || !ready) return;
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(rebuild);
    });
    resizeObserver.observe(canvas);
    document.querySelectorAll('[data-pcb-keepout]').forEach((el) => resizeObserver.observe(el));
    const themeObserver = new MutationObserver(() => ready && rebuild());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    if (reduceMotion) {
      return () => {
        alive = false;
        resizeObserver.disconnect();
        themeObserver.disconnect();
      };
    }

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visibilityObserver.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY };
      pointerMoved = true;
    };
    const onLeave = () => {
      pointer = null;
    };
    const onPulseRequest = (e: Event) => {
      const { box, kind } = (e as CustomEvent<PulseRequest>).detail;
      const rect = canvas.getBoundingClientRect();
      const local = { left: box.left - rect.left, top: box.top - rect.top, right: box.right - rect.left, bottom: box.bottom - rect.top };
      const burst = kind === 'burst';
      const now = performance.now();
      // The nearest traces react, however far they had to be routed around the text.
      const near = traces
        .map((t) => ({ t, ...nearestToBox(t, local) }))
        .filter((n) => n.dist < (burst ? 400 : 220) && (burst || now - n.t.lastHit > 600))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, burst ? 8 : 3);
      for (const { t, along } of near) {
        if (pulses.length >= MAX_PULSES) pulses.shift();
        t.lastHit = now;
        if (burst) {
          const down = t.pts[t.pts.length - 1][1] >= t.pts[0][1] ? 1 : -1;
          pulses.push({ trace: t, pos: along, dir: down });
        } else {
          pulses.push({ trace: t, pos: along, dir: 1 }, { trace: t, pos: along, dir: -1 });
        }
      }
    };
    const onTap = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      // Touches are imprecise, so try a few points around the tap.
      const now = performance.now();
      for (const [dx, dy] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) spawnAt(x + dx, y + dy, now);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onTap, { passive: true });
    window.addEventListener(PULSE_EVENT, onPulseRequest);
    start();

    return () => {
      alive = false;
      stop();
      cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onTap);
      window.removeEventListener(PULSE_EVENT, onPulseRequest);
    };
  }, []);

  // Starts hidden; the effect fades it in once it's built.
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none opacity-0 transition-opacity duration-700 ${className}`}
    />
  );
}
