// The mission, drawn. One set of points rearranges into a figure for each idea as it is read:
// a question mark, a truss bridge under a moving load, two signals passing through an
// amplifier, and METR's published estimates.

import { run, clamp, smooth, mix } from './lib/canvas.js';

const N = 420;
const POINT = '#ffffff';
const ACCENT = '#93a4ff';

// Figures are laid out in units where x runs about -1.2..1.2 and y about -0.9..0.9, y down.

const frac = (n) => n - Math.floor(n);
const rand = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);

/** Share N points among parts in proportion to their length. */
function share(lengths, count) {
  const sum = lengths.reduce((a, b) => a + b, 0);
  let run_ = 0, used = 0;
  return lengths.map((l) => {
    run_ += l;
    const n = Math.round((run_ / sum) * count) - used;
    used += n;
    return n;
  });
}

function question() {
  const spine = [];
  for (let a = 188; a <= 415; a += 3) spine.push([0.46 * Math.cos((a * Math.PI) / 180), -0.4 + 0.44 * Math.sin((a * Math.PI) / 180)]);
  const [ex, ey] = spine[spine.length - 1];
  for (let t = 0.05; t <= 1; t += 0.05) {
    spine.push([ex * (1 - t) ** 2, (1 - t) ** 2 * ey + 2 * t * (1 - t) * 0.12 + t * t * 0.42]);
  }
  const dot = 56;
  const pts = [];
  for (let i = 0; i < N - dot; i++) {
    const f = ((i + rand(i, 1)) / (N - dot)) * (spine.length - 1);
    const k = Math.min(spine.length - 2, Math.floor(f));
    const [ax, ay] = spine[k], [bx, by] = spine[k + 1];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const off = (rand(i, 2) - 0.5) * 0.19;
    pts.push([mix(ax, bx, f - k) - ((by - ay) / len) * off, mix(ay, by, f - k) + ((bx - ax) / len) * off]);
  }
  for (let i = 0; i < dot; i++) {
    const a = i * 2.39996, r = 0.115 * Math.sqrt((i + 0.5) / dot);
    pts.push([r * Math.cos(a), 0.72 + r * Math.sin(a)]);
  }
  const edges = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 0.085) edges.push([i, j]);
    }
  }
  return { edges, at: (i, t) => [pts[i][0] + Math.sin(t / 1400 + i) * 0.006, pts[i][1] + Math.cos(t / 1700 + i * 2) * 0.006] };
}

function bridge() {
  const panels = 12;
  const deck = 0.34;
  const low = [], high = [];
  for (let j = 0; j <= panels; j++) {
    const x = -1.2 + (2.4 * j) / panels;
    low.push([x, deck]);
    high.push([x, deck - 0.2 - 0.62 * Math.sin((Math.PI * j) / panels)]);
  }
  const members = [];
  for (let j = 0; j < panels; j++) members.push([low[j], low[j + 1]]);
  for (let j = 1; j < panels - 1; j++) members.push([high[j], high[j + 1]]);
  members.push([low[0], high[1]], [high[panels - 1], low[panels]]);
  for (let j = 1; j < panels; j++) members.push([low[j], high[j]]);
  // Diagonals lean towards the middle of the span.
  for (let j = 1; j < panels; j++) {
    if (j < panels / 2) members.push([high[j], low[j + 1]]);
    if (j > panels / 2) members.push([high[j], low[j - 1]]);
  }
  for (const x of [-1.2, 1.2]) members.push([[x, deck], [x, 0.86]]);
  const pts = [], edges = [];
  const counts = share(members.map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1])), N);
  members.forEach(([a, b], m) => {
    for (let k = 0; k < counts[m]; k++) {
      const f = counts[m] > 1 ? k / (counts[m] - 1) : 0.5;
      if (k) edges.push([pts.length - 1, pts.length]);
      pts.push([mix(a[0], b[0], f), mix(a[1], b[1], f)]);
    }
  });
  const loadAt = (t) => -1.35 + 2.7 * frac(t / 9000 + 0.35);
  /** The span sags under the load and stays put at the piers. */
  const sag = (x, t) => {
    const l = loadAt(t);
    return 0.055 * Math.max(0, 1 - (x / 1.2) ** 2) * Math.max(0, 1 - (l / 1.2) ** 2) * Math.exp(-((x - l) ** 2) / 0.3);
  };
  return {
    edges,
    at: (i, t) => [pts[i][0], pts[i][1] + sag(pts[i][0], t)],
    extra(ctx, to, t, alpha) {
      const l = loadAt(t);
      const [x, y] = to(l, deck + sag(l, t) - 0.05);
      ctx.globalAlpha = alpha * clamp((1.3 - Math.abs(l)) / 0.1);
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, 7);
      ctx.fill();
    },
  };
}

function amplifier() {
  const half = N / 2;
  const edges = [];
  for (let i = 1; i < N; i++) if (i !== half) edges.push([i - 1, i]);
  const gain = (x) => mix(0.045, 0.36, smooth(clamp((x + 0.16) / 0.32)));
  const rough = (u) => {
    const k = Math.floor(u);
    return mix(rand(k, 7), rand(k + 1, 7), u - k) * 2 - 1;
  };
  return {
    edges,
    at(i, t) {
      const well = i < half;
      const x = -1.2 + (2.4 * (i % half)) / (half - 1);
      const wave = well ? Math.sin(x * 11 - t / 520) : rough(x * 13 - t / 420 + 900);
      return [x, (well ? -0.45 : 0.45) + gain(x) * wave];
    },
    extra(ctx, to, t, alpha) {
      const [x0, y0] = to(0, -0.9), [, y1] = to(0, 0.9);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0, y1);
      ctx.stroke();
    },
  };
}

/** METR, 24 February 2026: change in task time with AI tools, per cent, with confidence intervals. */
const ESTIMATES = [
  { label: 'Early 2025 study', value: 19, lo: 2, hi: 39, says: '19% slower' },
  { label: 'Follow-up, same developers', value: -18, lo: -38, hi: 9, says: '18% faster' },
  { label: 'Follow-up, new developers', value: -4, lo: -15, hi: 9, says: '4% faster' },
];

function evidence() {
  const sx = (pct) => (pct / 42) * 1.15;
  const rows = [-0.42, 0.08, 0.58];
  const counts = share(ESTIMATES.map((e) => e.hi - e.lo), N / 3).map((n) => n * 3);
  const pts = [];
  ESTIMATES.forEach((e, r) => {
    const cols = counts[r] / 3;
    for (let k = 0; k < counts[r]; k++) {
      pts.push([mix(sx(e.lo), sx(e.hi), Math.floor(k / 3) / (cols - 1)), rows[r] + ((k % 3) - 1) * 0.035]);
    }
  });
  while (pts.length < N) pts.push(pts[pts.length - 1]);
  return {
    edges: [],
    at: (i) => pts[i],
    extra(ctx, to, t, alpha, unit) {
      const size = clamp(unit * 0.052, 13, 17);
      const [zx, top] = to(0, -0.74), [, bottom] = to(0, 0.74);
      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = POINT;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(zx, top);
      ctx.lineTo(zx, bottom);
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.font = `${size}px "IBM Plex Sans", sans-serif`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#b4bac1';
      ctx.textAlign = 'right';
      ctx.fillText('faster with AI', zx - 12, top);
      ctx.textAlign = 'left';
      ctx.fillText('slower with AI', zx + 12, top);
      ESTIMATES.forEach((e, r) => {
        const [x, y] = to(sx(e.value), rows[r]);
        // A ring of background keeps the estimate apart from the band it sits on.
        for (const [radius, color] of [[9, '#0d0f12'], [6.5, ACCENT]]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 7);
          ctx.fill();
        }
        const [lx, ly] = to(-1.2, rows[r] - 0.13);
        const at = ctx.measureText(`${e.label}  `).width;
        ctx.fillStyle = '#0d0f12';
        ctx.fillRect(lx, ly - size, at + ctx.measureText(e.says).width + 6, size * 1.3);
        ctx.fillStyle = '#b4bac1';
        ctx.fillText(e.label, lx, ly);
        ctx.fillStyle = POINT;
        ctx.fillText(e.says, lx + at, ly);
      });
      const [fx, fy] = to(-1.2, 0.9);
      ctx.fillStyle = '#b4bac1';
      ctx.fillText('Bands are METR’s confidence intervals.', fx, fy);
    },
  };
}

export function initMission(canvas, ideas) {
  const win = canvas.ownerDocument.defaultView;
  const figures = [question(), bridge(), amplifier(), evidence()];
  // Each figure hands out its places in a different order, so points cross as they regroup.
  const order = figures.map((_, f) => {
    const ids = Array.from({ length: N }, (_, i) => i);
    return ids.sort((a, b) => rand(a, f + 20) - rand(b, f + 20));
  });
  const holder = order.map((o) => {
    const back = [];
    o.forEach((place, point) => { back[place] = point; });
    return back;
  });
  let t = 0;

  /** Which figure is being read: 0..3, resting on each and moving between them. */
  function progress() {
    const mid = win.innerHeight / 2;
    const c = ideas.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 - mid;
    });
    if (c[0] >= 0) return 0;
    for (let i = 0; i < c.length - 1; i++) {
      if (c[i + 1] > 0) return i + clamp((-c[i] / (c[i + 1] - c[i]) - 0.28) / 0.44);
    }
    return c.length - 1;
  }

  run(canvas, {
    draw(ctx, w, h, dt, still) {
      t += dt;
      const p = still ? Math.round(progress()) : progress();
      const from = Math.min(figures.length - 1, Math.floor(p));
      const to = Math.min(figures.length - 1, from + 1);
      const f = p - from;
      const wide = win.innerWidth > 860;
      const span = Math.min(w, 1760); // on very wide screens, stay within the page's 100rem column
      const unit = wide ? Math.min(span * 0.2, h * 0.4) : Math.min(w * 0.385, h * 0.23);
      const cx = wide ? (w - span) / 2 + span * 0.71 : w * 0.5;
      const cy = wide ? h * 0.53 : h * 0.32;
      const place = (x, y) => [cx + x * unit, cy + y * unit];

      const pts = Array.from({ length: N }, (_, i) => {
        const a = figures[from].at(order[from][i], t);
        if (f === 0) return place(a[0], a[1]);
        const b = figures[to].at(order[to][i], t);
        const e = smooth(clamp(f * 1.5 - rand(i, 5) * 0.5));
        // Points swing out a little on the way, so the move reads as a swarm.
        const swing = Math.sin(Math.PI * e) * 0.22 * (rand(i, 6) - 0.5);
        return place(mix(a[0], b[0], e) + swing, mix(a[1], b[1], e) + swing * 1.4);
      });

      const weights = from === to ? [[from, 1]] : [[from, clamp(1 - f * 3.2)], [to, clamp(f * 3.2 - 2.2)]];
      ctx.strokeStyle = POINT;
      ctx.lineWidth = 1;
      for (const [k, weight] of weights) {
        if (weight <= 0) continue;
        ctx.globalAlpha = 0.42 * weight;
        ctx.beginPath();
        for (const [a, b] of figures[k].edges) {
          const A = pts[holder[k][a]], B = pts[holder[k][b]];
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = POINT;
      const r = clamp(unit / 190, 1.1, 1.9);
      ctx.beginPath();
      for (const [x, y] of pts) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 7);
      }
      ctx.fill();
      for (const [k, weight] of weights) {
        if (weight > 0 && figures[k].extra) figures[k].extra(ctx, place, t, weight, unit);
      }
    },
  });
}
