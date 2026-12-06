// Textures for the Type Ia page, each painted once, pixel by pixel, from layered noise (the way the
// nebulae page paints its clouds) and then only moved, turned, scaled and tinted while the page runs:
// the giant's boiling surface, the disk's streaks, the supernova's cloud and threads, and a soft dab
// for gas in motion. All of the fine structure is illustration.

import { blackbody } from '../scene/color.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const hash = (ix, iy, seed) => {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise, 0 to 1. `wrap` makes it repeat in x every `wrap` cells, for use around a circle. */
function noise(x, y, seed, wrap = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  let x0 = ix, x1 = ix + 1;
  if (wrap) { x0 = ((x0 % wrap) + wrap) % wrap; x1 = ((x1 % wrap) + wrap) % wrap; }
  const a = hash(x0, iy, seed), b = hash(x1, iy, seed), c = hash(x0, iy + 1, seed), d = hash(x1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
/** Noise at several scales added together. `ridged` turns it into thin bright threads. */
function fbm(x, y, octaves, seed, wrap = 0, ridged = false) {
  let sum = 0, amp = 0.5, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = noise(x, y, seed + o * 13, wrap);
    sum += amp * (ridged ? 1 - Math.abs(2 * n - 1) : n); total += amp;
    x *= 2; y *= 2; wrap *= 2; amp *= 0.5;
  }
  return sum / total;
}

/** An N by N canvas filled by `fill(put)`, where put(k, r, g, b, a) sets pixel k from values 0 to 1. */
function paint(N, fill) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(N, N), out = img.data;
  fill((k, r, g, b, a) => {
    const q = k * 4;
    out[q] = clamp(r) * 255; out[q + 1] = clamp(g) * 255; out[q + 2] = clamp(b) * 255; out[q + 3] = clamp(a) * 255;
  });
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** The black-body hue with its color deepened, so that cool gas reads as orange and hot gas as blue-white. */
export function heat(T, deep = 1.7) {
  return blackbody(T).map((v) => v ** deep);
}

// --- the giant ---

export const GIANT_SPAN = 0.58; // the texture covers this many separations each side of the giant's center

/**
 * A red giant seen as a disk: darker and redder toward its edge (we look through more of its cool outer gas
 * there), mottled by a few huge convection cells, with a thin fuzzy atmosphere. `out` is the outline of its
 * Roche lobe from the pairs page's model (distance from the center at evenly spaced angles, angle 0 toward the
 * white dwarf, with the gap between the two as 1), so a giant that fills its lobe is the lobe's own teardrop;
 * `round` draws it as a ball of the same girth instead. `variant` changes the cells.
 */
export function giantTexture(out, round, variant, N) {
  const n = out.length, side = out[Math.round(n / 4)];
  const edge = (th) => {
    if (round) return side;
    const a = (((th / TAU) % 1) + 1) % 1 * n, i = Math.floor(a), f = a - i;
    return lerp(out[i % n], out[(i + 1) % n], f);
  };
  return paint(N, (put) => {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = ((i + 0.5) / N * 2 - 1) * GIANT_SPAN, v = ((j + 0.5) / N * 2 - 1) * GIANT_SPAN;
        const r = Math.hypot(u, v), th = Math.atan2(v, u), R = edge(th), s = r / R;
        if (s > 1.4) continue;
        const mu = Math.sqrt(Math.max(0, 1 - s * s));
        // Noise is read on the ball, not the flat disk, so the cells crowd together toward the edge.
        const k = 2 / (1 + mu) / side, X = u * k, Y = v * k;
        const cells = fbm(X * 2.1 + variant * 17.3, Y * 2.1 + variant * 5.1, 4, 31 + variant * 7);
        const lanes = fbm(X * 6 + variant * 3.7, Y * 6, 3, 57 + variant * 7, 0, true);
        const limb = 0.3 + 0.7 * mu ** 0.75;
        // The point of the teardrop is its coolest, dimmest part.
        const tip = round ? 0 : smooth(0.72, 1, r / out[0]) * Math.max(0, Math.cos(th)) ** 6;
        const I = limb * (0.66 + 1.25 * (cells - 0.5) + 0.3 * (lanes - 0.6)) * (1 - 0.45 * tip);
        const hot = smooth(0.25, 0.95, I);
        const inside = smooth(1.0, 0.975, s);
        // The atmosphere: a thin red haze past the edge.
        const haze = s > 0.97 ? 0.42 * Math.exp(-Math.max(s - 1, 0) / 0.05) : 0;
        const R0 = lerp(0.8, 1, hot) * (0.35 + 0.75 * I), G0 = lerp(0.2, 0.68, hot) * (0.3 + 0.8 * I), B0 = lerp(0.07, 0.36, hot) * (0.25 + 0.85 * I);
        const a = Math.max(inside, haze);
        put(j * N + i, lerp(1, R0, inside), lerp(0.36, G0, inside), lerp(0.16, B0, inside), a);
      }
    }
  });
}

// --- the disk ---

export const DISK_IN = 0.1; // the disk's inner edge, with its outer edge as 1
const RINGS = 6;

/**
 * A disk of gas seen face-on, as a set of rings to be turned at different rates (the inner gas circles fastest).
 * Its color is the black-body hue of gas whose temperature rises inward as distance^-3/4, the standard thin
 * disk, from `Tout` at the rim. The streaks trail the way a disk turning by increasing angle would wind them.
 */
export function diskRings(Tout, N) {
  const W = 5;
  const alpha = new Float32Array(N * N), col = new Float32Array(N * N * 3), lr = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v), k = j * N + i;
      if (r > 1.02 || r < DISK_IN * 0.8) continue;
      const l = clamp(Math.log(r / DISK_IN) / Math.log(1 / DISK_IN));
      const aa = Math.atan2(v, u) / TAU + 0.5 + 0.4 * Math.log(r);
      const broad = fbm(aa * W, l * 4, 5, 301, W), fine = fbm(aa * W * 3, l * 13, 4, 317, W * 3, true);
      // A ragged rim, and a clean inner edge where the gas reaches the star.
      const edge = smooth(1, 0.8, r / (0.9 + 0.1 * broad)) * smooth(DISK_IN * 0.85, DISK_IN * 1.2, r);
      const bright = 0.2 + 0.8 * (1 - l) ** 1.4;
      alpha[k] = edge * clamp(bright * (0.3 + 1.0 * broad + 0.9 * fine * fine * fine));
      const c = heat(Tout * r ** -0.75);
      col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2];
      lr[k] = l;
    }
  }
  const rings = [];
  for (let q = 0; q < RINGS; q++) {
    const mid = q / (RINGS - 1);
    rings.push({
      // Kepler's rule: the time to go round grows as distance^3/2.
      rate: (DISK_IN ** (1 - mid)) ** -1.5,
      canvas: paint(N, (put) => {
        for (let k = 0; k < N * N; k++) {
          const w = Math.max(0, 1 - Math.abs(lr[k] - mid) * (RINGS - 1)) * alpha[k];
          if (w > 0.003) put(k, col[k * 3], col[k * 3 + 1], col[k * 3 + 2], w);
        }
      }),
    });
  }
  return rings;
}

// --- the supernova ---

export const BLAST_SPAN = 1.18;

/**
 * The exploding star's gas, as two white layers to be tinted and scaled: a clumpy cloud with a ragged edge, and
 * a lace of brighter threads that shows once the cloud thins. The gas flies apart in straight lines, each bit at
 * its own steady speed, so the pattern keeps its shape and only grows: one texture serves every moment.
 */
export function blastTextures(N) {
  const cloud = new Float32Array(N * N), threads = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) * BLAST_SPAN, v = ((j + 0.5) / N * 2 - 1) * BLAST_SPAN, r = Math.hypot(u, v), k = j * N + i;
      if (r > BLAST_SPAN) continue;
      const th = Math.atan2(v, u) / TAU + 0.5;
      const w1 = fbm(u * 2.2 + 3, v * 2.2, 3, 401) - 0.5, w2 = fbm(u * 2.2, v * 2.2 + 7, 3, 409) - 0.5;
      const uu = u + 0.24 * w1, vv = v + 0.24 * w2, rw = Math.hypot(uu, vv);
      const rim = 0.8 + 0.3 * fbm(th * 9, 0.5, 3, 419, 9);
      const body = smooth(rim, rim * 0.35, rw);
      const clump = fbm(uu * 4.2, vv * 4.2, 5, 431);
      cloud[k] = body * (0.2 + 1.5 * clump ** 1.6) + 0.07 * smooth(1.15, 0.7, r);
      const lace = fbm(uu * 7.5, vv * 7.5, 5, 443, 0, true) ** 3;
      const fingers = fbm(th * 44, rw * 2.6 + 0.6 * w1, 4, 457, 44, true) ** 3;
      threads[k] = smooth(rim * 1.04, rim * 0.55, rw) * smooth(0.08, 0.4, rw) * (1.0 * lace + 0.7 * fingers * smooth(0.4, 0.8, rw));
    }
  }
  const white = (f) => paint(N, (put) => { for (let k = 0; k < N * N; k++) if (f[k] > 0.003) put(k, 1, 1, 1, f[k]); });
  return { cloud: white(cloud), threads: white(threads) };
}

let scratch = null;
/** A white texture in the color `css`, on a canvas that is reused: draw it before asking for another. */
export function tinted(tex, css) {
  if (!scratch || scratch.width !== tex.width) {
    scratch = document.createElement('canvas'); scratch.width = scratch.height = tex.width;
  }
  const c = scratch.getContext('2d');
  c.globalCompositeOperation = 'copy'; c.drawImage(tex, 0, 0);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = css; c.fillRect(0, 0, tex.width, tex.width);
  return scratch;
}

// --- gas in motion ---

const dabs = new Map();
/** A small soft blob of the color c (0 to 255), for streams drawn as many overlapping puffs. */
export function dab(c) {
  const key = `${c[0] >> 4}|${c[1] >> 4}|${c[2] >> 4}`;
  if (dabs.has(key)) return dabs.get(key);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 48;
  const g = canvas.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  const css = (a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  gr.addColorStop(0, css(1)); gr.addColorStop(0.35, css(0.45)); gr.addColorStop(1, css(0));
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
  dabs.set(key, canvas);
  return canvas;
}
