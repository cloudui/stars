// Draws a Type Ia supernova on the 2D stage in three acts: the white dwarf gaining mass (from a
// companion, or from a second white dwarf), the runaway, and what is left.
//
// The gas is painted, not drawn with shapes. paint.js makes each texture once from layered noise;
// here they are placed, turned, scaled and tinted every frame, with additive light as on the death
// page. What is computed rather than drawn by eye: the giant's teardrop is its Roche lobe and the
// stream is the path of gas falling from the lobe's point (both from the pairs page's model), the
// disk's inner rings turn faster by Kepler's rule and its colors follow a thin disk's temperatures,
// and the supernova's brightness follows the light curve in the panel. Sizes, the clumps and
// threads, and how strongly the colors are told apart are illustration.

import { useCtx, glow, star, clamp, lerp, seg, ease, mix, rgba, WHITE, HOT } from '../death/stage.js';
import { roche, streamPath } from '../binary/model.js';
import { CURVE_IA, magAt } from './model.js';
import { giantTexture, GIANT_SPAN, diskRings, blastTextures, BLAST_SPAN, tinted, dab, heat } from './paint.js';

const TAU = Math.PI * 2;
const smooth = (t) => t * t * (3 - 2 * t);
const frac = (x) => x - Math.floor(x);
const rand = (k, s) => frac(Math.sin(k * 12.9898 + s * 78.233) * 43758.5453);

// The feeding pair, for the lobe's shape and the stream's path: a giant of about the Sun's mass and a
// white dwarf a little heavier. The shapes change little across the slider's range, so one serves.
const M_GIANT = 1, M_DWARF = 1.2;
const SHAPE = roche(M_GIANT, M_DWARF);
const SIDE = SHAPE.out1[18]; // the giant's half-width across the line between the two, with the gap as 1
const DISK = 0.25; // the disk's outer edge, with the gap as 1
const SQUASH = 0.32; // the feeding pair's orbit is seen from this far above its edge
const SQUASH_M = 0.55; // and the merging pair's from higher up

const LIMB = [225, 84, 36], WARM = [255, 150, 78], PALE = [255, 228, 196];

// --- textures, made when first needed and kept ---

const kept = {};
const keep = (key, make) => kept[key] || (kept[key] = make());
const small = () => innerWidth <= 860;
const giant = (round, v) => keep(`giant${round ? 1 : 0}${v}`, () => giantTexture(SHAPE.out1, round, v, small() ? 300 : 512));
const coolDisk = () => keep('cool', () => diskRings(4200, small() ? 256 : 400));
const hotDisk = () => keep('hot', () => diskRings(15000, small() ? 256 : 400));
const blastTex = () => keep('blast', () => blastTextures(small() ? 420 : 720));
// Make them one at a time while the first act plays, so none is first needed in the middle of the explosion.
if (typeof window !== 'undefined') {
  const queue = [() => giant(false, 0), () => giant(false, 1), coolDisk, blastTex, () => giant(true, 0), () => giant(true, 1), hotDisk];
  const next = () => { const f = queue.shift(); if (f) { f(); setTimeout(next, 40); } };
  setTimeout(next, 60);
}

// --- the parts ---

/** The red giant: its teardrop while it fills its lobe, a ball (`round`, 0 to 1) once nothing pulls on it. */
function drawGiant(g, x, y, S, scale, round, time, alpha) {
  if (alpha <= 0) return;
  const half = GIANT_SPAN * S * scale, boil = 0.5 + 0.5 * Math.sin(time * 0.3);
  glow(x, y, SIDE * S * scale * 1.9, [[0, rgba(LIMB, 0.2)], [0.5, rgba(LIMB, 0.16)], [1, rgba(LIMB, 0)]], alpha);
  // Two sets of convection cells fading into each other, slowly: the surface boils.
  for (const [isRound, w] of [[false, 1 - round], [true, round]]) {
    if (w <= 0) continue;
    for (const v of [0, 1]) {
      g.globalAlpha = clamp(alpha * w * (v ? 1 - boil : boil));
      g.drawImage(giant(isRound, v), x - half, y - half, 2 * half, 2 * half);
    }
  }
  g.globalAlpha = 1;
}

/**
 * A disk of gas around a star, seen at a slant. `front` draws the near half. `dir` is the way it turns on
 * screen: 1 clockwise, -1 counterclockwise.
 */
function disk(g, x, y, r, squash, time, alpha, front, rings, dir) {
  if (alpha <= 0 || r <= 1) return;
  g.save(); g.translate(x, y); g.scale(1, squash);
  g.beginPath(); g.rect(-r * 1.1, front ? 0 : -r * 1.1, r * 2.2, r * 1.1); g.clip();
  if (dir < 0) g.scale(1, -1);
  g.globalAlpha = clamp(alpha);
  for (const ring of rings) {
    const a = (time * 0.13 * ring.rate) % TAU;
    g.rotate(a); g.drawImage(ring.canvas, -r, -r, 2 * r, 2 * r); g.rotate(-a);
  }
  g.restore(); g.globalAlpha = 1;
}

/**
 * Gas flowing along the points P (which are evenly spaced in time, so the gas bunches where it is slow and
 * thins where it is fast): a soft ribbon, and puffs carried along it at the pace the points set.
 */
function stream(g, P, w0, time, alpha) {
  const n = P.length - 1;
  const width = (f) => w0 * (1 - 0.62 * f) + 0.5;
  const normal = (k) => {
    const a = P[Math.max(k - 2, 0)], b = P[Math.min(k + 2, n)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  };
  const fill = (a) => {
    const gr = g.createLinearGradient(P[0][0], P[0][1], P[n][0], P[n][1]);
    gr.addColorStop(0, rgba(LIMB, 0)); gr.addColorStop(0.2, rgba(LIMB, a * 0.55)); gr.addColorStop(0.55, rgba(WARM, a));
    gr.addColorStop(0.88, rgba(PALE, a * 0.9)); gr.addColorStop(1, rgba(PALE, 0));
    return gr;
  };
  // A bright core inside two wider, fainter sheaths, so the stream has no edge.
  for (const [wide, a] of [[3.4, 0.09], [1.8, 0.2], [0.8, 0.5]]) {
    g.fillStyle = fill(a * alpha); g.beginPath();
    for (let k = 0; k <= n; k += 2) { const [nx, ny] = normal(k), w = width(k / n) * wide; g.lineTo(P[k][0] + nx * w, P[k][1] + ny * w); }
    for (let k = n - (n % 2); k >= 0; k -= 2) { const [nx, ny] = normal(k), w = width(k / n) * wide; g.lineTo(P[k][0] - nx * w, P[k][1] - ny * w); }
    g.fill();
  }
  // The points are close together where the gas is slow. Each puff is dimmed by how crowded it is there, so the
  // slow start does not pile up into a bright knot: the gas leaves the giant cool, and is brightest where it lands.
  const gap = (i) => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  let widest = 0;
  for (let i = 0; i < n; i++) widest = Math.max(widest, gap(i));
  for (let k = 0; k < 90; k++) {
    const f = frac(time * 0.14 + rand(k, 1)), at = f * n, i = Math.min(n - 1, Math.floor(at)), t = at - i;
    const [nx, ny] = normal(i), off = (rand(k, 2) - 0.5) * 2.6 * width(f), size = width(f) * (1.4 + 2.2 * rand(k, 3));
    const x = lerp(P[i][0], P[i + 1][0], t) + nx * off, y = lerp(P[i][1], P[i + 1][1], t) + ny * off;
    g.globalAlpha = clamp(alpha * 0.55 * Math.sin(Math.PI * f) ** 0.6 * clamp(gap(i) / widest, 0.04, 1));
    g.drawImage(dab(f < 0.5 ? mix(LIMB, WARM, f * 2) : mix(WARM, PALE, f * 2 - 1)), x - size, y - size, 2 * size, 2 * size);
  }
  g.globalAlpha = 1;
}

/**
 * The supernova, `day` days after the explosion. Its brightness is the light curve's (compressed, or the first
 * days would be invisible beside the peak): faint at first, brightest near day 18, then fading as its nickel and
 * cobalt decay. It starts as an opaque blue-white ball and reddens as it cools; as the gas thins its clumps and
 * threads show through.
 */
function blast(g, x, y, U, o) {
  const day = Math.max(o.day, 0.4);
  const b = (10 ** (-0.4 * (magAt(CURVE_IA, day) + 19.3))) ** 0.3;
  const T = day < 18 ? lerp(14000, 8000, day / 18) : day < 50 ? lerp(8000, 4300, (day - 18) / 32) : lerp(4300, 3300, (day - 50) / 100);
  const c = heat(T, 2).map((v) => v * 255);
  const thin = smooth(clamp((day - 10) / 80));
  const R = U * (0.04 + 1.06 * (day / 150) ** 0.42);
  // The moment the carbon burns: about a second, far too short and small to see from afar.
  glow(x, y, U * 0.22, [[0, rgba(WHITE, 1)], [0.3, rgba(HOT, 0.6)], [1, rgba(HOT, 0)]], Math.exp(-day / 0.9));
  glow(x, y, R * 2.1, [[0, rgba(c, 0.22)], [0.4, rgba(c, 0.08)], [1, rgba(c, 0)]], b);
  glow(x, y, R * 0.86, [[0, rgba(mix(c, WHITE, 0.6), 1)], [0.45, rgba(mix(c, WHITE, 0.2), 0.8)], [0.8, rgba(c, 0.35)], [1, rgba(c, 0)]], b * (1 - 0.85 * thin) * 0.75);
  const tex = blastTex(), half = BLAST_SPAN * R;
  g.globalAlpha = clamp(b * (0.75 + 0.25 * thin));
  g.drawImage(tinted(tex.cloud, rgba(c, 1)), x - half, y - half, 2 * half, 2 * half);
  if (thin > 0.01) {
    g.globalAlpha = clamp(b * thin * 1.2);
    g.drawImage(tinted(tex.threads, rgba(mix(c, WHITE, 0.25), 1)), x - half, y - half, 2 * half, 2 * half);
  }
  g.globalAlpha = 1;
  // The middle stays brightest: that is where the radioactive nickel is.
  glow(x, y, R * 0.4, [[0, rgba(mix(c, WHITE, 0.6), 0.6)], [1, rgba(c, 0)]], b * (0.3 + 0.4 * thin));
}

// --- the two routes ---

function feed(g, cx, cy, U, o, time) {
  const { a1, a2, a3, boom } = o;
  const e = seg(a2, boom, 1); // through the blast
  const S = U * 0.7, wx = cx + U * 0.3, wy = cy; // the gap between the two, and the white dwarf
  // The companion. Once the dwarf is gone nothing holds it, and it carries on in a straight line at the
  // speed it was orbiting: steadily, from the moment of the blast.
  const fly = (e * 0.4 + a3 * 0.6) * (e > 0 ? 1 : 0);
  // We see the orbit tilted, so heading away along it reads as drifting up the screen and shrinking with distance.
  const gx = wx - S + fly * U * 0.05, gy = cy - fly * U * 0.24, scale = 1 - 0.42 * fly, gr = SIDE * S * scale;
  const gone = clamp(e * 5);
  // Gas the blast strips from its outer layers, trailing away from the explosion.
  if (e > 0) {
    const d = Math.hypot(gx - wx, gy - wy), ux = (gx - wx) / d, uy = (gy - wy) / d, vis = clamp(e * 4) * (1 - a3);
    for (let k = 0; k < 18; k++) {
      const f = frac(time * 0.2 + rand(k, 5)), along = gr * (0.7 + 1.9 * f), across = (rand(k, 6) - 0.5) * gr * 1.1, size = gr * (0.3 + 0.45 * f);
      g.globalAlpha = clamp(vis * 0.3 * (1 - f));
      g.drawImage(dab(mix(LIMB, WARM, 0.5)), gx + ux * along - uy * across - size, gy + uy * along + ux * across - size, 2 * size, 2 * size);
    }
    g.globalAlpha = 1;
  }
  drawGiant(g, gx, gy, S, scale * (1 + 0.006 * Math.sin(time * 1.1)), gone, time, 1 - a3 * 0.35);
  // The blast lights the side that faces it.
  const lit = clamp(e * 3) * (1 - a3 * 0.7);
  if (lit > 0) {
    const d = Math.hypot(wx - gx, wy - gy);
    g.save(); g.beginPath(); g.arc(gx, gy, gr, 0, TAU); g.clip();
    glow(gx + ((wx - gx) / d) * gr * 0.95, gy + ((wy - gy) / d) * gr * 0.95, gr * 1.3, [[0, rgba(PALE, 0.5)], [1, rgba(PALE, 0)]], lit);
    g.restore();
  }

  const fed = 1 - gone, rd = DISK * S;
  disk(g, wx, wy, rd, SQUASH, time, fed, false, coolDisk(), -1);
  // The dwarf itself: smaller and brighter as it gains, flickering as the carbon starts to simmer.
  const simmer = seg(a2, 0, boom), flick = simmer > 0 && e <= 0 ? 0.25 * simmer * (0.5 + 0.5 * Math.sin(time * 9) * Math.sin(time * 5.3)) : 0;
  if (e < 0.08) {
    // Where the disk's gas meets the surface it is stopped and heated.
    glow(wx, wy, U * 0.07, [[0, rgba(HOT, 0.45)], [1, rgba(HOT, 0)]], fed);
    star(wx, wy, U * lerp(0.03, 0.019, ease(a1)) * (1 + flick), mix(HOT, WHITE, a1 * 0.5 + simmer * 0.5), 1 + flick);
  }
  if (fed > 0) {
    disk(g, wx, wy, rd, SQUASH, time, fed, true, coolDisk(), -1);
    // The stream: gas let go at the point of the teardrop and followed under the pull of both stars as the
    // pair turns. It is flung to one side and lands on the near rim of the disk, the way the disk turns.
    const P = streamPath(M_GIANT, M_DWARF, 1, DISK * 0.96).map(([x, y]) => [wx - S + x * S, cy - y * S * SQUASH]);
    stream(g, P, U * 0.011, time, fed);
    // The hot spot where the stream strikes the disk.
    const [hx, hy] = P[P.length - 1];
    glow(hx, hy, U * 0.04, [[0, rgba(WHITE, 0.6)], [0.4, rgba(PALE, 0.28)], [1, rgba(PALE, 0)]], fed);
  }
  if (e > 0) blast(g, wx, wy, U, o);
}

function merge(g, cx, cy, U, o, time) {
  const { a1, a2, a3, boom, explodes } = o;
  const join = seg(a2, 0, boom);
  // The lighter dwarf is the wider one.
  const share = o.heavy / o.m;
  const rh = U * lerp(0.03, 0.02, clamp((o.heavy - 0.5) / 0.8)), rl = U * lerp(0.04, 0.026, clamp((o.light - 0.4) / 0.8));
  const sep = U * lerp(0.62, 0.1, ease(a1)) * (1 - join);
  // The orbit quickens as it shrinks.
  const ang = time * 0.6 + 9 * a1 * a1 + 14 * join;

  if (a2 < boom) {
    // Gravitational waves, which cannot be seen: a faint two-armed spiral that turns with the pair and winds
    // tighter as the two speed up, as on the pairs page.
    const loud = (0.35 + 0.65 * a1) * (1 - join), wave = U * lerp(0.5, 0.2, a1);
    g.lineWidth = 1.2;
    for (let arm = 0; arm < 2; arm++) {
      for (let k = 0; k < 60; k++) {
        const r0 = U * 0.14 + (k / 60) * U * 1.25, r1 = r0 + U * 1.25 / 60 + 0.5;
        const at = (r) => { const a = ang + arm * Math.PI - (r / wave) * TAU * 0.5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * SQUASH_M]; };
        const p = at(r0), q = at(r1);
        g.strokeStyle = rgba([160, 190, 255], 0.2 * loud * Math.sin(Math.PI * (k + 0.5) / 60));
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      }
    }
    const hx = cx - Math.cos(ang) * sep * (1 - share), hy = cy - Math.sin(ang) * sep * (1 - share) * SQUASH_M;
    const lx = cx + Math.cos(ang) * sep * share, ly = cy + Math.sin(ang) * sep * share * SQUASH_M;
    // The lighter one is pulled out into a trailing arm that winds into a hot disk around the heavier.
    const rd = U * lerp(0.05, 0.2, ease(join));
    if (join > 0) disk(g, hx, hy, rd, SQUASH_M, time * 1.6, join, false, hotDisk(), 1);
    star(lx, ly, rl * (1 - join * 0.9), HOT, 1 - join);
    star(hx, hy, rh * (1 + 0.5 * join), mix(HOT, WHITE, join), 1);
    if (join > 0) {
      disk(g, hx, hy, rd, SQUASH_M, time * 1.6, join, true, hotDisk(), 1);
      const vis = Math.sin(Math.PI * clamp(join * 1.15)) ** 0.7;
      for (let k = 0; k < 70; k++) {
        const s = frac(k / 70 + time * 0.5), a = ang - s * (0.9 + 5 * join) + (rand(k, 7) - 0.5) * 0.12;
        const rad = lerp(sep, rd * 0.6, s ** 0.7) * (1 + (rand(k, 8) - 0.5) * 0.14), size = rl * (1.5 - 0.8 * s);
        g.globalAlpha = clamp(vis * 0.42 * (1 - 0.7 * s));
        g.drawImage(dab(mix(HOT, [150, 180, 255], s)), hx + Math.cos(a) * rad - size, hy + Math.sin(a) * rad * SQUASH_M - size, 2 * size, 2 * size);
      }
      g.globalAlpha = 1;
    }
  } else if (explodes) {
    blast(g, cx, cy, U, o);
  } else {
    // One hot, fast-spinning white dwarf, with the last of the disk settling onto it.
    const calm = seg(a2, boom, 1), left = (1 - calm) * (1 - a3);
    disk(g, cx, cy, U * 0.2, SQUASH_M, time * 1.6, left, false, hotDisk(), 1);
    glow(cx, cy, U * lerp(0.3, 0.12, a3), [[0, rgba(HOT, 0.35)], [1, rgba(HOT, 0)]], 1 - a3 * 0.6);
    star(cx, cy, rh * lerp(1.5, 0.9, calm), mix(WHITE, HOT, a3), 1);
    disk(g, cx, cy, U * 0.2, SQUASH_M, time * 1.6, left, true, hotDisk(), 1);
  }
}

/** Draw the moment `o` (from model.js outcome()) in the part of the window between the panels. */
export function drawIa(ctx, w, h, o, time) {
  useCtx(ctx);
  const cx = w / 2, cy = h * 0.46, U = Math.min(w * 0.3, h * 0.52);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (o.route === 'feed') {
    // The line between the two is turned a little, so the picture is not flat across the window.
    ctx.translate(cx, cy); ctx.rotate(-0.1); ctx.translate(-cx, -cy);
    feed(ctx, cx, cy, U, o, time);
  } else merge(ctx, cx, cy, U, o, time);
  ctx.restore();
}
