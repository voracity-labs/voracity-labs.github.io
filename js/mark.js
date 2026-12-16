// The opening: our mark, computed. Points ride the Lorenz attractor, and let go of it
// as the page scrolls away.

import { createField, step as stepField, LINK_DISTANCE } from './hero/field.js';
import { orbit, project, strokes } from './lib/lorenz.js';
import { run, clamp, smooth, mix } from './lib/canvas.js';

const INK = '#0d0f12';
const BLUE = '#1b35d6';
const ORBIT_TIME = 42;    // Lorenz time drawn; about the logo's fifty-odd loops
const DT = 0.005;
const DRAW_MS = 2600;     // how long the pen takes
const RIDE = 0.00035;     // how fast points ride the curve, Lorenz time per ms
const BLUES = 14;

export function initMark(canvas, stage, words) {
  const win = canvas.ownerDocument.defaultView;
  const start = [Math.random() * 10 - 5, Math.random() * 10 - 5, 20 + Math.random() * 5];
  const states = orbit(start, ORBIT_TIME, DT);
  const lines = strokes(states);
  const total = lines.reduce((n, l) => n + l.length, 0);
  let field = null, riders = [], plate = null, inked = 0, ride = 0;

  /** Let the pen run on to `target` curve points. Each stroke is drawn with its mirror image. */
  function ink(target, dpr) {
    const p = plate.getContext('2d');
    const size = plate.width;
    p.strokeStyle = INK;
    p.lineWidth = Math.max(0.75 * dpr, size / 950);
    p.lineJoin = 'round';
    p.beginPath();
    let seen = 0;
    for (const line of lines) {
      const from = Math.max(0, inked - seen - 1);
      const to = Math.min(line.length, target - seen);
      if (to > from + 1) {
        for (const m of [1, -1]) {
          for (let i = from; i < to; i++) {
            const x = (line[i][0] * m + 0.5) * size;
            const y = (line[i][1] + 0.5) * size;
            if (i === from) p.moveTo(x, y); else p.lineTo(x, y);
          }
        }
      }
      seen += line.length;
      if (seen >= target) break;
    }
    p.stroke();
    inked = target;
  }

  let ratio = 1;
  run(canvas, {
    resize(w, h, dpr) {
      ratio = dpr;
      field = createField(0x5eed1ab5, Math.round(clamp((w * h) / 7500, 46, 170)), w, h);
      riders = field.nodes.map((_, i) => ({
        at: Math.floor(((i * 0.618034) % 1) * states.length),
        mirror: i % 2 ? -1 : 1,
        lag: ((i * 0.754877) % 1) * 0.45,
      }));
      plate = canvas.ownerDocument.createElement('canvas');
      plate.width = plate.height = Math.max(1, Math.round(stage.clientWidth * dpr));
      const done = inked;
      inked = 0;
      ink(done, dpr);
    },
    draw(ctx, w, h, dt, still) {
      ride += dt * RIDE;
      field = stepField(field, dt, null, 0);
      if (still) ink(total, ratio);
      else if (inked < total) ink(Math.min(total, inked + Math.ceil((total * dt) / DRAW_MS)), ratio);

      const home = canvas.getBoundingClientRect();
      const r = stage.getBoundingClientRect();
      const box = { x: r.left - home.left, y: r.top - home.top - r.width * 0.06, size: r.width };
      const edge = win.innerWidth > 860 ? words.getBoundingClientRect().right - home.left : 0;
      const gone = still ? 0 : clamp((win.scrollY - 60) / (h * 0.7));

      ctx.globalAlpha = 1 - smooth(clamp(gone * 1.5));
      ctx.drawImage(plate, box.x, box.y, box.size, box.size);

      const pos = field.nodes.map((n, i) => {
        const free = smooth(clamp(gone * 1.45 - riders[i].lag));
        const [u, v] = project(states[(riders[i].at + Math.floor(ride / DT)) % states.length]);
        const x = mix(box.x + (u * riders[i].mirror + 0.5) * box.size, n.x, free);
        const y = mix(box.y + (v + 0.5) * box.size, n.y, free);
        return { x, y, free, r: n.r, see: mix(1, edge ? clamp((x - edge) / 90) : 0.22, free) };
      });
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < pos.length; i++) {
        for (let j = i + 1; j < pos.length; j++) {
          const a = pos[i], b = pos[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const alpha = 0.34 * (1 - d / LINK_DISTANCE) * Math.min(a.free * a.see, b.free * b.see);
          if (alpha < 0.012) continue;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      pos.forEach((p, i) => {
        const blue = i < BLUES;
        ctx.globalAlpha = (blue ? 1 : 0.85) * p.see * clamp(inked / total);
        ctx.fillStyle = blue ? BLUE : INK;
        ctx.beginPath();
        ctx.arc(p.x, p.y, blue ? 3.6 : p.r * 1.1, 0, 7);
        ctx.fill();
      });
    },
  });
}
