// Runs one canvas: sized to its box, sharp on dense screens, animated only while visible.
// With reduced motion it draws single frames, when the page scrolls or resizes.

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{resize?: (w: number, h: number, dpr: number) => void,
 *          draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, still: boolean) => void}} scene
 * @returns {() => void} redraw now, for changes made while nothing is animating
 */
export function run(canvas, scene) {
  const win = canvas.ownerDocument.defaultView;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const still = win.matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0, h = 0, dpr = 1, raf = null, last = null, visible = false;

  function paint(dt) {
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    scene.draw(ctx, w, h, dt, still.matches);
  }
  function frame(now) {
    raf = null;
    const dt = last === null ? 0 : Math.min(50, now - last);
    last = now;
    paint(dt);
    play();
  }
  function play() {
    if (visible && !still.matches && raf === null) raf = win.requestAnimationFrame(frame);
  }
  function stop() {
    if (raf !== null) win.cancelAnimationFrame(raf);
    raf = last = null;
  }

  new win.ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(2, win.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (scene.resize) scene.resize(w, h, dpr);
    paint(0);
  }).observe(canvas);
  new win.IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) stop();
    else if (still.matches) paint(0);
    else play();
  }).observe(canvas);
  win.addEventListener('scroll', () => { if (visible && still.matches) paint(0); }, { passive: true });
  still.addEventListener('change', () => { stop(); paint(0); play(); });
  return () => { if (raf === null) paint(0); };
}
