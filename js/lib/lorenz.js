// The mark: a Lorenz attractor, seen from the angle used in the Voracity logo.
// DOM-free, so the page and tools/make-assets.mjs draw exactly the same curve.

export const SIGMA = 10;
export const RHO = 28;
export const BETA = 8 / 3;

/** @typedef {[number, number, number]} State */

const flow = ([x, y, z]) => [SIGMA * (y - x), x * (RHO - z) - y, x * y - BETA * z];
const along = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h];

/** One fourth-order Runge-Kutta step. */
export function step(p, dt) {
  const a = flow(p);
  const b = flow(along(p, a, dt / 2));
  const c = flow(along(p, b, dt / 2));
  const d = flow(along(p, c, dt));
  return [0, 1, 2].map((i) => p[i] + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
}

/** Integrate for `time`, after discarding `settle` units while it falls onto the attractor. */
export function orbit(start, time, dt = 0.01, settle = 20) {
  let p = start;
  for (let t = 0; t < settle; t += dt) p = step(p, dt);
  const out = [p];
  for (let t = 0; t < time; t += dt) out.push((p = step(p, dt)));
  return out;
}

/**
 * Project a state into the logo's square, as [u, v] in -0.5..0.5, v downward.
 * The coefficients were fitted to the logo artwork. The equations are unchanged by
 * (x, y) -> (-x, -y), so the left wing is the right wing in a mirror.
 */
export function project([x, y, z], side = x < 0 ? -1 : 1) {
  const fx = x * side;
  const fy = y * side;
  const u = (36.81 * fx + 2.01 * fy + 1.58 * z - 25.5) / 1800;
  const v = (894.19 - 21.7 * fx - 2.53 * fy - 27.21 * z) / 1800;
  return [side * u, v];
}

/** How far past the centre a stroke runs before the pen lifts, and how low. This makes the crossing in the logo. */
const OVERRUN = 2.6;
const OVERRUN_FLOOR = 0.17;

/** Cut an orbit into drawable strokes, one for each stay on a wing. */
export function strokes(states) {
  const out = [];
  let open = [];
  let side = 0;
  for (const s of states) {
    const here = s[0] < 0 ? -1 : 1;
    if (here !== side) {
      const next = { side: here, line: [] };
      open.push(next);
      out.push(next.line);
      side = here;
    }
    open = open.filter((o) => {
      const p = project(s, o.side);
      const past = s[0] * o.side;
      if (past < 0 && (past < -OVERRUN || p[1] > OVERRUN_FLOOR)) return false;
      o.line.push(p);
      return true;
    });
  }
  return out.filter((c) => c.length > 1);
}
