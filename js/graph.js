// The space graph, with this page's sources as its named points. On a wide screen the list of
// sources is laid out as the graph itself; on a narrow one it stays a list.

import { createField, step as stepField, nextLensStrength, LINK_DISTANCE } from './hero/field.js';
import { run, clamp } from './lib/canvas.js';

const INK = '#0d0f12';
const BLUE = '#1b35d6';

export function initGraph(section, canvas) {
  const win = canvas.ownerDocument.defaultView;
  const items = [...section.querySelectorAll('li')].map((li) => ({
    li,
    id: li.dataset.id,
    at: li.dataset.at.split(' ').map(Number),
    to: (li.dataset.to || '').split(' ').filter(Boolean),
    x: 0,
    y: 0,
  }));
  const byId = new Map(items.map((n) => [n.id, n]));
  const edges = items.flatMap((n) => n.to.map((id) => [n, byId.get(id)]));
  const wide = win.matchMedia('(min-width: 1001px)');
  let field = null, pointer = null, lens = 0, lit = null;

  const redraw = run(canvas, {
    resize(w, h) {
      section.classList.toggle('is-graph', wide.matches);
      field = createField(0x5eed1ab5, Math.round(clamp((w * h) / 8500, 40, 170)), w, h);
      for (const n of items) {
        n.x = (n.at[0] / 100) * w;
        n.y = (n.at[1] / 100) * h;
        n.li.style.left = `${n.x}px`;
        n.li.style.top = `${n.y}px`;
      }
    },
    draw(ctx, w, h, dt) {
      lens = nextLensStrength(lens, pointer !== null, dt);
      field = stepField(field, dt, pointer, pointer ? lens : 0);
      const graph = wide.matches;
      const faint = graph ? 1 : 0.35;
      const dots = graph ? [...field.nodes, ...items] : field.nodes;

      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          if (i >= field.nodes.length) break; // named points are joined only where they're related
          const a = dots[i], b = dots[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d >= LINK_DISTANCE) continue;
          ctx.globalAlpha = 0.36 * (1 - d / LINK_DISTANCE) * faint;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = INK;
      for (const n of field.nodes) {
        ctx.globalAlpha = 0.8 * faint;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, 7);
        ctx.fill();
      }
      if (!graph) return;

      ctx.strokeStyle = ctx.fillStyle = BLUE;
      for (const [a, b] of edges) {
        const on = lit === a || lit === b;
        ctx.globalAlpha = on ? 1 : lit ? 0.18 : 0.5;
        ctx.lineWidth = on ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (const n of items) {
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n === lit ? 9 : 5.5, 0, 7);
        ctx.fill();
      }
    },
  });

  for (const n of items) {
    const link = n.li.querySelector('a');
    const on = () => { lit = n; redraw(); };
    const off = () => { lit = null; redraw(); };
    link.addEventListener('mouseenter', on);
    link.addEventListener('mouseleave', off);
    link.addEventListener('focus', on);
    link.addEventListener('blur', off);
  }
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  }, { passive: true });
  section.addEventListener('pointerleave', () => { pointer = null; });
}
