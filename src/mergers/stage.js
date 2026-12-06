// The mergers page's drawing: the two galaxies' stars as points in the sky's renderer, the ruler, and the chart.

import { BONE, DIM, FAINT, GOLD, font } from '../compare/common.js';
import { layer } from '../galaxy/stage.js';
import { FRAMES, FRAME_T, T_END, MYR, LY, clamp } from './model.js';
import { Q, diskLight } from './sim.js';

const TAU = Math.PI * 2;
// Each computed star is drawn as three dots a little apart, which fills the disks out without tripling the work.
const SUB = 3;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const WARM = [1, 0.84, 0.62], BLUE = [0.66, 0.79, 1], OLD = [1, 0.74, 0.5];
export const WHOSE = [[1, 0.74, 0.4], [0.45, 0.76, 1]];

/** The picture: build once for the most stars it will ever hold. */
export function buildPair(nMax) {
  const blank = (n) => Array.from({ length: n }, () => [0, 0, 0, [1, 1, 1], 0.01, 0]);
  const layers = {
    soft: layer(blank(nMax), { min: 1.2, max: 80, solo: 0 }),
    sharp: layer(blank(nMax * SUB), { min: 1.1, max: 3.2, solo: 1.4 }),
    // The two bright middles: a hard core and a glow each.
    cores: layer(blank(4), { min: 1.5, max: 400, solo: 1 }),
  };
  const r = rng(5), jit = new Float32Array(nMax * SUB * 3), rnd = new Float32Array(nMax * SUB), base = new Float32Array(nMax * SUB), size = new Float32Array(nMax * SUB), baseF = new Float32Array(nMax), sizeF = new Float32Array(nMax), light = new Float32Array(nMax), farOf = new Float32Array(nMax), cell = new Int32Array(nMax);
  const BINS = 64, hist = new Float32Array(BINS);
  for (let i = 0; i < nMax * SUB; i++) {
    const sub = i % SUB;
    for (let c = 0; c < 3; c++) jit[i * 3 + c] = sub ? (r() + r() + r() - 1.5) * 0.045 : 0;
    rnd[i] = r();
  }
  let n = 0;

  /** Colors, sizes and brightness for a run. mode: 'seen' or 'whose'. aged: 0..1, how far the stars have yellowed. */
  function paint(sim, mode, aged) {
    n = Math.min(sim.n, nMax);
    const S = layers.sharp.mesh.geometry.attributes, F = layers.soft.mesh.geometry.attributes;
    // Fewer stars are each drawn brighter, so a rough run and a full one look alike.
    const few = Math.sqrt(9000 / n);
    for (let p = 0; p < n; p++) {
      const g = sim.owner[p], disk = sim.galaxies[g].disk, d = sim.start[p];
      let c = mode === 'whose' ? WHOSE[g] : mix3(mix3(WARM, BLUE, smooth(0.12, 0.5, d)), OLD, aged);
      // The middle of a disk is crowded and bright; its edge is faint.
      const lum = 1.5 * diskLight(d);
      for (let s = 0; s < SUB; s++) {
        const i = p * SUB + s, k = rnd[i];
        S.color.setXYZ(i, c[0], c[1], c[2]);
        size[i] = (0.011 + 0.02 * k * k * k) * (0.6 + 0.4 * disk);
        base[i] = (0.1 + 0.26 * k) * lum * Math.min(2.2, few);
      }
      F.color.setXYZ(p, c[0], c[1], c[2]); light[p] = diskLight(d);
      sizeF[p] = (0.26 + 0.26 * rnd[p * SUB]) * disk * (few > 2 ? 1.5 : 1);   // wider in the quick run, whose dabs are few
      baseF[p] = 0.009 * lum * few * few * (0.5 + 0.5 * disk);
    }
    S.color.needsUpdate = true; F.color.needsUpdate = true;
    layers.sharp.mesh.geometry.setDrawRange(0, n * SUB);
    layers.soft.mesh.geometry.setDrawRange(0, n);
  }

  /**
   * Put every star where it is at time t, between stored frames (a smooth curve through four of them, so the
   * fast inner orbits stay round). Returns the two centers and the share of stars outside both disks.
   */
  function place(sim, t, burst = 0) {
    const ft = clamp(t / FRAME_T, 0, FRAMES - 1), i1 = Math.min(FRAMES - 2, Math.floor(ft)), u = ft - i1;
    const i0 = Math.max(0, i1 - 1), i2 = i1 + 1, i3 = Math.min(FRAMES - 1, i1 + 2), N = sim.n * 3;
    const w0 = (-u + 2 * u * u - u * u * u) / 2, w1 = (2 - 5 * u * u + 3 * u * u * u) / 2, w2 = (u + 4 * u * u - 3 * u * u * u) / 2, w3 = (u * u * u - u * u) / 2;
    const P = sim.pos, S = layers.sharp.mesh.geometry.attributes.position, F = layers.soft.mesh.geometry.attributes.position;
    const sa = S.array, fa = F.array;
    const cen = (c) => [c[i1 * 2] + (c[i2 * 2] - c[i1 * 2]) * u, c[i1 * 2 + 1] + (c[i2 * 2 + 1] - c[i1 * 2 + 1]) * u];
    const a = cen(sim.c1), b = cen(sim.c2), da1 = sim.galaxies[0].disk ** 2, db1 = sim.galaxies[1].disk ** 2;
    let out = 0, all = 0; hist.fill(0);
    for (let p = 0; p < n; p++) {
      const k = p * 3;
      const x = (w0 * P[i0 * N + k] + w1 * P[i1 * N + k] + w2 * P[i2 * N + k] + w3 * P[i3 * N + k]) / Q;
      const y = (w0 * P[i0 * N + k + 1] + w1 * P[i1 * N + k + 1] + w2 * P[i2 * N + k + 1] + w3 * P[i3 * N + k + 1]) / Q;
      const z = (w0 * P[i0 * N + k + 2] + w1 * P[i1 * N + k + 2] + w2 * P[i2 * N + k + 2] + w3 * P[i3 * N + k + 2]) / Q;
      fa[k] = x; fa[k + 1] = y; fa[k + 2] = z;
      const disk = sim.galaxies[sim.owner[p]].disk;
      // Distance from the nearer middle, in that galaxy's disk radii: 1 is the edge of an undisturbed disk.
      const da = ((x - a[0]) ** 2 + (y - a[1]) ** 2 + z * z) / da1, db = ((x - b[0]) ** 2 + (y - b[1]) ** 2 + z * z) / db1;
      const far = farOf[p] = smooth(1.1, 2.3, Math.sqrt(sim.owner[p] ? db : da)), loose = disk * (1 + 1.5 * far);
      const w = light[p]; all += w; hist[Math.min(BINS - 1, Math.floor(Math.sqrt(x * x + y * y + z * z) * 4))] += w;
      for (let s = 0; s < SUB; s++) {
        const i = p * SUB + s, j = i * 3;
        sa[j] = x + jit[j] * loose; sa[j + 1] = y + jit[j + 1] * loose; sa[j + 2] = z + jit[j + 2] * loose * 0.5;
      }
      if (da > 2.25 && db > 2.25) out += w;
    }
    S.needsUpdate = true; F.needsUpdate = true;

    // The middles: brighter and bluer while new stars are forming there.
    const C = layers.cores.mesh.geometry.attributes, hot = clamp(burst / 6), col = mix3([1, 0.86, 0.66], [0.78, 0.88, 1], hot);
    [a, b].forEach((c, g) => {
      const m = sim.galaxies[g].disk;
      for (const [slot, size, alpha] of [[0, 0.04, 0.6], [1, 0.3, 0.1]]) {
        const i = g * 2 + slot;
        C.position.setXYZ(i, c[0], c[1], 0); C.color.setXYZ(i, col[0], col[1], col[2]);
        C.aSize.setX(i, size * m * (1 + 0.5 * hot)); C.aAlpha.setX(i, alpha * (0.5 + 0.5 * m) * (1 + 1.6 * hot));
      }
    });
    for (const k of ['position', 'color', 'aSize', 'aAlpha']) C[k].needsUpdate = true;
    // How far from the middle of the picture the stars reach: the distances that hold 90% and 96.5% of the light.
    let acc = 0, r90 = 0, r98 = 0;
    for (let i = 0; i < BINS; i++) { acc += hist[i]; if (!r90 && acc >= 0.9 * all) r90 = (i + 1) / 4; if (!r98 && acc >= 0.965 * all) { r98 = (i + 1) / 4; break; } }
    return { a, b, flung: all ? out / all : 0, r90, r98 };
  }

  /**
   * Set every star's brightness for the view: right and up are the camera's directions, px the pixels per unit.
   * The light falling in each 8-pixel square is added up first, and a star in a crowded square is turned down
   * (by (1 + light / EXPOSE) to the power -0.75, so the middle still ends up the brightest), the way a photograph is stretched to show faint outskirts without burning out
   * the middle. So a disk seen edge-on or drawn small does not go white, and a star alone in a tail keeps its
   * full brightness. tails (0..1) is how much a star far from its own galaxy is also brightened and enlarged:
   * turned down for a settled remnant, whose far stars are faint outskirts.
   */
  const GRID = 160, grid = new Float32Array(GRID * GRID), EXPOSE = 40;
  function expose(right, up, px, tails = 1) {
    grid.fill(0);
    const fa = layers.soft.mesh.geometry.attributes.position.array, k = px / 8, share = 9000 / Math.max(1, n), glow = Math.min(1, 1500 / Math.max(1, n));
    const SA = layers.sharp.mesh.geometry.attributes, FA = layers.soft.mesh.geometry.attributes;
    const aa = SA.aAlpha.array, as = SA.aSize.array, fal = FA.aAlpha.array, fs = FA.aSize.array;
    for (let p = 0; p < n; p++) {
      const x = fa[p * 3], y = fa[p * 3 + 1], z = fa[p * 3 + 2];
      const u = Math.floor((x * right[0] + y * right[1] + z * right[2]) * k) + GRID / 2, v = Math.floor((x * up[0] + y * up[1] + z * up[2]) * k) + GRID / 2;
      cell[p] = u < 0 || v < 0 || u >= GRID || v >= GRID ? -1 : v * GRID + u;
      if (cell[p] >= 0) grid[cell[p]] += light[p] * share;
    }
    for (let p = 0; p < n; p++) {
      const far = farOf[p] * tails, tone = (1 + (cell[p] < 0 ? 0 : grid[cell[p]]) / EXPOSE) ** -0.75;
      const gain = tone * (1 + 1.5 * far), wide = 1 + 0.5 * far;
      // The glow comes from about 1,500 of the stars, each that much stronger: thousands of fainter dabs each fell
      // below the smallest step of brightness the screen has, and added up to blotches.
      fal[p] = rnd[p * SUB + 1] > glow ? 0 : baseF[p] / glow * tone * (1 - 0.6 * far); fs[p] = sizeF[p];
      for (let s = 0; s < SUB; s++) { const i = p * SUB + s; aa[i] = base[i] * gain; as[i] = size[i] * wide; }
    }
    SA.aAlpha.needsUpdate = SA.aSize.needsUpdate = FA.aAlpha.needsUpdate = FA.aSize.needsUpdate = true;
  }

  return { layers, paint, place, expose, meshes: [layers.soft.mesh, layers.sharp.mesh, layers.cores.mesh] };
}

// ---------- on the 2D canvas over the picture ----------

const tx = (g, text, x, y, color, size = 12, align = 'center', weight = 400, italic = false) => {
  g.font = `${italic ? 'italic ' : ''}${font(size, weight)}`; g.textAlign = align;
  g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(3,4,10,.72)'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};

/** The ruler, and a name by each galaxy while they are still two. v: { box, pxPerUnit, marks: [[x, y, text, color]] }. */
export function drawOverlay(g, v) {
  const { cx, bottom, U } = v.box;
  const want = Math.min(220, U * 0.9) / v.pxPerUnit * LY, e = 10 ** Math.floor(Math.log10(want)), m = want / e;
  const len = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = len / LY * v.pxPerUnit;
  const x0 = Math.round(cx - px / 2) + 0.5, x1 = Math.round(cx + px / 2) + 0.5, yy = Math.round(bottom) + 0.5;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(x0, yy - 6); g.lineTo(x0, yy); g.lineTo(x1, yy); g.lineTo(x1, yy - 6); g.stroke();
  tx(g, `${len.toLocaleString('en-US')} light-years`, cx, bottom + 17, BONE, 12.5, 'center', 500);
  for (const [x, y, text, color] of v.marks ?? []) tx(g, text, x, y, color, 11.5, 'center', 400, true);
}

// ---------- the chart: how far apart, and new stars, against time ----------

const PAD = { l: 8, r: 8, t: 16, b: 20 };
export const chartTime = (fx) => clamp(fx) * T_END;
/** Fraction across the chart's plot for a pointer at x in a chart w wide. */
export const chartHit = (x, w) => clamp((x - PAD.l) / (w - PAD.l - PAD.r));

export function drawChart(g, w, h, sim, stars, t) {
  g.clearRect(0, 0, w, h);
  const x0 = PAD.l, x1 = w - PAD.r, yTop = PAD.t, yBot = h - PAD.b, mid = yTop + (yBot - yTop) * 0.6;
  const X = (time) => x0 + (x1 - x0) * time / T_END;
  // Separation, on a square-root scale so the close passes are not a flat line along the bottom.
  let top = 1; for (let f = 0; f < FRAMES; f++) top = Math.max(top, sim.sep[f]);
  const Y = (s) => mid - 4 - (mid - 4 - yTop) * Math.sqrt(s / top);
  g.lineWidth = 1; g.strokeStyle = 'rgba(190,205,240,.16)';
  g.beginPath(); g.moveTo(x0, mid + 0.5); g.lineTo(x1, mid + 0.5); g.moveTo(x0, yBot + 0.5); g.lineTo(x1, yBot + 0.5); g.stroke();
  // Each close pass, and the merger.
  g.setLineDash([2, 3]); g.strokeStyle = 'rgba(190,205,240,.28)';
  for (const p of sim.passes) { if (sim.merged >= 0 && p > sim.merged) continue; g.beginPath(); g.moveTo(X(p), yTop); g.lineTo(X(p), yBot); g.stroke(); }
  g.setLineDash([]);
  if (sim.merged >= 0) {
    g.fillStyle = 'rgba(255,198,92,.07)'; g.fillRect(X(sim.merged), yTop, x1 - X(sim.merged), yBot - yTop);
    g.font = font(10); g.fillStyle = DIM; g.textAlign = 'left';
    if (x1 - X(sim.merged) > 54) g.fillText('one galaxy', X(sim.merged) + 5, yTop + 10);
  }
  g.beginPath();
  for (let f = 0; f < FRAMES; f++) { const x = X(f * FRAME_T), y = Y(sim.sep[f]); if (f) g.lineTo(x, y); else g.moveTo(x, y); }
  g.strokeStyle = BONE; g.lineWidth = 1.4; g.stroke();
  // New stars: an illustration, so drawn softer.
  let peak = 2; for (let f = 0; f < FRAMES; f++) peak = Math.max(peak, stars[f]);
  const Ys = (v) => yBot - (yBot - mid - 6) * v / peak;
  g.beginPath(); g.moveTo(x0, yBot);
  for (let f = 0; f < FRAMES; f++) g.lineTo(X(f * FRAME_T), Ys(stars[f]));
  g.lineTo(x1, yBot); g.closePath();
  g.fillStyle = 'rgba(255,128,160,.22)'; g.fill();
  g.beginPath();
  for (let f = 0; f < FRAMES; f++) { const x = X(f * FRAME_T), y = Ys(stars[f]); if (f) g.lineTo(x, y); else g.moveTo(x, y); }
  g.strokeStyle = 'rgba(255,140,170,.9)'; g.lineWidth = 1.2; g.stroke();

  g.font = font(10); g.fillStyle = FAINT; g.textAlign = 'left';
  g.fillText('distance between the centers', x0 + 2, yTop - 5);
  g.fillStyle = 'rgba(255,160,185,.85)';
  g.fillText('new stars forming (illustration)', x0 + 2, mid + 12);
  // Time along the bottom, counted from first pass.
  const first = sim.passes[0] ?? 10;
  g.fillStyle = FAINT; g.textAlign = 'center';
  g.fillText('first pass', clamp(X(first), x0 + 24, x1 - 24), h - 6);
  for (let gy = 1; gy <= 3; gy++) { const x = X(first + gy * 1000 / MYR); if (x < x1 - 12) g.fillText(`+${gy} billion yr`, x, h - 6); }
  // Now.
  const xn = Math.round(X(t)) + 0.5;
  g.strokeStyle = GOLD; g.lineWidth = 1.4; g.beginPath(); g.moveTo(xn, yTop - 2); g.lineTo(xn, yBot + 3); g.stroke();
  const f = clamp(Math.round(t / FRAME_T), 0, FRAMES - 1);
  g.fillStyle = GOLD; g.beginPath(); g.arc(xn, Y(sim.sep[f]), 3.2, 0, TAU); g.fill();
}
