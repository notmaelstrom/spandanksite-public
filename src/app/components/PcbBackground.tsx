'use client';

import { useEffect, useRef } from 'react';
import { isLowEndDevice, reducedMotion } from './device';

/*
  Faint copper traces behind the hero, drawn on a canvas. Traces are generated on a grid with
  45-degree bends and one cell of clearance, ending in vias or pads. Near the mouse they light up,
  and passing over one sends a pulse along it to its ends; on touch, a tap does the same. A few
  pulses also run on their own. Everything uses the theme's accent color, redrawn on theme change.
  Elements marked `data-pcb-keepout` get a keepout zone, like on a real board: no copper is
  routed under their text, buttons or images, so the text stays readable. Only the lines of text
  are kept clear, not the whole element, which leaves room beside short lines like headings; use
  `data-pcb-keepout="box"` to keep the whole box clear (the typing tagline, whose text grows).
  The grid is finer on small screens so traces still fit in the margins and gaps. With reduced
  motion only the static traces are drawn.

  Kept light enough for slow machines: the traces are drawn once onto their own canvas, and a
  second, transparent canvas on top holds only what moves (pulses, rings, the mouse light). That
  one is redrawn only while something is moving, so an idle board costs nothing; the occasional
  ambient pulse wakes it from a timer. Hit tests skip traces by bounding box, and all pulses are
  drawn in a handful of batched strokes, and each frame clears only the area the last one drew.
  Low-end devices also get 1x pixels, fewer pulses and 30 fps for the moving layer.
*/

type Pt = [number, number];
type Box = { left: number; top: number; right: number; bottom: number };
type Trace = { pts: Pt[]; cum: number[]; len: number; lastHit: number; box: Box };
type Pulse = { trace: Trace; pos: number; dir: 1 | -1; arrived?: boolean; wait?: number }; // wait: seconds before it starts
type Flash = { x: number; y: number; t: number };
type End = { x: number; y: number; kind: 'via' | 'pad' };
type Label = { x: number; y: number; text: string; align: CanvasTextAlign };

const LIGHT_RADIUS = 150;
const HIT_DISTANCE = 10;
const PULSE_SPEED = 420; // px per second
const PULSE_TAIL = 70;
// px of clear space around a keepout. Traces may run in the next cell over, so copper stays at
// least this plus half a cell (20-26px) from text. A fixed distance rather than a whole extra
// cell matters at medium widths, where the open space is thin strips between text blocks.
const KEEPOUT_PAD = 14;
const BLOCKED = -2;
const LABELED = -3; // cells under a silkscreen label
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
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const box = { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
    traces.push({ pts, cum, len: cum[cum.length - 1], lastHit: -Infinity, box });
    for (const p of [pts[0], pts[pts.length - 1]]) {
      ends.push({ x: p[0], y: p[1], kind: rand() < 0.6 ? 'via' : 'pad' });
    }
  }
  return { traces, ends, labels: placeLabels(ends, owner, cols, rows, grid, rand) };
}

/** Silkscreen text size in px for a grid pitch. */
const labelSize = (grid: number) => Math.max(8, Math.round(grid * 0.42));

/*
  Silkscreen reference designators (R12, C4, TP3 ...) beside some pads and a few vias, as printed
  on real boards. A label goes beside its pad only in empty cells, with no keepout in the rows
  just above and below, so it never touches a trace or sits near the page's text. Copper in those
  rows is fine: it runs a whole cell away from the text's center line.
*/
function placeLabels(ends: End[], owner: Int32Array, cols: number, rows: number, grid: number, rand: () => number) {
  const labels: Label[] = [];
  const size = labelSize(grid);
  const used = new Map<string, number>();
  const clear = (c: number, r: number) => {
    if (c < 0 || c >= cols || r < 0 || r >= rows || owner[r * cols + c] !== -1) return false;
    for (const rr of [r - 1, r + 1]) {
      if (rr >= 0 && rr < rows && owner[rr * cols + c] === BLOCKED) return false;
    }
    return true;
  };
  for (const e of ends) {
    if (rand() > (e.kind === 'pad' ? 0.6 : 0.18)) continue;
    const prefix = e.kind === 'via' ? 'TP' : ['R', 'R', 'C', 'C', 'L', 'D', 'U', 'Q'][Math.floor(rand() * 8)];
    // Numbers count up per prefix from a random start, like a real board's designators.
    const n = (used.get(prefix) ?? 1 + Math.floor(rand() * 20)) + 1 + Math.floor(rand() * 3);
    used.set(prefix, n);
    const text = prefix + n;
    const span = Math.ceil((text.length * size * 0.62 + 4) / grid);
    const c = Math.round((e.x - grid / 2) / grid);
    const r = Math.round((e.y - grid / 2) / grid);
    const gap = Math.max(6, grid * 0.45);
    const options: { cells: number[]; label: Label }[] = [
      { cells: Array.from({ length: span }, (_, i) => c + 1 + i), label: { x: e.x + gap, y: e.y, text, align: 'left' } },
      { cells: Array.from({ length: span }, (_, i) => c - 1 - i), label: { x: e.x - gap, y: e.y, text, align: 'right' } },
    ];
    const pick = options.find((o) => o.cells.every((cc) => clear(cc, r)));
    if (!pick) continue;
    for (const cc of pick.cells) owner[r * cols + cc] = LABELED;
    labels.push(pick.label);
  }
  return labels;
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

/** Distance between two boxes (0 if they overlap): a cheap lower bound for skipping traces. */
function boxGap(a: Box, b: Box) {
  return Math.hypot(Math.max(a.left - b.right, 0, b.left - a.right), Math.max(a.top - b.bottom, 0, b.top - a.bottom));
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
  pills use it to point at the filtered cards below), and `wave` sends a pulse down every trace,
  outward from the element and timed by distance, so a ripple crosses the board (the headshot
  easter egg). Nothing happens with reduced motion.
*/
const PULSE_EVENT = 'pcb-pulse';
const WAVE_SPEED = 900; // px per second the ripple spreads
type PulseRequest = { box: Box; kind: 'hover' | 'burst' | 'wave' };

export function pulseFrom(el: Element, kind: PulseRequest['kind']) {
  const r = el.getBoundingClientRect();
  const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  window.dispatchEvent(new CustomEvent<PulseRequest>(PULSE_EVENT, { detail: { box, kind } }));
}

/** The accent color with an alpha, for gradients; null if it isn't a hex color. */
function withAlpha(color: string, a: number) {
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((h) => h + h).join('') : hex;
  const n = parseInt(full, 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export default function PcbBackground({ className = '' }: { className?: string }) {
  const boardRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const board = boardRef.current;
    const baseCanvas = baseRef.current;
    const fxCanvas = fxRef.current;
    const base = baseCanvas?.getContext('2d');
    const ctx = fxCanvas?.getContext('2d');
    if (!board || !baseCanvas || !fxCanvas || !base || !ctx) return;

    const reduceMotion = reducedMotion();
    // Only a mouse gets the light; touch screens skip that work.
    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // Low-end devices: fewer pulses at once and 30 fps, same look. They still draw at the screen's
    // full pixel density: they used to draw at 1x, which looked blurry on a 2x or 3x phone screen.
    // The traces are drawn once, and the moving layer only clears what it drew, so sharp pixels
    // cost little. (iPhones and iPads never count as low-end; see isLowEndDevice.)
    const lite = isLowEndDevice();
    const maxPulses = lite ? 24 : 48;
    const maxWave = lite ? 60 : 400;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let grid = 24;
    let traces: Trace[] = [];
    let ends: End[] = [];
    let labels: Label[] = [];
    let accent = '#de9673';
    let pulses: Pulse[] = [];
    let flashes: Flash[] = [];
    let pointer: { x: number; y: number } | null = null; // viewport coordinates
    let pointerMoved = false;
    let dirty = false; // the light needs redrawing (pointer moved, page scrolled, pointer left)
    let litLast = false; // whether the last frame drew the light
    let rect: DOMRect | null = null; // cached board position, dropped on scroll and resize
    let raf = 0;
    let last = 0;
    let skipFrame = false; // lite: draw every other frame
    let drawn: Box | null = null; // area the moving layer drew last frame, to clear next frame
    let ambientTimer: ReturnType<typeof setTimeout> | undefined;
    let onScreen = true;
    let ready = false;
    let alive = true;

    const boardRect = () => (rect ??= board.getBoundingClientRect());
    const scale = () => Math.max(0.65, grid / 24);

    /** Draws the board, or only what lies inside `area`, with the context's current styles. */
    const drawLabels = (c: CanvasRenderingContext2D, near: (x: number, y: number, pad: number) => boolean = () => true) => {
      c.font = `500 ${labelSize(grid)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      c.textBaseline = 'middle';
      for (const l of labels) {
        if (!near(l.x, l.y, 40)) continue;
        c.textAlign = l.align;
        c.fillText(l.text, l.x, l.y);
      }
    };

    const drawGeometry = (c: CanvasRenderingContext2D, area?: Box, withLabels = true) => {
      const k = scale();
      const near = (x: number, y: number, pad: number) =>
        !area || (x > area.left - pad && x < area.right + pad && y > area.top - pad && y < area.bottom + pad);
      c.beginPath();
      for (const t of traces) {
        if (area && boxGap(t.box, area) > 0) continue;
        c.moveTo(t.pts[0][0], t.pts[0][1]);
        for (let i = 1; i < t.pts.length; i++) c.lineTo(t.pts[i][0], t.pts[i][1]);
      }
      c.stroke();
      c.beginPath();
      for (const e of ends) {
        if (e.kind !== 'via' || !near(e.x, e.y, 5)) continue;
        c.moveTo(e.x + 3.5 * k, e.y);
        c.arc(e.x, e.y, 3.5 * k, 0, Math.PI * 2);
      }
      c.stroke();
      c.beginPath();
      for (const e of ends) {
        if (e.kind !== 'pad' || !near(e.x, e.y, 5)) continue;
        c.roundRect(e.x - 3.5 * k, e.y - 3.5 * k, 7 * k, 7 * k, 1.5 * k);
      }
      c.fill();
      if (withLabels) drawLabels(c, near);
    };

    const sizeCanvas = (cv: HTMLCanvasElement, c: CanvasRenderingContext2D) => {
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.lineJoin = 'round';
      c.lineCap = 'round';
    };

    const rebuild = () => {
      // The board runs down to just past the last keepout (Skills), however tall the content is
      // at this width; the className's height is the fallback before this runs.
      let r = board.getBoundingClientRect();
      let keepouts = measureKeepouts(r);
      if (keepouts.length) {
        const bottom = Math.ceil(Math.max(...keepouts.map((k) => k.bottom)) + BOARD_OVERHANG);
        if (Math.abs(bottom - r.height) > 1) {
          board.style.height = `${bottom}px`;
          r = board.getBoundingClientRect();
          keepouts = measureKeepouts(r);
        }
      }
      rect = r;
      width = r.width;
      height = r.height;
      if (!width || !height) return;
      // Up to 3x (iPhones), kept under iOS Safari's 16.7-megapixel limit per canvas.
      dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(16e6 / (width * height)));
      grid = gridFor(width);
      ({ traces, ends, labels } = generate(width, height, keepouts, grid));
      pulses = [];
      flashes = [];
      sizeCanvas(baseCanvas, base);
      sizeCanvas(fxCanvas, ctx);
      drawn = null; // resizing cleared the moving layer
      paintBoard();
    };

    // Draws the static board in the theme's colors, once per build and on each theme change. A theme
    // change only repaints the traces it already has: no measuring, no re-routing, no canvas resize,
    // so it fits inside the theme crossfade's single frame on a slow phone.
    const paintBoard = () => {
      if (!width || !height) return;
      const css = getComputedStyle(document.documentElement);
      // The board's own copper (--pcb), so it can differ from the text accent; falls back to the accent.
      accent = css.getPropertyValue('--pcb').trim() || css.getPropertyValue('--accent').trim() || accent;
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      base.clearRect(0, 0, width, height);
      // Copper on cream needs more ink than on near-black to read as faintly.
      const alpha = light ? 0.3 : 0.16;
      base.strokeStyle = accent;
      base.fillStyle = accent;
      base.lineWidth = 1.5 * scale();
      base.globalAlpha = alpha;
      drawGeometry(base, undefined, false);
      // Thin text needs a little more ink than lines to read at the same faintness.
      base.globalAlpha = Math.min(1, alpha * 1.5);
      drawLabels(base);
      // The moving layer redraws in the new color on its next frame (and keeps running pulses).
      dirty = true;
      wake();
    };

    const spawnAt = (x: number, y: number, now: number) => {
      const probe = { left: x, top: y, right: x, bottom: y };
      for (const t of traces) {
        if (pulses.length >= maxPulses) break;
        if (now - t.lastHit < 900 || boxGap(t.box, probe) > HIT_DISTANCE) continue;
        const { dist, along } = nearest(t, x, y);
        if (dist > HIT_DISTANCE) continue;
        t.lastHit = now;
        pulses.push({ trace: t, pos: along, dir: 1 }, { trace: t, pos: along, dir: -1 });
      }
    };

    /** Redraws the moving layer; dt is seconds since the last frame. */
    const render = (dt: number) => {
      if (drawn) ctx.clearRect(drawn.left, drawn.top, drawn.right - drawn.left, drawn.bottom - drawn.top);
      drawn = null;
      const grow = (b: Box, pad: number) => {
        const box = { left: b.left - pad, top: b.top - pad, right: b.right + pad, bottom: b.bottom + pad };
        drawn = drawn
          ? { left: Math.min(drawn.left, box.left), top: Math.min(drawn.top, box.top), right: Math.max(drawn.right, box.right), bottom: Math.max(drawn.bottom, box.bottom) }
          : box;
      };
      const now = performance.now();
      const k = scale();

      // Copper near the mouse lights up, fading out toward the edge of the light: just the
      // traces near it, stroked again with a radial gradient.
      litLast = false;
      if (pointer && hasMouse) {
        const r = boardRect();
        const px = pointer.x - r.left;
        const py = pointer.y - r.top;
        if (px > -LIGHT_RADIUS && py > -LIGHT_RADIUS && px < width + LIGHT_RADIUS && py < height + LIGHT_RADIUS) {
          const inner = withAlpha(accent, 0.6);
          const g = ctx.createRadialGradient(px, py, 0, px, py, LIGHT_RADIUS);
          g.addColorStop(0, inner ?? accent);
          g.addColorStop(1, withAlpha(accent, 0) ?? 'transparent');
          ctx.strokeStyle = g;
          ctx.fillStyle = g;
          ctx.lineWidth = 1.5 * k;
          ctx.globalAlpha = inner ? 1 : 0.4;
          const area = { left: px - LIGHT_RADIUS, top: py - LIGHT_RADIUS, right: px + LIGHT_RADIUS, bottom: py + LIGHT_RADIUS };
          drawGeometry(ctx, area);
          grow(area, 40); // labels can start just inside the light and run past its edge
          litLast = true;
          if (pointerMoved) spawnAt(px, py, now);
        }
      }
      pointerMoved = false;
      dirty = false;

      if (!pulses.length && !flashes.length) return;
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      const tail = PULSE_TAIL * k;

      // Move the pulses, then draw every tail in three batched strokes (brightest at the head)
      // and every head in one fill.
      const moving: Pulse[] = [];
      const alivePulses: Pulse[] = [];
      for (const p of pulses) {
        if (p.wait && p.wait > 0) {
          p.wait -= dt;
          alivePulses.push(p);
          continue;
        }
        p.pos += p.dir * PULSE_SPEED * dt;
        const tailEnd = p.pos - p.dir * tail;
        if ((p.dir === 1 && tailEnd >= p.trace.len) || (p.dir === -1 && tailEnd <= 0)) continue;
        const headOff = (p.dir === 1 && p.pos >= p.trace.len) || (p.dir === -1 && p.pos <= 0);
        if (headOff && !p.arrived) {
          p.arrived = true;
          const [x, y] = p.dir === 1 ? p.trace.pts[p.trace.pts.length - 1] : p.trace.pts[0];
          flashes.push({ x, y, t: now });
        }
        moving.push(p);
        alivePulses.push(p);
        grow(p.trace.box, 6);
      }
      pulses = alivePulses;

      ctx.lineWidth = 2 * k;
      for (let step = 0; step < 3; step++) {
        ctx.globalAlpha = [0.2, 0.45, 0.9][step];
        ctx.beginPath();
        for (const p of moving) {
          subPath(ctx, p.trace, p.pos - p.dir * tail * (1 - step / 3), p.pos - p.dir * tail * (1 - (step + 1) / 3));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (const p of moving) {
        if (p.pos <= 0 || p.pos >= p.trace.len) continue;
        const [hx, hy] = pointAt(p.trace, p.pos);
        ctx.moveTo(hx + 2.25 * k, hy);
        ctx.arc(hx, hy, 2.25 * k, 0, Math.PI * 2);
      }
      ctx.fill();

      // A ring spreads from a via or pad when a pulse arrives.
      ctx.lineWidth = 1.5 * k;
      flashes = flashes.filter((f) => now - f.t < 450);
      for (const f of flashes) {
        grow({ left: f.x, top: f.y, right: f.x, bottom: f.y }, 16 * k);
        const t = (now - f.t) / 450;
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.beginPath();
        ctx.arc(f.x, f.y, (4 + t * 9) * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    // Frames run only while something is moving, then stop until the next change.
    const loop = (time: number) => {
      skipFrame = lite && !skipFrame && last !== 0;
      if (skipFrame) {
        raf = requestAnimationFrame(loop);
        return;
      }
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      render(dt);
      if (pulses.length || flashes.length || dirty) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
        last = 0;
      }
    };
    const canRun = () => !reduceMotion && ready && onScreen && !document.hidden;
    const wake = () => {
      if (!raf && canRun()) raf = requestAnimationFrame(loop);
    };
    /*
      Ambient pulses: every couple of seconds a pulse runs on its own, sometimes two or three on
      neighbouring traces at once. They pick traces the visitor can actually see (on screen, below
      the fixed header, above the board's faded bottom), so none are wasted out of sight.
    */
    const FADE = 220; // matches the bottom fade in the board's mask
    const visibleTraces = () => {
      const r = boardRect();
      const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
      const top = Math.max(0, header - r.top);
      const bottom = Math.min(height - FADE / 2, window.innerHeight - r.top);
      return traces.filter((t) => t.box.top >= top && t.box.bottom <= bottom);
    };
    const firePulse = (t: Trace) => {
      const fromStart = Math.random() < 0.5;
      pulses.push({ trace: t, pos: fromStart ? 0 : t.len, dir: fromStart ? 1 : -1 });
    };
    const scheduleAmbient = () => {
      clearTimeout(ambientTimer);
      if (!canRun()) return;
      ambientTimer = setTimeout(() => {
        const pool = visibleTraces();
        if (pool.length && pulses.length < maxPulses) {
          const first = pool[Math.floor(Math.random() * pool.length)];
          firePulse(first);
          if (Math.random() < 0.35) {
            const neighbours = pool.filter((t) => t !== first && boxGap(t.box, first.box) < 120);
            for (let i = 0, n = 1 + Math.floor(Math.random() * 2); i < n && neighbours.length; i++) {
              firePulse(neighbours.splice(Math.floor(Math.random() * neighbours.length), 1)[0]);
            }
          }
          wake();
        }
        scheduleAmbient();
      }, (lite ? 2000 : 1200) + Math.random() * 1600);
    };
    const start = () => {
      wake();
      scheduleAmbient();
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      clearTimeout(ambientTimer);
    };

    // Build once the web fonts have loaded (text lines move when they do), then fade the board in
    // with the page instead of popping in and re-routing. A slow font load waits at most a second.
    let fontsDone = false;
    const fontsLoaded = (document.fonts?.ready ?? Promise.resolve()).then(() => {
      fontsDone = true;
    });
    Promise.race([fontsLoaded, new Promise((resolve) => setTimeout(resolve, 1000))]).then(() => {
      if (!alive) return;
      ready = true;
      rebuild();
      board.style.opacity = '1';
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
        // Ignores the board resizing to the height rebuild() just gave it.
        if (e.target === board) return Math.abs(e.contentRect.width - width) > 0.5 || Math.abs(e.contentRect.height - height) > 0.5;
        const w = e.contentRect.width;
        const before = widths.get(e.target);
        widths.set(e.target, w);
        return before !== undefined && before !== w;
      });
      rect = null;
      if (!changed || !ready) return;
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(rebuild);
    });
    resizeObserver.observe(board);
    document.querySelectorAll('[data-pcb-keepout]').forEach((el) => resizeObserver.observe(el));
    const themeObserver = new MutationObserver(() => ready && paintBoard());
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
    visibilityObserver.observe(board);
    const onVisibility = () => (document.hidden ? stop() : start());
    // The light follows the pointer and the page; a frame is drawn only when either moves near
    // the board, or to clear the light away.
    const nearBoard = () => {
      if (!pointer) return false;
      const r = boardRect();
      return pointer.x > r.left - LIGHT_RADIUS && pointer.x < r.right + LIGHT_RADIUS && pointer.y > r.top - LIGHT_RADIUS && pointer.y < r.bottom + LIGHT_RADIUS;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !hasMouse) return;
      pointer = { x: e.clientX, y: e.clientY };
      pointerMoved = true;
      if (nearBoard() || litLast) {
        dirty = true;
        wake();
      }
    };
    const onScroll = () => {
      rect = null;
      if (pointer && (nearBoard() || litLast)) {
        dirty = true;
        wake();
      }
    };
    const onLeave = () => {
      pointer = null;
      if (litLast) {
        dirty = true;
        wake();
      }
    };
    const onPulseRequest = (e: Event) => {
      const { box, kind } = (e as CustomEvent<PulseRequest>).detail;
      const r = boardRect();
      const local = { left: box.left - r.left, top: box.top - r.top, right: box.right - r.left, bottom: box.bottom - r.top };
      const burst = kind === 'burst';
      const now = performance.now();
      if (kind === 'wave') {
        const cx = (local.left + local.right) / 2;
        const cy = (local.top + local.bottom) / 2;
        const wave = traces
          .map((t) => {
            // Start at the end nearer the element and run away from it.
            const [ax, ay] = t.pts[0];
            const [bx, by] = t.pts[t.pts.length - 1];
            const da = Math.hypot(ax - cx, ay - cy);
            const db = Math.hypot(bx - cx, by - cy);
            return { t, fromStart: da <= db, dist: Math.min(da, db) };
          })
          .sort((a, b) => a.dist - b.dist)
          .slice(0, maxWave);
        for (const { t, fromStart, dist } of wave) {
          t.lastHit = now;
          pulses.push({ trace: t, pos: fromStart ? 0 : t.len, dir: fromStart ? 1 : -1, wait: dist / WAVE_SPEED });
        }
        wake();
        return;
      }
      // The nearest traces react, however far they had to be routed around the text.
      const limit = burst ? 400 : 220;
      const near = traces
        .filter((t) => boxGap(t.box, local) < limit && (burst || now - t.lastHit > 600))
        .map((t) => ({ t, ...nearestToBox(t, local) }))
        .filter((n) => n.dist < limit)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, burst ? 8 : 3);
      for (const { t, along } of near) {
        if (pulses.length >= maxPulses) pulses.shift();
        t.lastHit = now;
        if (burst) {
          const down = t.pts[t.pts.length - 1][1] >= t.pts[0][1] ? 1 : -1;
          pulses.push({ trace: t, pos: along, dir: down });
        } else {
          pulses.push({ trace: t, pos: along, dir: 1 }, { trace: t, pos: along, dir: -1 });
        }
      }
      wake();
    };
    const onTap = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const r = boardRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      // Touches are imprecise, so try a few points around the tap.
      const now = performance.now();
      for (const [dx, dy] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) spawnAt(x + dx, y + dy, now);
      wake();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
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
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onTap);
      window.removeEventListener(PULSE_EVENT, onPulseRequest);
    };
  }, []);

  // Starts hidden; the effect fades it in once it's built. The static board and the moving layer
  // are separate canvases, so drawing a pulse never has to repaint the traces.
  return (
    <div ref={boardRef} aria-hidden="true" className={`pointer-events-none opacity-0 transition-opacity duration-700 ${className}`}>
      <canvas ref={baseRef} className="absolute inset-0 w-full h-full" />
      <canvas ref={fxRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
