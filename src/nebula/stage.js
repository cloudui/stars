// Draws the five kinds of nebula on the 2D stage. The cloud scene (dark,
// reflection, emission) is one cloud of soft blobs with a star that can be
// moved and heated; the planetary nebula and the supernova remnant are shells
// that grow with age.

import { useCtx, glow, star as disk, clamp, lerp, mix, rgba, WHITE, HOT } from '../death/stage.js';
import { blackbody } from '../scene/star.js';
import { BONE, FAINT, font, label } from '../compare/common.js';
import { CLOUD_R, oxygen } from './model.js';

const TAU = Math.PI * 2;
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const r = rng(7);
// Faint stars behind the cloud, so that it has something to hide.
const FIELD = Array.from({ length: 520 }, () => ({ x: (r() - 0.5) * 2, y: (r() - 0.5) * 2, m: r() }));

// --- cloud texture ---
// The clouds are painted pixel by pixel from layered noise, so they have structure at every size:
// arms, bays, wisps and dense knots. The noise is made once; only the lighting is redone when a slider moves.

const hash = (ix, iy, seed) => {
  const v = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
// The same job with whole-number arithmetic, about three times quicker. The two shells below use it; the cloud keeps
// the one above so that it looks as it always has.
const quick = (ix, iy, seed) => {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
let H = hash;
/** Smooth noise, 0 to 1. `wrap` makes it repeat in x every `wrap` cells, for use around a circle. */
function noise(x, y, seed, wrap = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  let x0 = ix, x1 = ix + 1;
  if (wrap) { x0 = ((x0 % wrap) + wrap) % wrap; x1 = ((x1 % wrap) + wrap) % wrap; }
  const a = H(x0, iy, seed), b = H(x1, iy, seed), c = H(x0, iy + 1, seed), d = H(x1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
/** Noise at several scales added together. `ridged` turns it into thin bright threads. */
export function fbm(x, y, octaves, seed, wrap = 0, ridged = false) {
  let sum = 0, amp = 0.5, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = noise(x, y, seed + o * 13, wrap);
    sum += amp * (ridged ? 1 - Math.abs(2 * n - 1) : n); total += amp;
    x *= 2; y *= 2; wrap *= 2; amp *= 0.5;
  }
  return sum / total;
}

const SPAN = 1.7; // the texture covers this many cloud radii each side of the middle
const LOBES = [[-0.45, -0.1, 0.42], [0.3, 0.15, 0.46], [0.05, -0.45, 0.33], [-0.15, 0.45, 0.35], [0.62, -0.3, 0.25], [-0.75, 0.35, 0.23]];
let cloudTex = null;
/** How much gas and dust lies along each line of sight, on an N by N grid. */
function cloudField(N) {
  if (cloudTex && cloudTex.N === N) return cloudTex;
  const rho = new Float32Array(N * N), fine = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N * 2 - 1) * SPAN, y = ((j + 0.5) / N * 2 - 1) * SPAN;
      // Bend the coordinates first, which pulls round blobs out into wisps.
      const wx = x + 0.5 * (fbm(x * 1.4 + 3, y * 1.4, 3, 11) - 0.5), wy = y + 0.5 * (fbm(x * 1.4, y * 1.4 + 7, 3, 23) - 0.5);
      let env = 0;
      for (const [lx, ly, sp] of LOBES) env += Math.exp(-((wx - lx) ** 2 + ((wy - ly) / 0.85) ** 2) / (2 * sp * sp));
      const n = fbm(wx * 2.4, wy * 2.4, 6, 5);
      rho[j * N + i] = Math.max(0, Math.min(env, 1.5) * (0.15 + 1.75 * n) - 0.3);
      fine[j * N + i] = fbm(wx * 6, wy * 6, 4, 77, 0, true);
    }
  }
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  cloudTex = { N, rho, fine, canvas, ctx: canvas.getContext('2d'), key: '' };
  return cloudTex;
}

/**
 * How much of the star's ultraviolet light has been used up on the way to each spot, on a coarse grid.
 * The balance is the one behind the Strömgren radius: the light is spent ionizing the gas it passes,
 * at a rate that goes as the density squared, so thin gas costs almost nothing and a dense knot stops it.
 */
function ultraviolet(tex, o, starY) {
  const G = 120, used = new Float32Array(G * G), dustTo = new Float32Array(G * G), { N, rho } = tex, K = 28;
  const at = (x, y) => {
    const i = Math.floor(((x / CLOUD_R / SPAN) + 1) / 2 * N), j = Math.floor(((y / CLOUD_R / SPAN) + 1) / 2 * N);
    return i < 0 || j < 0 || i >= N || j >= N ? 0 : rho[j * N + i];
  };
  for (let j = 0; j < G; j++) {
    for (let i = 0; i < G; i++) {
      const x = ((i + 0.5) / G * 2 - 1) * SPAN * CLOUD_R, y = ((j + 0.5) / G * 2 - 1) * SPAN * CLOUD_R;
      const dx = x - o.d, dy = y - starY, dist = Math.hypot(dx, dy), step = dist / K;
      let sum = 0, dust = 0;
      for (let k = 0; k < K; k++) {
        const f = (k + 0.5) / K, p = at(o.d + dx * f, starY + dy * f), n = (p + 0.02) / 0.55; // 1 is the density the bubble is quoted for
        sum += (dist * f) ** 2 * n * n * step;
        dust += p * step;
      }
      used[j * G + i] = sum;
      // The dust the star's visible light has to cross to get here, which is what puts a spot in shadow.
      dustTo[j * G + i] = dust;
    }
  }
  return { G, used, dustTo, budget: o.bubble ** 3 / 3 };
}

/** Light the cloud for the star in `o`, and paint it into the texture. */
function paintCloud(tex, o, c, starY, o3) {
  const key = `${o.T}|${o.d}`;
  if (tex.key === key) return;
  tex.key = key;
  const { N, rho } = tex, img = tex.ctx.createImageData(N, N), out = img.data;
  const blue = mix(c, [95, 140, 255], 0.8).map((v) => v / 255);
  const uv = ultraviolet(tex, o, starY), hot = o.bubble > 0.05;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const p = rho[j * N + i];
      if (p <= 0.004) continue;
      const x = ((i + 0.5) / N * 2 - 1) * SPAN * CLOUD_R, y = ((j + 0.5) / N * 2 - 1) * SPAN * CLOUD_R;
      const dist = Math.hypot(x - o.d, y - starY);
      let dust = 1 - Math.exp(-3.4 * p), R = 0, G = 0, B = 0, ion = 0, spent = 1, shade = 1;
      {
        // Read the coarse grid smoothly.
        const gx = clamp((i + 0.5) / N * uv.G - 0.5, 0, uv.G - 1.001), gy = clamp((j + 0.5) / N * uv.G - 0.5, 0, uv.G - 1.001);
        const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, q = iy * uv.G + ix;
        const used = lerp(lerp(uv.used[q], uv.used[q + 1], fx), lerp(uv.used[q + uv.G], uv.used[q + uv.G + 1], fx), fy);
        // Starlight dims as it crosses dust, so the far side of a thick knot lies in its shadow.
        shade = Math.exp(-0.24 * lerp(lerp(uv.dustTo[q], uv.dustTo[q + 1], fx), lerp(uv.dustTo[q + uv.G], uv.dustTo[q + uv.G + 1], fx), fy));
        if (hot) {
          spent = used / uv.budget;
          // Ionized where light is left, with a soft edge, so a knot it cannot enter is a dark globule with a glowing rim.
          const w = clamp((1 - spent) / 0.3); ion = w * w * (3 - 2 * w);
        }
      }
      if (ion > 0) {
        const rim = clamp((spent - 0.62) * 3), near = o3 * clamp(1 - dist / (o.bubble * 0.3 + 0.01));
        const e = ion * (1 - Math.exp(-1.7 * p)) * (0.4 + 0.75 * tex.fine[j * N + i] ** 2) * (0.75 + 0.7 * rim);
        // Red hydrogen, with green-blue oxygen close to a very hot star and a brighter edge where the ultraviolet runs out.
        R = e * (1 - 0.55 * near + 0.1 * rim); G = e * (0.3 + 0.5 * near + 0.3 * rim); B = e * (0.4 + 0.4 * near + 0.15 * rim);
        dust *= 1 - 0.55 * ion;
      }
      if (ion < 1) {
        // Dust scatters starlight: brightest close to the star, and thick dust shadows itself.
        const lit = clamp(Math.log10(Math.max(o.L / Math.max(dist, 1) ** 2, 1e-9)) / 3);
        const s2 = (1 - ion) * shade * lit * lit * p * Math.exp(-1.9 * p) * 6.5 * (0.6 + 0.6 * tex.fine[j * N + i]);
        R += blue[0] * s2; G += blue[1] * s2; B += blue[2] * s2;
      }
      const top = Math.max(R, G, B), a = Math.max(dust, Math.min(1, top)), k = j * N * 4 + i * 4;
      const sc = top > 1 ? 1 / top : 1;
      out[k] = (R * sc / a) * 255; out[k + 1] = (G * sc / a) * 255; out[k + 2] = (B * sc / a) * 255; out[k + 3] = a * 255;
    }
  }
  tex.ctx.putImageData(img, 0, 0);
}

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How much of a hollow shell (inner radius a, outer b) a line of sight passing r from the middle crosses: most at its inner edge. */
const through = (r, a, b) => (Math.sqrt(Math.max(b * b - r * r, 0)) - Math.sqrt(Math.max(a * a - r * r, 0))) / Math.sqrt(b * b - a * a);

/** Noise that depends only on the direction from the middle, worked out once for 4,096 directions. `th` runs 0 to 1. */
function around(cells, octaves, seed) {
  const M = 4096, t = new Float32Array(M + 1);
  for (let i = 0; i <= M; i++) t[i] = fbm(i / M * cells, 0.5, octaves, seed, cells);
  return (th) => { const x = th * M, i = Math.min(M - 1, Math.floor(x)); return t[i] + (t[i + 1] - t[i]) * (x - i); };
}

const SHELL_SPAN = 1.25;
let shellTex = null;
/**
 * The debris and threads of a supernova remnant, on a grid where the shock front is a circle of radius 1.
 * Young: a ring of shredded debris (a lace of filaments, small knots, fingers pointing outward) inside a thin rim.
 * Old: long thin threads lying along a shell that is no longer quite round.
 */
function shellField(N) {
  if (shellTex && shellTex.N === N) return shellTex;
  const debris = new Float32Array(N * N), rim = new Float32Array(N * N), threads = new Float32Array(N * N), sheet = new Float32Array(N * N);
  const pickY = new Float32Array(N * N), pickO = new Float32Array(N * N);
  H = quick;
  const uneven = around(3, 3, 79), ripple = around(6, 3, 89), rimA = around(18, 3, 83), rimB = around(9, 2, 97), outA = around(4, 3, 301), outB = around(13, 2, 303);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) * SHELL_SPAN, v = ((j + 0.5) / N * 2 - 1) * SHELL_SPAN, k = j * N + i;
      const rad = Math.hypot(u, v);
      if (rad > 1.2) continue;
      const th = Math.atan2(v, u) / TAU + 0.5;
      const w1 = fbm(u * 3, v * 3, 3, 31) - 0.5, w2 = fbm(u * 3 + 7, v * 3 + 2, 3, 37) - 0.5;

      // --- young ---
      const ku = u + 0.16 * w1, kv = v + 0.16 * w2;
      const lace = fbm(ku * 8, kv * 8, 4, 53, 0, true) ** 5; // a net of thin filaments
      const patchy = smooth(0.4, 0.62, fbm(u * 3.2 + 4, v * 3.2, 4, 61)); // the debris is bunched, not even
      const dots = Math.max(0, fbm((ku + kv) * 12, (ku - kv) * 12, 2, 73) - 0.6) ** 1.5 * 12;
      const fingers = fbm(th * 56, rad * 3.5 + w1, 3, 71, 56, true) ** 5; // fingers of debris pushing outward
      const ringEnv = Math.exp(-(((rad - 0.66) / 0.17) ** 2)) * (0.4 + 1.2 * uneven(th));
      const fingerEnv = smooth(0.58, 0.78, rad) * clamp((0.97 - rad) * 10);
      debris[k] = ringEnv * (lace * 3.6 + dots) * (0.15 + patchy) + fingerEnv * fingers * (0.3 + 1.1 * patchy);
      // The shock front: a thin bright edge, and a second one inside it where the rippled sheet is seen edge-on again.
      const second = 0.88 + 0.08 * ripple(th) + 0.1 * w1;
      rim[k] = Math.exp(-(((rad - 0.985) / 0.011) ** 2)) * (0.3 + 1.2 * rimA(th))
        + 0.55 * Math.exp(-(((rad - second) / 0.009) ** 2)) * rimB(th) ** 2 * 2
        + (rad < 1 ? 0.05 * Math.min(1.6, 0.3 / Math.sqrt(Math.max(1 - rad * rad, 0.02))) : 0);
      pickY[k] = 0.75 * fbm(u * 4.5 + 9, v * 4.5, 3, 67) + 0.25 * fbm(ku * 13, kv * 13, 2, 69);

      // --- old ---
      // The shell has met gas of uneven density, so its outline is no longer a circle.
      const ro = rad / (1 + 0.16 * (outA(th) - 0.5) + 0.05 * (outB(th) - 0.5));
      if (ro < 1.04) {
        const edge = clamp((1.03 - ro) * 20);
        // A hollow shell seen from outside is brightest at its rim, where we look along it.
        const limb = Math.min(1.6, 0.3 / Math.sqrt(Math.max(1.03 - ro * ro, 0.02)));
        const onShell = Math.exp(-(((ro - 0.94) / 0.1) ** 2)) + 0.13 * clamp(ro * 1.6 - 0.3);
        // Threads: noise stretched around the circle, in three sizes, each bent a little differently so they cross.
        const a = fbm(th * 13, (ro + 0.12 * w1) * 30, 5, 41, 13, true) ** 10 * 5;
        const b = fbm(th * 7 + 0.5 * w2, (ro + 0.22 * w2) * 13, 5, 47, 7, true) ** 13 * 6;
        const c = fbm(th * 23, (ro + 0.07 * w2) * 54, 4, 59, 23, true) ** 11 * 4;
        const lit = 0.16 + 1.7 * smooth(0.33, 0.66, fbm(u * 2.2 + 1, v * 2.2 + 5, 3, 107)); // some stretches of the shell are far brighter
        threads[k] = (a + b + 0.8 * c) * onShell * (0.5 + limb) * edge * lit;
        sheet[k] = edge * limb * (0.5 + patchy);
        // Neighboring threads differ in color, so this changes quickly across them and slowly along them.
        pickO[k] = 0.6 * fbm(th * 8, (ro + 0.1 * w1) * 24, 3, 101, 8) + 0.4 * (w1 + 0.5);
      }
    }
  }
  H = hash;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  shellTex = { N, debris, rim, threads, sheet, pickY, pickO, canvas, ctx: canvas.getContext('2d'), key: '' };
  return shellTex;
}

/** Put light (any brightness) into a pixel: bright spots roll off toward white instead of clipping into flat patches. */
function put(out, q, R, G, B, fade) {
  R = 1 - Math.exp(-1.5 * R); G = 1 - Math.exp(-1.5 * G); B = 1 - Math.exp(-1.5 * B);
  const top = Math.max(R, G, B);
  if (top <= 0.004) return;
  const sc = 255 / top;
  out[q] = R * sc; out[q + 1] = G * sc; out[q + 2] = B * sc; out[q + 3] = top * fade * 255;
}

function paintShell(tex, young, fade) {
  const key = `${young.toFixed(2)}|${fade.toFixed(2)}`;
  if (tex.key === key) return;
  tex.key = key;
  const { N } = tex, img = tex.ctx.createImageData(N, N), out = img.data, old = 1 - young;
  for (let k = 0; k < N * N; k++) {
    // Colors as in photographs: red and orange from hydrogen and sulfur, green-blue from oxygen.
    const bY = young * tex.debris[k] * 1.5, rimY = young * tex.rim[k];
    const bO = old * old * tex.threads[k] * 1.5, sh = old * old * tex.sheet[k] * 0.07;
    if (bY + rimY + bO + sh < 0.003) continue;
    const t = smooth(0.43, 0.57, tex.pickY[k]), t2 = smooth(0.44, 0.6, tex.pickO[k]);
    // Debris: orange and green-blue. The rim: blue-white, as the shock shows in X-rays. Threads: red and green-blue.
    const R = bY * lerp(1, 0.28, t) + rimY * 0.5 + bO * lerp(1, 0.3, t2) + sh * 0.9;
    const G = bY * lerp(0.46, 0.92, t) + rimY * 0.7 + bO * lerp(0.3, 0.9, t2) + sh * 0.45;
    const B = bY * lerp(0.26, 0.8, t) + rimY + bO * lerp(0.34, 0.84, t2) + sh * 0.6;
    put(out, k * 4, R, G, B, fade);
  }
  tex.ctx.putImageData(img, 0, 0);
}

const PN_SPAN = 1.45;
let pnTex = null;
/**
 * The texture of a planetary nebula, on a grid where the edge of the main shell is a circle of radius 1.
 * A bright inner ring (the gas the core's fast wind has swept up), the older, fainter shell around it, and a halo.
 */
function pnField(N) {
  if (pnTex && pnTex.N === N) return pnTex;
  const rr = new Float32Array(N * N), rays = new Float32Array(N * N), lace = new Float32Array(N * N);
  const patch = new Float32Array(N * N), knot = new Float32Array(N * N), arcs = new Float32Array(N * N);
  H = quick;
  const outline = around(5, 3, 201);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) * PN_SPAN, v = ((j + 0.5) / N * 2 - 1) * PN_SPAN, k = j * N + i;
      const rad = Math.hypot(u, v);
      if (rad > PN_SPAN) { rr[k] = 9; continue; }
      const th = Math.atan2(v, u) / TAU + 0.5;
      const w1 = fbm(u * 3, v * 3, 3, 207) - 0.5, w2 = fbm(u * 3 + 7, v * 3 + 2, 3, 209) - 0.5;
      // No shell is a perfect circle: its radius ripples a little with direction.
      const r = rad / (1 + 0.14 * (outline(th) - 0.5)) + 0.04 * w1 * rad;
      rr[k] = r;
      // Streaks pointing away from the star: fine in angle, long in radius.
      rays[k] = fbm(th * 46, r * 2.2 + 0.6 * w2, 4, 211, 46, true) ** 3;
      lace[k] = fbm((u + 0.12 * w1) * 9, (v + 0.12 * w2) * 9, 5, 223, 0, true) ** 3;
      patch[k] = fbm(u * 2.6 + 5, v * 2.6, 4, 229);
      // Small dense knots, each a little longer along the line from the star.
      knot[k] = Math.max(0, fbm(th * 300, r * 34, 2, 239, 300) - 0.64) * 7;
      // Faint rings from the star's last puffs, one every thousand years or so.
      arcs[k] = 0.5 + 0.5 * Math.sin(r * 52 + 5 * w1);
    }
  }
  H = hash;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  pnTex = { N, rr, rays, lace, patch, knot, arcs, canvas, ctx: canvas.getContext('2d'), key: '' };
  return pnTex;
}

/**
 * Light the planetary nebula. `lit` is how far the core's ultraviolet has switched the gas on (before that it shows by
 * reflected light of color `dusty`), `ox` how strongly oxygen's green-blue shows, `old` how far the shell has broken up.
 */
function paintPn(tex, lit, ox, old, fade, dusty) {
  const key = [lit, ox, old, fade].map((v) => v.toFixed(2)).join('|') + (lit < 1 ? dusty.map(Math.round).join() : '');
  if (tex.key === key) return;
  tex.key = key;
  const { N } = tex, img = tex.ctx.createImageData(N, N), out = img.data;
  const d0 = dusty[0] / 255, d1 = dusty[1] / 255, d2 = dusty[2] / 255;
  for (let k = 0; k < N * N; k++) {
    const r = tex.rr[k];
    if (r > 1.42) continue;
    const rays = tex.rays[k], lace = tex.lace[k], patch = tex.patch[k], arcs = tex.arcs[k];
    // The older shell: thin gas that fades outward with no hard edge, streaked away from the star.
    const env = smooth(1.12, 0.62, r);
    const outerShell = 0.2 * env * (0.45 + 1.1 * rays * smooth(0.55, 0.9, r) + 0.35 * lace + 0.5 * (patch - 0.5)) * (0.92 + 0.08 * arcs);
    const halo = 0.05 * Math.exp(-Math.max(r - 0.97, 0) / 0.14) * smooth(0.85, 1.05, r) * (0.3 + 1.7 * rays);
    let R = 0, G = 0, B = 0;
    if (lit > 0) {
      // The ring: a thick band of gas, soft on both sides, with a thinner glow filling the middle. It breaks into
      // clumps with age.
      const band = r < 0.6 ? 0.3 + 0.7 * Math.exp(-(((0.6 - r) / 0.15) ** 2)) : Math.exp(-(((r - 0.6) / 0.11) ** 2));
      const clumpy = lerp(1, 0.5 + 1.1 * smooth(0.3, 0.7, patch), old);
      const ring = band * (0.62 + 0.4 * lace + 0.7 * (patch - 0.5) + 0.3 * rays * smooth(0.5, 0.7, r)) * clumpy;
      const knots = Math.exp(-(((r - 0.74) / 0.07) ** 2)) * Math.min(tex.knot[k], 1) * (0.08 + 0.3 * old);
      // The colors are layered by how much ultraviolet reaches each depth: blue nearest the core, then oxygen's
      // green-blue, then hydrogen's red on the outside where the light runs out. Where the last two overlap the
      // ring looks yellow. The boundaries wander a little, as the gas is uneven. Before the core is hot enough
      // for oxygen, all of it is red.
      const rc = r + 0.09 * (patch - 0.5) + 0.03 * (lace - 0.3);
      const oxy = ox * ring * smooth(0.74, 0.5, rc), red = ring * lerp(1, smooth(0.46, 0.68, rc), ox);
      const deep = smooth(0.42, 0.12, rc);
      const o = outerShell + halo;
      R = oxy * lerp(0.16, 0.2, deep) + red * 1.0 + knots * 0.9 + o * 0.95;
      G = oxy * lerp(0.95, 0.5, deep) + red * 0.34 + knots * 0.45 + o * (0.2 + 0.1 * patch);
      B = oxy * lerp(0.62, 1.15, deep) + red * 0.14 + knots * 0.25 + o * 0.22;
    }
    if (lit < 1) {
      // Before the core is hot enough, the shell shows only by reflected light: smooth, with its rings.
      const b = 2.2 * outerShell + 2 * halo + 0.16 * smooth(1.05, 0.2, r) * (0.85 + 0.15 * arcs);
      R = R * lit + (1 - lit) * b * d0; G = G * lit + (1 - lit) * b * d1; B = B * lit + (1 - lit) * b * d2;
    }
    put(out, k * 4, R, G, B, fade);
  }
  tex.ctx.putImageData(img, 0, 0);
}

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

function cloudScene(g, cx, cy, U, o, time, narrow, roomRight) {
  const R = U * 0.42, px = R / CLOUD_R; // pixels per light-year
  // Where the star is drawn: at its true place if that is on the stage, else held at the edge.
  const edge = Math.min(U * (narrow ? 0.95 : 1.3), roomRight), sx = cx + Math.min(o.d * px, edge), sy = cy - U * 0.04;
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

  // The cloud: dust that hides what is behind it, and whatever light the star draws from it.
  const tex = cloudField(narrow ? 420 : 640);
  paintCloud(tex, o, c, -(0.04 * U) / px, oxygen(o.T));
  g.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(tex.canvas, cx - SPAN * R, cy - SPAN * R, 2 * SPAN * R, 2 * SPAN * R);
  // How far the star's ultraviolet light would reach in gas of even density: a dashed circle, drawn while its top is
  // still in the window (it may pass under the nav) or its sides are on the stage between the panels. Wider than that, the label says so instead of
  // naming a line that is out of sight.
  const rb = o.bubble * px, ring = o.inside && rb > R * 0.8, fits = sy - rb - 8 >= 84, shown = sy - rb >= 0 || rb <= roomRight;
  if (ring && shown) {
    g.strokeStyle = 'rgba(255,170,150,.38)'; g.lineWidth = 1; g.setLineDash([3, 5]);
    g.beginPath(); g.arc(sx, sy, rb, 0, TAU); g.stroke(); g.setLineDash([]);
  }

  g.globalCompositeOperation = 'lighter';
  point(g, sx, sy, clamp(1.6 + Math.log10(o.L + 1) * 0.55, 1.6, 5.5), c, off ? 0.7 : 1);
  g.globalCompositeOperation = 'source-over';
  if (off) label(g, 'the star is farther right than shown →', sx + 8, sy + 34, FAINT, font(11.5), 'right');
  else label(g, 'the star', sx, sy + 30, FAINT, font(11.5));
  if (ring && !narrow) {
    if (shown) label(g, 'dashed: how far its ultraviolet light reaches', sx, fits ? sy - rb - 8 : 106, FAINT, font(11.5));
    else label(g, 'its ultraviolet light reaches past the edge of the picture', sx, 106, FAINT, font(11.5));
  }
  return { px, bottom: cy + R * 1.18 };
}

/**
 * The planetary nebula's texture for another page (the death page), lit as a nebula in its prime. The edge of the
 * main shell is a circle of radius 1 on a canvas PN_SPAN wide each side of the middle.
 */
export { PN_SPAN };
export function planetaryTexture(N, ox = 0.85, old = 0.2) {
  const tex = pnField(N);
  paintPn(tex, 1, ox, old, 1, [200, 205, 235]);
  return tex.canvas;
}

function planetaryScene(g, cx, cy, U, o, time, narrow) {
  // The shell keeps to the same part of the stage as it grows; the ruler shows the real scale.
  const Rpx = U * lerp(0.2, 0.62, Math.sqrt(clamp(o.age / 25000)));
  const c = starColor(o.T), lit = smooth(24000, 27000, o.T);
  const tex = pnField(narrow ? 420 : 720);
  paintPn(tex, lit, oxygen(o.T), clamp((o.age - 6000) / 14000), o.fade, mix(c, [150, 170, 230], 0.5));
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.save(); g.translate(cx, cy); g.rotate(-0.45); g.scale(1, 0.82);
  g.drawImage(tex.canvas, -PN_SPAN * Rpx, -PN_SPAN * Rpx, 2 * PN_SPAN * Rpx, 2 * PN_SPAN * Rpx);
  g.restore();
  // The bare core: tiny and very hot.
  point(g, cx, cy, 2.1, lit > 0.5 ? HOT : c, lerp(1, 0.75, clamp((o.age - 12000) / 13000)));
  void time;
  return { px: Rpx / o.radius, bottom: cy + Rpx * 1.08 };
}

function remnantScene(g, cx, cy, U, o, time, narrow) {
  const Rpx = U * lerp(0.2, 0.68, clamp(Math.log10(o.age / 10) / 4));
  const young = clamp(1 - Math.log10(o.age / 150) / 1.5); // 1 when new, 0 by about 5,000 years
  const tex = shellField(narrow ? 420 : 720);
  paintShell(tex, young, o.fade);
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(tex.canvas, cx - SHELL_SPAN * Rpx, cy - SHELL_SPAN * Rpx, 2 * SHELL_SPAN * Rpx, 2 * SHELL_SPAN * Rpx);
  // What the explosion left in the middle, if it was a collapsing star.
  disk(cx, cy, Math.max(1.5, U * 0.006), HOT, 0.9);
  void time;
  return { px: Rpx / o.radius, bottom: cy + Rpx * 1.02 };
}

/** Draw the scene for `o` (from model.js) in the window w by h. */
export function drawNebula(ctx, w, h, o, time) {
  useCtx(ctx);
  const narrow = w <= 860;
  const cx = w / 2 + (narrow ? 0 : w * 0.02), cy = h * (narrow ? 0.47 : 0.46), U = narrow ? Math.min(w * 0.44, h * 0.24) : Math.min(w * 0.3, h * 0.5);
  ctx.save();
  let made;
  if (o.kind === 'planetary') made = planetaryScene(ctx, cx, cy, U, o, time, narrow);
  else if (o.kind === 'remnant') made = remnantScene(ctx, cx, cy, U, o, time, narrow);
  // On a wide window the right-hand panel starts about three quarters of the way across.
  else made = cloudScene(ctx, cx, cy, U, o, time, narrow, narrow ? w / 2 - 24 : w * 0.72 - cx);
  ctx.restore();
  // The ruler sits just under whatever was drawn.
  ruler(ctx, cx, made.bottom + 18, made.px, U * 0.7);
}
