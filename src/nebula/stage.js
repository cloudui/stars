// Draws the five kinds of nebula on the 2D stage. The cloud scene (dark,
// reflection, emission) is one cloud of soft blobs with a star that can be
// moved and heated; the planetary nebula and the supernova remnant are shells
// that grow with age.

import { useCtx, glow, star as disk, shell, clumps, clamp, lerp, mix, rgba, WHITE, TEAL, CRIMSON, AMBER, HOT } from '../death/stage.js';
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
/** Smooth noise, 0 to 1. `wrap` makes it repeat in x every `wrap` cells, for use around a circle. */
function noise(x, y, seed, wrap = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const w = (i) => (wrap ? ((i % wrap) + wrap) % wrap : i);
  const a = hash(w(ix), iy, seed), b = hash(w(ix + 1), iy, seed), c = hash(w(ix), iy + 1, seed), d = hash(w(ix + 1), iy + 1, seed);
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

let shellTex = null;
/** The threads and knots of a supernova remnant, on a grid where the shock front is a circle of radius 1. */
function shellField(N) {
  if (shellTex && shellTex.N === N) return shellTex;
  const threads = new Float32Array(N * N), knots = new Float32Array(N * N), pick = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) * 1.25, v = ((j + 0.5) / N * 2 - 1) * 1.25, k = j * N + i;
      const rad = Math.hypot(u, v), th = Math.atan2(v, u) / (2 * Math.PI) + 0.5;
      // Long thin threads lying along the shell: noise stretched around the circle.
      const wob = 0.12 * (fbm(u * 3, v * 3, 3, 31) - 0.5);
      // They belong to the shell: bright near the rim, with only a few crossing the face, and none at the very middle.
      const onShell = Math.exp(-(((rad - 0.93) / 0.13) ** 2)) + 0.22 * clamp(rad * 1.6 - 0.35);
      threads[k] = (fbm(th * 13, (rad + wob) * 26, 4, 41, 13, true) ** 9 * 5 + fbm(th * 6 + wob * 4, (rad + wob * 2.2) * 9, 3, 47, 6, true) ** 9 * 4) * onShell;
      const ku = u + 0.08 * (fbm(u * 5 + 2, v * 5, 3, 91) - 0.5), kv = v + 0.08 * (fbm(u * 5, v * 5 + 4, 3, 97) - 0.5);
      knots[k] = Math.max(0, fbm(ku * 10, kv * 10, 6, 53) - 0.4) ** 1.4 * 9;
      pick[k] = fbm(u * 4.5 + 9, v * 4.5, 4, 67);
    }
  }
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
  shellTex = { N, threads, knots, pick, canvas, ctx: canvas.getContext('2d'), key: '' };
  return shellTex;
}

function paintShell(tex, young, fade) {
  const key = `${young.toFixed(3)}|${fade.toFixed(3)}`;
  if (tex.key === key) return;
  tex.key = key;
  const { N } = tex, img = tex.ctx.createImageData(N, N), out = img.data;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) * 1.25, v = ((j + 0.5) / N * 2 - 1) * 1.25, k = j * N + i;
      const rad = Math.hypot(u, v);
      if (rad > 1.02) continue;
      // A hollow shell seen from outside is brightest at its rim, where we look along it.
      const limb = Math.min(1, 0.3 / Math.sqrt(Math.max(1.03 - rad * rad, 0.02)));
      const edge = clamp((1.02 - rad) * 14);
      // Young: a ring of bright knots of debris inside the shock, and a smooth blue glow. Old: fine threads on the shell.
      const ring = Math.exp(-(((rad - 0.72) / 0.2) ** 2));
      const bY = ring * tex.knots[k] * 1.5, bO = (0.5 + limb) * tex.threads[k] * 1.3;
      const b = (young * bY + (1 - young) * bO) * edge, sel = tex.pick[k];
      // Colors as in photographs: red from hydrogen and sulfur, green-blue from oxygen.
      const t = clamp((sel - 0.42) / 0.16), t2 = clamp((sel - 0.5) / 0.14);
      const warm = [lerp(1, 0.4, t), lerp(0.36, 0.9, t), lerp(0.38, 0.82, t)], hot = [lerp(1, 0.55, t2), lerp(0.66, 0.9, t2), lerp(0.46, 0.84, t2)];
      const haze = young * 0.16 * clamp(1 - rad * rad) + 0.05 * limb * edge;
      let R = b * lerp(warm[0], hot[0], young) + haze * 0.55, G = b * lerp(warm[1], hot[1], young) + haze * 0.68, B = b * lerp(warm[2], hot[2], young) + haze;
      const top = Math.max(R, G, B);
      if (top <= 0.003) continue;
      const a = Math.min(1, top) * fade, sc = 1 / top, q = k * 4;
      out[q] = R * sc * 255; out[q + 1] = G * sc * 255; out[q + 2] = B * sc * 255; out[q + 3] = a * 255;
    }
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
  const ring = o.inside && o.bubble * px > R * 0.8;
  if (ring) {
    // How far the star's ultraviolet light would reach in gas of even density.
    const rb = Math.min(o.bubble * px, U * 1.6);
    g.strokeStyle = 'rgba(255,170,150,.2)'; g.lineWidth = 1; g.setLineDash([3, 5]);
    g.beginPath(); g.arc(sx, sy, rb, 0, TAU); g.stroke(); g.setLineDash([]);
  }

  g.globalCompositeOperation = 'lighter';
  point(g, sx, sy, clamp(1.6 + Math.log10(o.L + 1) * 0.55, 1.6, 5.5), c, off ? 0.7 : 1);
  g.globalCompositeOperation = 'source-over';
  if (off) label(g, 'the star is farther right than shown →', sx + 8, sy + 34, FAINT, font(11.5), 'right');
  else label(g, 'the star', sx, sy + 30, FAINT, font(11.5));
  if (ring && !narrow) label(g, 'dashed: how far its ultraviolet light reaches', sx, Math.max(sy - Math.min(o.bubble * px, U * 0.9) - 8, 84), FAINT, font(11.5));
  return { px, bottom: cy + R * 1.18 };
}

function planetaryScene(g, cx, cy, U, o, time) {
  // The shell keeps to the same part of the stage as it grows; the ruler shows the real scale.
  const Rpx = U * lerp(0.2, 0.62, Math.sqrt(clamp(o.age / 25000)));
  g.globalCompositeOperation = 'lighter';
  const c = starColor(o.T), lit = o.glows ? 1 : 0;
  g.save(); g.translate(cx, cy); g.rotate(-0.45); g.scale(1, 0.82);
  if (lit) {
    shell(0, 0, Rpx, CRIMSON, o.fade * 0.9, 0.3);
    // Green-blue oxygen only shows once the core is hot enough; before that the whole shell is red.
    const ox = oxygen(o.T), inner = mix(CRIMSON, TEAL, ox);
    shell(0, 0, Rpx * 0.62, inner, o.fade, 0.45);
    glow(0, 0, Rpx * 0.5, [[0, rgba(inner, 0.25)], [1, rgba(inner, 0)]], o.fade);
    clumps(0, 0, Rpx * 0.86, ox > 0.5 ? [CRIMSON, AMBER, TEAL] : [CRIMSON, AMBER], o.fade, time);
  } else {
    // Before the core is hot enough, the shell shows only by reflected light.
    const dusty = mix(c, [150, 170, 230], 0.5);
    shell(0, 0, Rpx, dusty, 0.5, 0.6);
    glow(0, 0, Rpx * 0.9, [[0, rgba(dusty, 0.2)], [1, rgba(dusty, 0)]]);
  }
  g.restore();
  disk(cx, cy, U * 0.02, lit ? HOT : c, lerp(1, 0.75, clamp((o.age - 12000) / 13000)));
  return { px: Rpx / o.radius, bottom: cy + Rpx * 1.02 };
}

function remnantScene(g, cx, cy, U, o, time, narrow) {
  const Rpx = U * lerp(0.2, 0.68, clamp(Math.log10(o.age / 10) / 4));
  const young = clamp(1 - Math.log10(o.age / 150) / 1.5); // 1 when new, 0 by about 5,000 years
  const tex = shellField(narrow ? 420 : 640);
  paintShell(tex, young, o.fade);
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(tex.canvas, cx - 1.25 * Rpx, cy - 1.25 * Rpx, 2.5 * Rpx, 2.5 * Rpx);
  // The shock front itself: a thin, sharp edge, bright in X-rays while the remnant is young.
  g.strokeStyle = rgba([170, 200, 255], (0.18 + 0.5 * young) * o.fade); g.lineWidth = 1.2;
  g.beginPath(); g.arc(cx, cy, Rpx, 0, TAU); g.stroke();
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
  if (o.kind === 'planetary') made = planetaryScene(ctx, cx, cy, U, o, time);
  else if (o.kind === 'remnant') made = remnantScene(ctx, cx, cy, U, o, time, narrow);
  // On a wide window the right-hand panel starts about three quarters of the way across.
  else made = cloudScene(ctx, cx, cy, U, o, time, narrow, narrow ? w / 2 - 24 : w * 0.72 - cx);
  ctx.restore();
  // The ruler sits just under whatever was drawn.
  ruler(ctx, cx, made.bottom + 18, made.px, U * 0.7);
}
