// Dev-only: node tools/make-assets.mjs
// Writes the favicon and the small header mark as SVG.
// assets/logo-mark.webp is the original logo artwork and is not generated.

import { writeFileSync } from 'node:fs';
import { orbit, strokes } from '../js/lib/lorenz.js';

const save = (name, svg) => {
  writeFileSync(new URL(`../assets/${name}`, import.meta.url), svg);
  console.log(name, `${(svg.length / 1024).toFixed(1)} KB`);
};

const pen = (d, w, color) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

// At small sizes fifty loops turn to grey, so these use a few loops and a thicker pen.
// Dropping the first and last strokes leaves only complete passes.
const whole = strokes(orbit([1, 1, 1], 9, 0.01, 31)).slice(1, -1).slice(0, 5);
const few = whole.flatMap((s) => [1, -1].map((m) => 'M' + s.filter((_, i) => i % 2 === 0)
  .map(([u, v]) => `${((u * m + 0.5) * 100).toFixed(1)} ${((v + 0.5) * 100).toFixed(1)}`).join('L'))).join('');
save('mark-small.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="7 8 86 84">${pen(few, 1.9, '#0d0f12')}</svg>\n`);
save('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 3 94 94"><rect x="3" y="3" width="94" height="94" rx="12" fill="#fff"/>${pen(few, 2.6, '#0d0f12')}</svg>\n`);
