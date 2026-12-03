// Draws the two views of a cluster: the picture of it on the stage, and its
// stars sorted by temperature and brightness (the Hertzsprung–Russell diagram).
// Both are drawn from the same list of stars, so a star picked in one can be
// ringed in the other.

import { blackbody, blackbodyCss } from '../scene/star.js';
import { BONE, DIM, FAINT, GOLD, font, label, rgba, clamp, lerp } from '../compare/common.js';
import { fbm } from '../nebula/stage.js';
import { zams } from './model.js';

const TAU = Math.PI * 2;

/** A star's color in the picture: its black-body color, a little richer so blue and red read at a glance. */
function tint(T) {
  const c = blackbody(Math.min(T, 40000)), mean = (c[0] + c[1] + c[2]) / 3;
  return c.map((v) => 255 * clamp(mean + (v - mean) * 1.55));
}

/**
 * How big a star is drawn for its brightness. `ref` is the brightness of the cluster's turnoff, and the
 * exposure follows it part of the way, so an old, faint cluster is still visible and a young one still dazzles.
 */
const relOf = (L, ref) => Math.log10(L) - 0.62 * Math.log10(ref);
const sizeOf = (rel) => clamp(2.3 * Math.pow(10, 0.15 * rel), 0.45, 6.2);

// ---------- the gas a young cluster is still wrapped in ----------

let gas = null, gasIn = null;
/** Glowing hydrogen with dark lanes and a hollow blown out of the middle, painted once from layered noise. */
function gasTexture(filled) {
  const made = filled ? gasIn : gas;
  if (made) return made;
  const N = 360, canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  const g = canvas.getContext('2d'), img = g.createImageData(N, N), out = img.data;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N * 2 - 1) * 1.5, y = ((j + 0.5) / N * 2 - 1) * 1.5;
      const wx = x + 0.55 * (fbm(x * 1.3 + 3, y * 1.3, 3, 211) - 0.5), wy = y + 0.55 * (fbm(x * 1.3, y * 1.3 + 7, 3, 223) - 0.5);
      const rad = Math.hypot(wx, wy * 1.12);
      // Either the cloud the stars are still buried in, brightest around them, or what is left once their light
      // and winds have cleared the middle: a ragged shell.
      const env = filled ? 1.25 * Math.exp(-((rad / 0.62) ** 2)) : Math.exp(-(((rad - 0.78) / 0.36) ** 2)) + 0.16 * Math.exp(-((rad / 0.5) ** 2));
      const body = fbm(wx * 2.2, wy * 2.2, 5, 205), threads = fbm(wx * 5, wy * 5, 4, 277, 0, true);
      const dust = clamp((fbm(wx * 3.1 + 5, wy * 3.1, 4, 251) - 0.52) * 5);
      const e = Math.max(0, env * (0.1 + 1.5 * body) - 0.22) * (0.45 + 0.9 * threads * threads) * (1 - 0.85 * dust) * clamp((1.45 - Math.hypot(x, y)) * 4);
      if (e <= 0.004) continue;
      // Hydrogen's red, paler and pinker where it is brightest.
      const hot = clamp(e * 1.4), k = (j * N + i) * 4, a = Math.min(1, e * 1.25);
      out[k] = 255; out[k + 1] = lerp(70, 150, hot); out[k + 2] = lerp(105, 160, hot); out[k + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (filled) gasIn = canvas; else gas = canvas;
  return canvas;
}

function ruler(g, cx, y, pxPerLy, maxPx) {
  const want = maxPx / pxPerLy, e = 10 ** Math.floor(Math.log10(want)), m = want / e;
  const len = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = len * pxPerLy;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(cx - px / 2, y); g.lineTo(cx - px / 2, y + 6); g.lineTo(cx + px / 2, y + 6); g.lineTo(cx + px / 2, y); g.stroke();
  label(g, `${len} light-year${len === 1 ? '' : 's'}`, cx, y + 22, BONE, font(12.5, 500));
}

function ring(g, x, y, r, color, width = 1.5) {
  g.strokeStyle = 'rgba(3,4,10,.8)'; g.lineWidth = width + 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
}

/**
 * The picture. `v` holds the cluster (`cl`), each star's brightness and temperature now (`L`, `T`), the
 * reference brightness (`ref`), the scale (`px` per light-year), how much birth gas is left (`gas`, 0 to 1),
 * an overall `fade`, the picked and hovered stars, and any supernova `flashes`. `box` is the free part of
 * the window: {cx, cy, U}. Fills v.sx, v.sy, v.sr with where each star was drawn.
 */
export function drawCluster(g, box, v) {
  const { cx, cy, U } = box, { stars, k } = v.cl, n = stars.length, px = v.px;
  g.save();
  g.globalAlpha = v.fade;
  if (v.gas > 0.01) {
    const R = U * 1.5;
    g.globalCompositeOperation = 'lighter';
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    // In its first million years or two the cluster is still buried in the glowing cloud. Then the middle clears
    // and the hole widens.
    const buried = 1 - clamp((Math.log10(v.age) - 6.05) / 0.5), Rs = R * (0.86 + 0.2 * (1 - v.gas));
    if (buried > 0.01) { g.globalAlpha = v.fade * v.gas * buried * 0.75; g.drawImage(gasTexture(true), cx - R * 0.9, cy - R * 0.9, 1.8 * R, 1.8 * R); }
    g.globalAlpha = v.fade * v.gas * (0.8 - 0.4 * buried);
    g.drawImage(gasTexture(false), cx - Rs, cy - Rs, 2 * Rs, 2 * Rs);
    g.globalAlpha = v.fade;
  }
  // Stars thin out and fade toward the edge of the drawing, so it has no outline.
  const lim = k.frame * 1.22;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const s = stars[i], L = v.L[i];
    const x = cx + s.x * px, y = cy + s.y * px;
    v.sx[i] = x; v.sy[i] = y; v.sr[i] = 0;
    if (!(L > 0)) continue;
    const d = Math.hypot(s.x, s.y) / lim;
    if (d > 1) continue;
    const rel = relOf(L, v.ref), r = Math.max(0.5, sizeOf(rel) * box.dot * k.dot), edge = clamp((1 - d) * 5);
    const a = clamp(1 + 0.17 * rel, 0.26, 1) * edge * k.glow, c = tint(v.T[i]);
    v.sr[i] = r;
    if (r > 1.5) {
      // A bright star spills light around itself.
      const halo = r * 3.4, gr = g.createRadialGradient(x, y, r * 0.6, x, y, halo);
      gr.addColorStop(0, rgba(c, 0.34 * a)); gr.addColorStop(0.4, rgba(c, 0.1 * a)); gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, halo, 0, TAU); g.fill();
    }
    if (r > 3.4) {
      // The brightest show the four thin spikes a telescope gives them. They taper to nothing.
      const len = r * 4.6, gs = g.createLinearGradient(x - len, 0, x + len, 0);
      gs.addColorStop(0, rgba(c, 0)); gs.addColorStop(0.5, rgba(c, 0.5 * a)); gs.addColorStop(1, rgba(c, 0));
      g.fillStyle = gs; g.fillRect(x - len, y - 0.5, 2 * len, 1);
      const gv = g.createLinearGradient(0, y - len, 0, y + len);
      gv.addColorStop(0, rgba(c, 0)); gv.addColorStop(0.5, rgba(c, 0.5 * a)); gv.addColorStop(1, rgba(c, 0));
      g.fillStyle = gv; g.fillRect(x - 0.5, y - len, 1, 2 * len);
    }
    g.fillStyle = rgba(c, a);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (r > 1.5) {
      // White-hot in the middle, its color at the rim.
      g.fillStyle = `rgba(255,255,255,${0.8 * a})`;
      g.beginPath(); g.arc(x, y, r * 0.58, 0, TAU); g.fill();
    }
  }
  // Supernovae: where a heavy star has just died, a hard point of light with four fine rays, and a thin shell
  // running outward as it fades.
  for (const f of v.flashes) {
    const t = f.t, x = cx + f.x * px, y = cy + f.y * px, a = (1 - t) ** 2 * f.strength, d = box.dot;
    const R = (4 + 9 * (1 - t)) * d;
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.22, `rgba(225,236,255,${0.7 * a})`); gr.addColorStop(1, 'rgba(170,200,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    const len = 34 * d * (1 - t) * Math.sqrt(f.strength);
    g.lineWidth = 1.1;
    for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ray = g.createLinearGradient(x, y, x + ux * len, y + uy * len);
      ray.addColorStop(0, `rgba(235,242,255,${0.9 * a})`); ray.addColorStop(1, 'rgba(200,220,255,0)');
      g.strokeStyle = ray; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * len, y + uy * len); g.stroke();
    }
    g.strokeStyle = `rgba(190,215,255,${0.55 * a})`; g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, (5 + 44 * Math.sqrt(t)) * d, 0, TAU); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  const mark = (i, color, w) => { if (i >= 0 && v.L[i] > 0 && v.sr[i] > 0) ring(g, v.sx[i], v.sy[i], Math.max(v.sr[i] + 5, 8), color, w); };
  if (v.hover !== v.sel) mark(v.hover, 'rgba(239,232,216,.75)', 1);
  mark(v.sel, GOLD, 1.6);
  g.restore();
  ruler(g, cx, cy + U + 16, px, U * 0.8);
}

// ---------- the diagram ----------

const AX = { tMax: 4.7, tMin: 3.35, lMin: -5.4, lMax: 6.4 };
const CLASSES = [['O', 38000], ['B', 17000], ['A', 8700], ['F', 6700], ['G', 5600], ['K', 4400], ['M', 3000]];

/** The plot's place inside a canvas w by h, and the two functions that put a star on it. */
export function hrFrame(w, h) {
  const x0 = 46, x1 = w - 8, y0 = 8, y1 = h - 38;
  const hx = (T) => x0 + clamp((AX.tMax - Math.log10(T)) / (AX.tMax - AX.tMin)) * (x1 - x0);
  const hy = (L) => y1 - clamp((Math.log10(L) - AX.lMin) / (AX.lMax - AX.lMin)) * (y1 - y0);
  // The same without the clamp, for a path that runs off the plot and comes back.
  const ux = (T) => x0 + ((AX.tMax - Math.log10(T)) / (AX.tMax - AX.tMin)) * (x1 - x0);
  const uy = (L) => y1 - ((Math.log10(L) - AX.lMin) / (AX.lMax - AX.lMin)) * (y1 - y0);
  return { x0, x1, y0, y1, hx, hy, ux, uy };
}

const MASSES = Array.from({ length: 60 }, (_, i) => 0.08 * Math.pow(120 / 0.08, i / 59));
function line(g, f, pts, free = false) {
  g.beginPath();
  pts.forEach(([T, L], i) => { const x = free ? f.ux(T) : f.hx(T), y = free ? f.uy(L) : f.hy(L); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
}
const tx = (g, text, x, y, color = FAINT, size = 10, align = 'left', weight = 400) => {
  g.font = font(size, weight); g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y);
};

/**
 * The diagram, drawn on a canvas w by h. `v` is the same view as for the picture, plus the turnoff (`to`),
 * the path of the picked star (`track`, with `age` to split past from future) and `wide` (false on a phone).
 * Fills v.hxs and v.hys with where each star was drawn.
 */
export function drawHR(g, w, h, v) {
  const f = hrFrame(w, h), { x0, x1, y0, y1, hx, hy } = f, { stars } = v.cl, n = stars.length;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(3,4,10,.35)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = 'rgba(190,205,240,.07)'; g.lineWidth = 1;
  const lums = [[1e-4, '0.0001'], [0.01, '0.01'], [1, '1'], [100, '100'], [1e4, '10,000'], [1e6, '1 million']];
  const temps = [[30000, '30,000'], [10000, '10,000'], [5000, '5,000'], [3000, '3,000 K']];
  for (const [L, t] of lums) {
    g.beginPath(); g.moveTo(x0, Math.round(hy(L)) + 0.5); g.lineTo(x1, Math.round(hy(L)) + 0.5); g.stroke();
    tx(g, t, x0 - 5, hy(L) + 3.5, FAINT, 10, 'right');
  }
  for (const [T, t] of temps) {
    g.beginPath(); g.moveTo(Math.round(hx(T)) + 0.5, y0); g.lineTo(Math.round(hx(T)) + 0.5, y1); g.stroke();
    tx(g, t, hx(T), y1 + 20, FAINT, 10, 'center');
  }
  // The color a surface of each temperature has, as a strip along the bottom.
  const bar = g.createLinearGradient(x0, 0, x1, 0);
  for (const T of [50000, 30000, 15000, 10000, 7500, 6000, 5000, 4000, 3000, 2240]) bar.addColorStop((hx(T) - x0) / (x1 - x0), blackbodyCss(T));
  g.fillStyle = bar; g.fillRect(x0, y1 + 2, x1 - x0, 5);
  tx(g, '← hotter surface', x0, y1 + 34, DIM, 10.5);
  tx(g, 'cooler →', x1, y1 + 34, DIM, 10.5, 'right');
  g.save(); g.translate(11, (y0 + y1) / 2); g.rotate(-Math.PI / 2); tx(g, 'brightness, Sun = 1', 0, 0, DIM, 10.5, 'center'); g.restore();
  // The spectral classes, along the top.
  for (const [c, T] of CLASSES) tx(g, c, hx(T), y0 + 13, blackbodyCss(T), 10.5, 'center', 600);
  g.strokeStyle = 'rgba(190,205,240,.16)'; g.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);

  g.save();
  g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  // Where stars of this cluster's makeup sit while they fuse hydrogen: the main sequence, as a soft band.
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(190,205,240,.1)'; g.lineWidth = 11;
  line(g, f, MASSES.map((m) => zams(m, v.cl.z).map((q, i) => (i ? q * 1.5 : q)))); g.stroke();
  if (v.cl.z > 0.05) {
    // For comparison, the main sequence of stars with the Sun's makeup.
    g.strokeStyle = 'rgba(239,232,216,.38)'; g.lineWidth = 1; g.setLineDash([3, 4]);
    line(g, f, MASSES.map((m) => zams(m, 0).map((q, i) => (i ? q * 1.5 : q)))); g.stroke(); g.setLineDash([]);
  }
  // Names for the regions.
  const it = (text, T, L, rot = 0, a = 1) => { g.save(); g.translate(hx(T), hy(L)); g.rotate(rot); g.font = `italic ${font(10)}`; g.fillStyle = `rgba(139,149,179,${a})`; g.textAlign = 'center'; g.fillText(text, 0, 0); g.restore(); };
    const [ta, la] = zams(3, v.cl.z), [tb, lb] = zams(9, v.cl.z), [tm, lm] = zams(5.2, v.cl.z);
  it('main sequence', tm * 1.6, lm * 1.5, Math.atan2(hy(la) - hy(lb), hx(ta) - hx(tb)));
  it('giants', 2780, 260);
  it('supergiants', 5200, 9e4);
  it('white dwarfs', 21000, 0.0009, Math.atan2(hy(0.0008) - hy(0.012), hx(8000) - hx(15000)));
  if (v.cl.z > 0.6 && v.age > 2e9) it('horizontal branch', 21000, 9);

  // The picked star's whole life: where it has been, and where it is going.
  if (v.track && v.track.length > 1) {
    const past = v.track.filter((p) => p[2] <= v.age), future = v.track.filter((p) => p[2] >= v.age);
    g.lineWidth = 1; g.strokeStyle = 'rgba(143,160,198,.75)'; g.setLineDash([2, 3]);
    if (future.length > 1) { line(g, f, future, true); g.stroke(); }
    g.setLineDash([]); g.strokeStyle = 'rgba(255,198,92,.85)'; g.lineWidth = 1.4;
    if (past.length > 1) { line(g, f, past, true); g.stroke(); }
  }

  // The turnoff: a line at its brightness, running off to the left where the diagram is empty.
  if (v.to) {
    const x = hx(v.to.T), y = hy(v.to.L);
    g.strokeStyle = 'rgba(255,198,92,.55)'; g.lineWidth = 1; g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(x0 + 9, y); g.lineTo(x - 6, y); g.stroke(); g.setLineDash([]);
  }

  // The stars.
  const big = v.wide ? 1 : 0.85;
  for (let i = 0; i < n; i++) {
    const L = v.L[i];
    if (!(L > 0)) { v.hxs[i] = -99; v.hys[i] = -99; continue; }
    // A white dwarf that has faded below the bottom of the chart is left off it.
    if (Math.log10(L) < AX.lMin) { v.hxs[i] = -99; v.hys[i] = -99; continue; }
    const T = v.T[i], x = hx(T), y = hy(L);
    v.hxs[i] = x; v.hys[i] = y;
    const c = tint(T), giant = v.ph[i] >= 2 && v.ph[i] <= 5;
    if (Math.log10(T) > AX.tMax) {
      // Hotter than the chart goes: an arrowhead on its left edge.
      g.fillStyle = rgba(c, 0.85);
      g.beginPath(); g.moveTo(x0 + 0.5, y); g.lineTo(x0 + 6, y - 2.7); g.lineTo(x0 + 6, y + 2.7); g.closePath(); g.fill();
      v.hxs[i] = x0 + 3;
      continue;
    }
    g.fillStyle = rgba(c, giant ? 0.95 : 0.72);
    g.beginPath(); g.arc(x, y, (giant ? 2.1 : 1.35) * big, 0, TAU); g.fill();
  }
  g.restore();

  if (v.to) {
    // Its label sits in the gap below and to the left of the main sequence, which is always empty. For a young
    // cluster, whose turnoff is near the top left corner, the label hangs lower, clear of the main sequence.
    const x = hx(v.to.T), y = hy(v.to.L);
    ring(g, x, y, 5, GOLD, 1.2);
    g.font = font(11, 500);
    const tw = g.measureText(v.to.text).width, xl = x0 + 9, edgeT = Math.pow(10, AX.tMax - ((xl + tw + 12 - x0) / (x1 - x0)) * (AX.tMax - AX.tMin));
    const above = MASSES.map((m) => zams(m, v.cl.z)).find(([T]) => T >= edgeT) || [0, 1e-6];
    const ty = Math.max(y + 15, hy(above[1] * 2.6) + 27);
    if (ty > y + 16) { g.strokeStyle = 'rgba(255,198,92,.55)'; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(xl + 0.5, y); g.lineTo(xl + 0.5, ty - 12); g.stroke(); g.setLineDash([]); }
    g.shadowColor = 'rgba(3,4,10,.95)'; g.shadowBlur = 4;
    tx(g, v.to.text, xl + (ty > y + 16 ? 5 : 0), ty, GOLD, 11, 'left', 500);
    g.shadowBlur = 0;
  }
  const mark = (i, color, wd) => { if (i >= 0 && v.L[i] > 0) ring(g, v.hxs[i], v.hys[i], 6.5, color, wd); };
  if (v.hover !== v.sel) mark(v.hover, 'rgba(239,232,216,.8)', 1);
  mark(v.sel, GOLD, 1.6);
}
