// Draws one galaxy of any class, and the tuning fork it sits on.
//
// The galaxy is three layers of points in three.js (a soft one for the smooth light, a sharp one for grain and
// single bright stars, and dust that only darkens), using the Milky Way page's point shader. Every point keeps
// the same handful of random numbers for good; `fill` turns them into a place and a color from the recipe, so
// when the recipe changes a little each point moves a little, and one class melts into the next.

import * as THREE from 'three';
import { BONE, DIM, FAINT, GOLD, font } from '../compare/common.js';
import { layer } from '../galaxy/stage.js';
import { S_MAX } from './model.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const fract = (x) => x - Math.floor(x);
const mix = (a, b, t) => a + (b - a) * t;

// Fixed places for the things that make a galaxy lumpy: knots along the arms, and the clumps of an irregular.
const seedR = rng(41);
const KNOTS = Array.from({ length: 26 }, () => 0.16 + seedR() * 0.85);
const CLUMPS = Array.from({ length: 16 }, (_, i) => {
  const a = seedR() * TAU, d = i < 4 ? 0.14 + i * 0.1 : 0.1 + seedR() * 0.5;
  return [Math.cos(a) * d * 1.3 + 0.05, Math.sin(a) * d * 0.75, 0.035 + seedR() * seedR() * 0.14];
});

const OLD = [1, 0.8, 0.56], OLD_DISK = [1, 0.87, 0.7], BLUE = [0.6, 0.73, 1], PINK = [1, 0.42, 0.58], WHITE = [0.86, 0.9, 1];

function make(n, seed, opts) {
  const r = rng(seed), rand = new Float32Array(n * 8);
  for (let i = 0; i < rand.length; i++) rand[i] = r();
  const L = layer(Array.from({ length: n }, () => [0, 0, 0, [0, 0, 0], 1, 0]), opts);
  return { ...L, n, rand };
}

/**
 * Place every point of a layer for this recipe. `kind`: 'soft' (wide faint dabs), 'sharp' (small bright dots)
 * or 'dust'.
 */
function fill(L, rec, kind) {
  const g = L.mesh.geometry, pos = g.attributes.position.array, col = g.attributes.color.array, size = g.attributes.aSize.array, alpha = g.attributes.aAlpha.array;
  const h = rec.diskSize, tanp = Math.tan(rec.pitch * RAD), barLen = h * 1.55, rin = mix(0.05, barLen, rec.bar);
  const soft = kind === 'soft', dust = kind === 'dust';
  for (let i = 0; i < L.n; i++) {
    const o = i * 8, r0 = L.rand[o], r1 = L.rand[o + 1], r2 = L.rand[o + 2], r3 = L.rand[o + 3], r4 = L.rand[o + 4], r5 = L.rand[o + 5], r6 = L.rand[o + 6], r7 = L.rand[o + 7];
    const e1 = fract(r0 * 97.31), e2 = fract(r1 * 61.73), e3 = fract(r2 * 43.17);
    const g1 = (r5 + r6 + r7 - 1.5) * 2, g2 = (e1 + e2 + r3 - 1.5) * 2;
    let x, y, z, c, sz, al;
    if (!dust && r0 < rec.ball) {
      // The ball of old stars: crowded toward the middle, flattened along one axis.
      const sq = Math.sqrt(r2 * 0.7), rad = rec.ballSize * sq / (1 - sq), ct = r3 * 2 - 1, st = Math.sqrt(1 - ct * ct), ph = r4 * TAU;
      x = rad * st * Math.cos(ph); y = rad * st * Math.sin(ph); z = rad * ct * rec.q;
      c = OLD;
      // An elliptical is all ball, so each dot carries less; the outermost fade, so the ball has no edge.
      const share = (1 - r2 * r2 * r2) / (0.55 + rec.ball * 1.6);
      sz = soft ? 0.1 + rad * 0.22 : 0.011; al = (soft ? 0.013 : 0.3) * share;
    } else {
      const young = !dust && r1 < rec.young, inBar = !dust && !young && r1 > 1 - 0.3 * rec.bar;
      let R = h * (-Math.log(1 - 0.985 * r2) - Math.log(1 - 0.985 * r3));
      // The disk has no rim: its outermost points fade out.
      const edge = Math.min(1, Math.max(0, (6.4 - R / h) / 2.4));
      let th = r4 * TAU, zz = g2 * rec.thick;
      c = OLD_DISK; sz = soft ? 0.1 : 0.01; al = soft ? 0.018 : 0.22;
      if (inBar) {
        const t = e2 * 2 - 1;
        // Crowded toward the middle and fading toward its ends, so the bar has no hard outline.
        x = Math.sign(t) * Math.pow(Math.abs(t), 1.15) * barLen * 1.1; y = g1 * 0.05 * (1.3 - Math.abs(t) * 0.6); z = g2 * 0.035;
        c = OLD; al *= 1.15 * (1 - 0.75 * Math.abs(t) ** 3);
      } else {
        const arm = dust ? e1 < rec.arms : young ? e1 < 0.3 + 0.7 * rec.arms : e1 < rec.arms * 0.35;
        if (young || dust) R = rin * 0.9 + R * 0.92;
        // Nearly half the young stars gather in knots strung along the arms.
        const knot = young && arm && e3 < 0.3;
        if (knot) R = Math.max(rin, KNOTS[Math.floor(e2 * KNOTS.length)] * h * 4.6);
        if (arm) {
          th = Math.log(Math.max(R, rin) / rin) / tanp + (r6 < 0.5 ? 0 : Math.PI) + (r7 < rec.more * 0.45 ? Math.PI / 2 : 0);
          // Late spirals are patchy: each arm is cut into stretches, and each stretch is turned a little out of line.
          if (rec.more > 0) th += (fract(Math.sin(Math.floor(R / (h * 0.8)) * 12.9898 + Math.floor(r6 * 2) * 78.233 + Math.floor(r7 * 4) * 37.719) * 43758.5453) - 0.5) * 0.75 * rec.more;
          // Spread across the arm, not along it. Dust lies along the arm's inside edge.
          const wide = dust ? 0.03 : knot ? 0 : young ? 0.022 + 0.04 * rec.more + 0.03 * R : 0.06 + 0.03 * R;
          R = Math.max(0.01, R + g1 * wide - (dust ? 0.035 : 0));
        }
        x = R * Math.cos(th); y = R * Math.sin(th); z = young || dust ? zz * 0.35 : zz;
        if (knot) { const kr = 0.02 + 0.035 * fract(e2 * 13.7); x += g1 * kr; y += (r5 + r4 + e1 - 1.5) * 2 * kr; }
        if (young) {
          const pink = e3 > 0.93 - 0.07 * rec.lumpy;
          c = pink ? PINK : e3 > 0.6 ? WHITE : BLUE;
          sz = soft ? (pink ? 0.03 : 0.06) : pink ? 0.016 : 0.011; al = soft ? (pink ? 0.07 : 0.03) : pink ? 0.55 : 0.34;
        }
        // A late spiral has no yellow middle: its old stars thin out toward the center.
        if (!young && !dust && R < h) al *= 1 - 0.6 * rec.more * (1 - R / h);
        if (dust) { sz = 0.045 + e3 * 0.04; al = (arm ? 0.11 : 0.05) * rec.dust * Math.exp(-R / (h * 3.2)); }
      }
      if (rec.lumpy > 0) {
        // Toward the irregulars the pattern breaks up: each point drifts to one of a few clumps.
        // Old stars keep to a few wide patches; young ones gather in many small ones, and some stay loose.
        const k = CLUMPS[Math.floor(e2 * (young || dust ? CLUMPS.length : 4))], loose = fract(e1 * 7.7) < 0.3;
        const t = rec.lumpy * (young || dust ? (loose ? 0.45 : 0.95) : 0.7), wide = young ? (loose ? 2.2 : 0.9) : 3.8, g3 = (r5 + r4 + e3 - 1.5) * 2;
        x = mix(x, k[0] + (g1 * 1.3 + g3 * 0.5) * k[2] * wide, t); y = mix(y, k[1] + g3 * k[2] * wide * 0.8, t);
        al *= 1 - (young ? (!soft && !loose ? 0.45 : 0.6) : 0.78) * rec.lumpy;
      }
      al *= rec.disk * edge;
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    size[i] = sz; alpha[i] = al;
  }
  for (const k of ['position', 'color', 'aSize', 'aAlpha']) g.attributes[k].needsUpdate = true;
}

export function buildGalaxy() {
  const group = new THREE.Group();
  const layers = {
    soft: make(46000, 7, { min: 1.2, max: 90, solo: 0 }),
    dust: make(11000, 19, { dust: true, min: 1.2, max: 70, solo: 0 }),
    sharp: make(52000, 11, { min: 1.1, max: 3.4, solo: 1.4 }),
  };
  for (const k of ['soft', 'dust', 'sharp']) group.add(layers[k].mesh);
  return { group, layers, set(rec) { for (const k of ['soft', 'dust', 'sharp']) fill(layers[k], rec, k); } };
}

// ---------- the ruler and the Milky Way's ring ----------

const tx = (g, text, x, y, color, size = 12, align = 'center', weight = 400, italic = false) => {
  g.font = `${italic ? 'italic ' : ''}${font(size, weight)}`; g.textAlign = align;
  g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(3,4,10,.72)'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};

/** `v`: box {cx, cy, U, bottom}, pxPerLy (0 when no real galaxy is chosen), ring (light-years, or 0), fit (the
 * widest ring that stays in the free space, pixels), top (the free space's top). */
export function drawOverlay(g, v) {
  if (!v.pxPerLy) return;
  const { cx, cy, U, bottom } = v.box;
  if (v.ring) {
    const r = v.ring / 2 * v.pxPerLy;
    if (r <= v.fit + 1 && r > 12) {
      g.strokeStyle = 'rgba(255,198,92,.5)'; g.lineWidth = 1; g.setLineDash([3, 5]);
      g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.setLineDash([]);
      tx(g, 'the Milky Way’s disk, at this scale', cx, Math.max(cy - r - 8, v.top + 12), 'rgba(255,198,92,.9)', 11.5, 'center', 400, true);
    }
  }
  const want = Math.min(220, U * 0.9) / v.pxPerLy, e = 10 ** Math.floor(Math.log10(want)), m = want / e;
  const len = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = len * v.pxPerLy;
  const x0 = Math.round(cx - px / 2) + 0.5, x1 = Math.round(cx + px / 2) + 0.5, yy = Math.round(bottom) + 0.5;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(x0, yy - 6); g.lineTo(x0, yy); g.lineTo(x1, yy); g.lineTo(x1, yy - 6); g.stroke();
  tx(g, `${len.toLocaleString('en-US')} light-years`, cx, bottom + 17, BONE, 12.5, 'center', 500);
}

// ---------- the tuning fork ----------

const PRONG = 0.25;
/** Where slider position s with bar strength bar sits on the fork, as fractions of its width and height. */
export function forkAt(s, bar) {
  const d = (bar * 2 - 1) * PRONG, ease = (t) => t * t * (3 - 2 * t);
  if (s <= 7) return [mix(0.05, 0.4, s / 7), 0.5];
  if (s <= 8) return [mix(0.4, 0.5, s - 7), 0.5];
  if (s <= 9) return [mix(0.5, 0.62, s - 8), 0.5 + d * ease(s - 8)];
  if (s <= 12) return [mix(0.62, 0.84, (s - 9) / 3), 0.5 + d];
  return [mix(0.84, 0.93, s - 12), 0.5 + d * (1 - ease(s - 12))];
}
/** The slider position and bar nearest a point on the fork. */
export function forkHit(fx, fy) {
  let best = null, score = 1e9;
  for (const bar of [0, 0.5, 1]) for (let s = 0; s <= S_MAX + 0.001; s += 0.1) {
    const [x, y] = forkAt(s, bar), d = (x - fx) ** 2 * 4 + (y - fy) ** 2;
    if (d < score - 1e-9) { score = d; best = { s: Math.round(s * 10) / 10, bar }; }
  }
  return best;
}

function glyph(g, x, y, s, bar, color) {
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.1; g.lineCap = 'round';
  if (s <= 7) { g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y, 8, 8 * (1 - s / 10), 0, 0, TAU); g.fill(); g.globalAlpha = 1; return; }
  if (s < 8.5) {
    g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y, 5, 3.6, 0, 0, TAU); g.fill();
    g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x, y, 10, 1.5, 0, 0, TAU); g.fill(); g.globalAlpha = 1; return;
  }
  if (s > 12.5) {
    g.globalAlpha = 0.8;
    for (const [dx, dy, r] of [[-4, -1, 2.6], [2, 2, 3], [4, -3, 1.6], [-1, 4, 1.4], [-6, 3, 1.2], [6, 3, 1]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill(); }
    g.globalAlpha = 1; return;
  }
  const t = (s - 9) / 3, bulge = mix(3.6, 1.2, t), tanp = Math.tan(mix(11, 30, t) * RAD), rin = bar ? 4.2 : bulge * 0.9;
  g.beginPath(); g.arc(x, y, bulge, 0, TAU); g.fill();
  if (bar) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - rin, y); g.lineTo(x + rin, y); g.stroke(); g.lineWidth = 1.1; }
  for (const k of [0, Math.PI]) {
    g.beginPath();
    for (let R = rin; R <= 10; R += 0.4) { const th = Math.log(R / rin) / tanp + k; const px = x + R * Math.cos(th), py = y + R * Math.sin(th) * 0.8; if (R === rin) g.moveTo(px, py); else g.lineTo(px, py); }
    g.stroke();
  }
}

const MARKS = [[0, 0, 'E0'], [3, 0, 'E3'], [5, 0, 'E5'], [7, 0, 'E7'], [8, 0.5, 'S0'],
  [9, 0, 'Sa'], [10, 0, 'Sb'], [11, 0, 'Sc'], [12, 0, 'Sd'], [9, 1, 'SBa'], [10, 1, 'SBb'], [11, 1, 'SBc'], [12, 1, 'SBd'], [13, 0.5, 'Irr']];

export function drawFork(g, w, h, s, bar) {
  g.clearRect(0, 0, w, h);
  const P = (ss, b) => { const [x, y] = forkAt(ss, b); return [x * w, y * h]; };
  g.strokeStyle = 'rgba(190,205,240,.2)'; g.lineWidth = 1; g.setLineDash([]);
  // The faint middle line is the weak bar, between the two prongs.
  for (const b of [0, 1, 0.5]) { g.strokeStyle = b === 0.5 ? 'rgba(190,205,240,.1)' : 'rgba(190,205,240,.2)'; g.beginPath(); for (let ss = 0; ss <= S_MAX + 0.001; ss += 0.1) { const [x, y] = P(ss, b); if (!ss) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
  for (const [ss, b, name] of MARKS) {
    const [x, y] = P(ss, b), up = b === 0 && ss >= 9;
    glyph(g, x, y, ss, b === 1, 'rgba(214,222,240,.9)');
    g.font = font(10); g.textAlign = 'center'; g.fillStyle = FAINT;
    g.fillText(name, x, up ? y - 15 : y + 22);
  }
  g.font = `italic ${font(10.5)}`; g.fillStyle = DIM; g.textAlign = 'center';
  g.fillText('ellipticals', w * 0.22, h * 0.5 + 42);
  g.fillText('spirals', w * 0.74, h * (0.5 - PRONG) - 29);
  g.fillText('barred spirals', w * 0.74, h * (0.5 + PRONG) + 36);
  // Where the slider is.
  const [mx, my] = P(s, bar);
  g.strokeStyle = GOLD; g.lineWidth = 1.6; g.beginPath(); g.arc(mx, my, 13.5, 0, TAU); g.stroke();
}
