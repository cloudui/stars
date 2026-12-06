// Drawing helpers for the 2D stages of the death, Type Ia and nebulae pages: additive glows, a star's disk, a
// shell. The death page's own endings are drawn in draw.js.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const ease = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;

export const ACT_ENDS = [0.4, 0.7, 1];

export const WHITE = [255, 255, 255];
export const RED = [255, 96, 52], ORANGE = [255, 150, 78], BLUE = [170, 200, 255], HOT = [205, 226, 255];
export const TEAL = [70, 215, 190], CRIMSON = [225, 60, 80], AMBER = [255, 140, 50];

let g;
/** Sets the canvas the helpers below draw on. */
export function useCtx(ctx) { g = ctx; }

export function glow(x, y, r, stops, alpha = 1) {
  if (r <= 0 || alpha <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.globalAlpha = clamp(alpha); g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.globalAlpha = 1;
}

/** A star's disk with a soft halo. */
export function star(x, y, r, c, bright = 1) {
  if (bright <= 0) return;
  glow(x, y, r * 2.8, [[0, rgba(c, 0.3)], [0.36, rgba(c, 0.14)], [1, rgba(c, 0)]], bright);
  glow(x, y, r, [[0, rgba(mix(c, WHITE, 0.8), 1)], [0.5, rgba(mix(c, WHITE, 0.3), 1)], [0.9, rgba(c, 0.92)], [1, rgba(c, 0)]], bright);
}

/** A hollow shell seen in projection: bright at its edge. */
export function shell(x, y, r, c, alpha, thick = 0.35) {
  if (r <= 0 || alpha <= 0) return;
  const gr = g.createRadialGradient(x, y, r * (1 - thick), x, y, r * 1.06);
  gr.addColorStop(0, rgba(c, 0.05)); gr.addColorStop(0.8, rgba(c, 0.5)); gr.addColorStop(0.93, rgba(c, 0.7)); gr.addColorStop(1, rgba(c, 0));
  g.globalAlpha = clamp(alpha); g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r * 1.06, 0, 7); g.fill();
  g.globalAlpha = 1;
}
