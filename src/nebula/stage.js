// Draws the five kinds of nebula on the 2D stage. The cloud scene (dark,
// reflection, emission) is one cloud of soft blobs with a star that can be
// moved and heated; the planetary nebula and the supernova remnant are shells
// that grow with age.

import { useCtx, glow, star as disk, shell, clumps, clamp, lerp, mix, rgba, WHITE, TEAL, CRIMSON, AMBER, HOT } from '../death/stage.js';
import { blackbody } from '../scene/star.js';
import { BONE, FAINT, font, label } from '../compare/common.js';
import { CLOUD_R } from './model.js';

const TAU = Math.PI * 2;
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const r = rng(7);
const gauss = () => (r() + r() + r() - 1.5) / 1.5;
// The cloud: blobs scattered about its middle, in units of its radius. A few sit in front as lanes of dust.
// It is built from a few lobes, so it has an uneven outline with bays and arms.
const LOBES = [[-0.45, -0.1, 0.5], [0.3, 0.15, 0.55], [0.05, -0.45, 0.4], [-0.15, 0.45, 0.42], [0.62, -0.3, 0.3], [-0.75, 0.35, 0.28]];
const BLOBS = Array.from({ length: 130 }, (_, i) => {
  const [lx, ly, spread] = LOBES[i % LOBES.length];
  // A few small, dense knots stay dark in front of the glow.
  const front = r() < 0.07;
  return { x: lx + gauss() * spread, y: ly + gauss() * spread * 0.8, size: (0.2 + r() * 0.36) * (front ? 0.38 : 1), k: r(), front };
});
// Faint stars behind the cloud, so that it has something to hide.
const FIELD = Array.from({ length: 520 }, () => ({ x: (r() - 0.5) * 2, y: (r() - 0.5) * 2, m: r() }));
const THREADS = Array.from({ length: 150 }, () => ({ a: r() * TAU, rf: 0.82 + r() * 0.22, len: 0.12 + r() * 0.4, k: r(), w: 0.6 + r() * 1.4 }));

const starColor = (T) => blackbody(Math.min(T, 40000)).map((v) => v * 255);

/** A star as a point with a soft halo and four spikes, the way a telescope shows a bright one. */
function point(g, x, y, size, c, alpha = 1) {
  glow(x, y, size * 7, [[0, rgba(c, 0.35)], [0.3, rgba(c, 0.1)], [1, rgba(c, 0)]], alpha);
  glow(x, y, size * 1.6, [[0, rgba(WHITE, 1)], [0.5, rgba(mix(c, WHITE, 0.5), 0.9)], [1, rgba(c, 0)]], alpha);
  g.strokeStyle = rgba(mix(c, WHITE, 0.4), 0.5 * alpha); g.lineWidth = 1;
  g.beginPath(); g.moveTo(x - size * 6, y); g.lineTo(x + size * 6, y); g.moveTo(x, y - size * 6); g.lineTo(x, y + size * 6); g.stroke();
}

function ruler(g, cx, y, pxPerLy, maxPx) {
  // A round length in light-years that fits in maxPx.
  const want = maxPx / pxPerLy, e = 10 ** Math.floor(Math.log10(want)), m = want / e;
  const len = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = len * pxPerLy;
  g.save(); g.globalCompositeOperation = 'source-over';
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(cx - px / 2, y); g.lineTo(cx - px / 2, y + 6); g.lineTo(cx + px / 2, y + 6); g.lineTo(cx + px / 2, y); g.stroke();
  const text = len >= 1 ? `${len} light-year${len === 1 ? '' : 's'}` : `${len} of a light-year`;
  label(g, text, cx, y + 22, BONE, font(12.5, 500));
  g.restore();
}

function cloudScene(g, cx, cy, U, o, time, narrow) {
  const R = U * 0.42, px = R / CLOUD_R; // pixels per light-year
  // Where the star is drawn: at its true place if that is on the stage, else held at the edge.
  const edge = U * (narrow ? 0.95 : 1.3), sx = cx + Math.min(o.d * px, edge), sy = cy - U * 0.04;
  const off = o.d * px > edge;
  const c = starColor(o.T);

  // The sky behind: a faint band of far-off light and stars for the cloud to hide.
  g.globalCompositeOperation = 'lighter';
  glow(cx, cy, U * 1.3, [[0, 'rgba(150,120,170,.34)'], [0.55, 'rgba(110,100,160,.2)'], [1, 'rgba(90,90,150,0)']]);
  for (const f of FIELD) {
    // They thin out toward the edge, so the patch of sky has no outline.
    g.fillStyle = `rgba(235,235,255,${(0.3 + 0.7 * f.m * f.m) * clamp(1.5 - 1.5 * Math.hypot(f.x, f.y))})`;
    g.beginPath(); g.arc(cx + f.x * U * 1.3, cy + f.y * U * 1.05, 0.4 + f.m * 0.8, 0, TAU); g.fill();
  }

  // The dust itself, which blocks what is behind it.
  g.globalCompositeOperation = 'source-over';
  const dark = (b, a) => {
    const x = cx + b.x * R, y = cy + b.y * R, rr = b.size * R * 1.25;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(4,5,11,${a})`); gr.addColorStop(0.55, `rgba(4,5,11,${a * 0.7})`); gr.addColorStop(1, 'rgba(4,5,11,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
  };
  for (const b of BLOBS) if (!b.front) dark(b, 0.7);

  // The light it gives back. Each blob is lit by the starlight that reaches it.
  g.globalCompositeOperation = 'lighter';
  const starLy = [o.d, -0.04 * U / px];
  const blue = mix(c, [110, 150, 255], 0.65);
  for (const b of BLOBS) {
    const x = cx + b.x * R, y = cy + b.y * R, rr = b.size * R * 1.2;
    const dist = Math.hypot(b.x * CLOUD_R - starLy[0], b.y * CLOUD_R - starLy[1]);
    const breath = 1 + 0.05 * Math.sin(time * 0.5 + b.k * 20);
    if (o.kind === 'emission' && dist < o.bubble) {
      // Inside the ionized bubble: red hydrogen, turning teal near the star and brightest at the bubble's edge.
      const f = dist / o.bubble, col = mix(mix([120, 220, 210], [255, 70, 95], clamp(f * 2.2)), [255, 150, 120], clamp((f - 0.75) * 4));
      glow(x, y, rr, [[0, rgba(col, 0.1 + 0.05 * b.k)], [1, rgba(col, 0)]], breath * lerp(0.7, 1, clamp((f - 0.6) * 2.5)));
    } else {
      const lit = clamp(Math.log10(Math.max(o.L / Math.max(dist, 1) ** 2, 1e-9)) / 3);
      if (lit > 0.02) glow(x, y, rr, [[0, rgba(blue, 0.07 + 0.05 * b.k)], [1, rgba(blue, 0)]], lit * breath);
    }
  }
  if (o.kind === 'emission') {
    // The edge of the bubble: the ionization front, where ultraviolet light runs out.
    const rb = Math.min(o.bubble * px, U * 1.6);
    g.strokeStyle = 'rgba(255,170,150,.22)'; g.lineWidth = 1.2; g.setLineDash([3, 5]);
    g.beginPath(); g.arc(sx, sy, rb, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  // Lanes of dust in front of the glow.
  g.globalCompositeOperation = 'source-over';
  for (const b of BLOBS) if (b.front) dark(b, 0.5);

  g.globalCompositeOperation = 'lighter';
  point(g, sx, sy, clamp(1.6 + Math.log10(o.L + 1) * 0.55, 1.6, 5.5), c, off ? 0.7 : 1);
  g.globalCompositeOperation = 'source-over';
  if (off) label(g, 'the star is off this picture, farther right →', sx, sy + 34, FAINT, font(11.5), 'right');
  else label(g, 'the star', sx, sy + 30, FAINT, font(11.5));
  if (o.kind === 'emission' && !narrow) label(g, 'dashed: how far its ultraviolet light reaches', sx, Math.max(sy - Math.min(o.bubble * px, U * 0.9) - 8, 84), FAINT, font(11.5));
  return px;
}

function planetaryScene(g, cx, cy, U, o, time) {
  // The shell keeps to the same part of the stage as it grows; the ruler shows the real scale.
  const Rpx = U * lerp(0.2, 0.62, Math.sqrt(clamp(o.age / 25000)));
  g.globalCompositeOperation = 'lighter';
  const c = starColor(o.T), lit = o.glows ? 1 : 0;
  g.save(); g.translate(cx, cy); g.rotate(-0.45); g.scale(1, 0.82);
  if (lit) {
    shell(0, 0, Rpx, CRIMSON, o.fade * 0.9, 0.3);
    shell(0, 0, Rpx * 0.62, TEAL, o.fade, 0.45);
    glow(0, 0, Rpx * 0.5, [[0, rgba(TEAL, 0.25)], [1, rgba(TEAL, 0)]], o.fade);
    clumps(0, 0, Rpx * 0.86, [CRIMSON, AMBER, TEAL], o.fade, time);
  } else {
    // Before the core is hot enough, the shell shows only by reflected light.
    const dusty = mix(c, [150, 170, 230], 0.5);
    shell(0, 0, Rpx, dusty, 0.5, 0.6);
    glow(0, 0, Rpx * 0.9, [[0, rgba(dusty, 0.2)], [1, rgba(dusty, 0)]]);
  }
  g.restore();
  disk(cx, cy, U * 0.02, lit ? HOT : c, lerp(1, 0.75, clamp((o.age - 12000) / 13000)));
  return Rpx / o.radius;
}

function remnantScene(g, cx, cy, U, o, time) {
  const Rpx = U * lerp(0.16, 0.66, clamp(Math.log10(o.age / 10) / 4));
  const young = clamp(1 - Math.log10(o.age / 100) / 1.6); // 1 when a century old, 0 by about 4,000 years
  g.globalCompositeOperation = 'lighter';
  // The shock front: hot and blue-white when young, breaking into red and teal threads as it cools.
  shell(cx, cy, Rpx * 1.03, mix([150, 190, 255], WHITE, young * 0.5), o.fade * (0.25 + 0.6 * young), 0.1);
  if (young > 0) glow(cx, cy, Rpx * 0.9, [[0, rgba([170, 200, 255], 0.3)], [0.7, rgba([150, 180, 255], 0.12)], [1, rgba([150, 180, 255], 0)]], young * o.fade);
  g.lineCap = 'round';
  const palette = [[255, 90, 95], TEAL, [255, 170, 120], [150, 190, 255]];
  for (const t of THREADS) {
    const col = mix(WHITE, palette[Math.floor(t.k * palette.length)], clamp(1.2 - young));
    const a = t.a + 0.03 * Math.sin(time * 0.2 + t.k * 30), rr = Rpx * t.rf * (1 - young * 0.25 * t.k);
    g.strokeStyle = rgba(col, (0.25 + 0.4 * (1 - young)) * o.fade); g.lineWidth = t.w;
    // Young debris streams outward; old threads lie along the shell.
    g.beginPath();
    if (young > 0.45) { g.moveTo(cx + Math.cos(a) * rr * (1 - t.len * 0.5), cy + Math.sin(a) * rr * (1 - t.len * 0.5)); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    else g.arc(cx, cy, rr, a, a + t.len * 0.7);
    g.stroke();
  }
  clumps(cx, cy, Rpx * 0.82, [[255, 90, 95], TEAL, AMBER], o.fade * 0.7, time);
  // What the explosion left in the middle, if it was a collapsing star.
  disk(cx, cy, U * 0.008, HOT, 0.9);
  return Rpx / o.radius;
}

/** Draw the scene for `o` (from model.js) in the window w by h. */
export function drawNebula(ctx, w, h, o, time) {
  useCtx(ctx);
  const narrow = w <= 860;
  const cx = w / 2 + (narrow ? 0 : w * 0.02), cy = h * (narrow ? 0.47 : 0.46), U = narrow ? Math.min(w * 0.44, h * 0.24) : Math.min(w * 0.3, h * 0.5);
  ctx.save();
  let px;
  if (o.kind === 'planetary') px = planetaryScene(ctx, cx, cy, U, o, time);
  else if (o.kind === 'remnant') px = remnantScene(ctx, cx, cy, U, o, time);
  else px = cloudScene(ctx, cx, cy, U, o, time, narrow);
  ctx.restore();
  ruler(ctx, cx, cy + U * (narrow ? 1.02 : 0.76), px, U * 0.7);
}
