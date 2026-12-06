// Draws the last three acts of a star's life on a 2D canvas, with additive light. p runs 0..1: the last act of
// the living star, the end, what is left.
//
// The gas is painted, not drawn with shapes (it was flat gradients and radial spikes until 2026-12-06). The
// textures are the ones the Type Ia and nebulae pages made, so one thing looks the same wherever it appears: a
// red giant's boiling surface, a supernova's cloud and threads, a disk whose inner rings turn faster, and the
// planetary nebula. Each is painted once from layered noise and then only placed, scaled, turned and tinted.
// Sizes, the clumps and threads, and how strongly the colors are told apart are illustration.

import { useCtx, glow, star, shell, clamp, lerp, seg, ease, mix, rgba, WHITE, RED, ORANGE, BLUE, HOT } from './stage.js';
import { giantTexture, GIANT_SPAN, diskRings, blastTextures, BLAST_SPAN, tinted, heat } from '../typeia/paint.js';
import { planetaryTexture, PN_SPAN } from '../nebula/stage.js';

const TAU = Math.PI * 2;
const LIMB = [225, 84, 36];

// --- textures, made when first needed and kept ---

const kept = {};
const keep = (key, make) => kept[key] || (kept[key] = make());
const small = () => innerWidth <= 860;
// giantTexture wants a Roche lobe's outline; a ball is the same distance all round.
const BALL = 0.4, ROUND = new Array(72).fill(BALL);
const giantTex = (v) => keep(`giant${v}`, () => giantTexture(ROUND, true, v, small() ? 300 : 512));
const blastTex = () => keep('blast', () => blastTextures(small() ? 420 : 720));
const diskTex = () => keep('disk', () => diskRings(6000, small() ? 256 : 400));
const pnTex = () => keep('pn', () => planetaryTexture(small() ? 420 : 720));
// Make them one at a time while the first act plays, so none is first needed in the middle of an explosion.
if (typeof window !== 'undefined') {
  const queue = [() => giantTex(0), () => giantTex(1), blastTex, pnTex, diskTex];
  const next = () => { const f = queue.shift(); if (f) { f(); setTimeout(next, 40); } };
  setTimeout(next, 60);
}

let g;

// --- the parts ---

/** A red giant or supergiant: dark toward its edge, mottled by a few huge convection cells that slowly change. */
function giant(x, y, r, time, alpha) {
  if (alpha <= 0 || r <= 0) return;
  const half = GIANT_SPAN / BALL * r, boil = 0.5 + 0.5 * Math.sin(time * 0.3);
  glow(x, y, r * 1.9, [[0, rgba(LIMB, 0.2)], [0.5, rgba(LIMB, 0.16)], [1, rgba(LIMB, 0)]], alpha);
  for (const v of [0, 1]) {
    g.globalAlpha = clamp(alpha * (v ? 1 - boil : boil));
    g.drawImage(giantTex(v), x - half, y - half, 2 * half, 2 * half);
  }
  g.globalAlpha = 1;
}

/** One of the blast's white layers, in color c, centered on (x, y) with its ragged edge near radius R. */
function gas(layer, x, y, R, c, alpha, turn = 0, sx = 1, sy = 1) {
  if (alpha <= 0.004 || R <= 0) return;
  const half = BLAST_SPAN * R, img = tinted(layer, rgba(c, 1));
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy);
  g.globalAlpha = clamp(alpha);
  g.drawImage(img, -half, -half, 2 * half, 2 * half);
  g.restore(); g.globalAlpha = 1;
}

/**
 * A core-collapse supernova. e: 0..1 through the blast; late: 0..1 through the aftermath. It starts as an opaque
 * blue-white ball and reddens as it cools; as the gas thins, its clumps and threads show through. The threads are
 * drawn once in each color of `palette`, turned to a different angle: different elements, made at different depths
 * of the star, glow in different colors and end up in different places.
 */
function explosion(cx, cy, U, e, late, strength, palette) {
  const flash = e < 0.1 ? e / 0.1 : Math.exp(-(e - 0.1) * 7);
  const R = U * (0.26 + 0.5 * e ** 0.6) * (1 + 0.12 * late);
  const vis = clamp(e * 8) * lerp(1, 0.55, late) * strength;
  const c = heat(lerp(15000, 4200, clamp(e * 1.25)), 2).map((v) => v * 255);
  const thin = ease(clamp((e - 0.18) / 0.6));
  const tex = blastTex();
  glow(cx, cy, R * 2, [[0, rgba(c, 0.22)], [0.4, rgba(c, 0.08)], [1, rgba(c, 0)]], vis);
  glow(cx, cy, R * 0.86, [[0, rgba(mix(c, WHITE, 0.6), 1)], [0.45, rgba(mix(c, WHITE, 0.2), 0.8)], [0.8, rgba(c, 0.35)], [1, rgba(c, 0)]], vis * (1 - thin) * 0.6);
  gas(tex.cloud, cx, cy, R, c, vis * (0.6 - 0.25 * thin));
  // Additive light: the layers together must stay short of white, or the colors are lost.
  const each = vis * thin * 1.5 / palette.length;
  palette.forEach((col, i) => gas(tex.threads, cx, cy, R * (1 - 0.07 * i), mix(col, WHITE, 0.12), each, 0.6 + i * 2.2));
  // The textures are shells with an empty middle (made for the Type Ia page); here the inside is full of slower gas.
  gas(tex.cloud, cx, cy, R * 0.5, c, vis * thin * 0.3, 1.9);
  gas(tex.threads, cx, cy, R * 0.46, mix(palette[0], WHITE, 0.2), each * 0.8, 4.1);
  // The shock running ahead of the gas.
  shell(cx, cy, R * 1.04, mix(WHITE, BLUE, clamp(e * 2)), vis * (0.08 + flash) * (1 - 0.7 * thin), 0.1);
  glow(cx, cy, U * (0.35 + 1.5 * flash), [[0, rgba(WHITE, 1)], [0.2, rgba(WHITE, 0.75)], [0.55, rgba(BLUE, 0.2)], [1, rgba(BLUE, 0)]], flash * strength);
}

/**
 * A disk of gas seen at a slant, with a hole of radius `inner` in its middle. `front` draws the near half. The rings
 * are put together once a frame on a small canvas of their own and the halves copied from it: clipping each ring on
 * the big canvas cost far more.
 */
let diskC = null, diskAt = NaN;
function disk(x, y, r, inner, squash, tilt, time, alpha, front) {
  if (alpha <= 0 || r <= 1) return;
  const rings = diskTex(), N = rings[0].canvas.width;
  if (!diskC) { diskC = document.createElement('canvas'); diskC.width = diskC.height = N; }
  if (diskAt !== time) {
    diskAt = time;
    const d = diskC.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, N, N);
    d.globalCompositeOperation = 'lighter';
    for (const ring of rings) {
      d.setTransform(1, 0, 0, 1, N / 2, N / 2); d.rotate((time * 0.13 * ring.rate) % TAU);
      d.drawImage(ring.canvas, -N / 2, -N / 2);
    }
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'destination-out';
    d.beginPath(); d.arc(N / 2, N / 2, inner / r * N / 2, 0, TAU); d.fill();
  }
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1, squash);
  g.globalAlpha = clamp(alpha);
  if (front) g.drawImage(diskC, 0, N / 2, N, N / 2, -r, 0, 2 * r, r);
  else g.drawImage(diskC, 0, 0, N, N / 2, -r, -r, 2 * r, r);
  g.restore(); g.globalAlpha = 1;
}

// --- the five endings ---

function fade(cx, cy, U, p) {
  const a1 = seg(p, 0, 0.4), a2 = ease(seg(p, 0.4, 0.7)), a3 = seg(p, 0.7, 1);
  let c = mix([255, 104, 58], [196, 216, 255], ease(a1));
  c = mix(c, WHITE, a2 * 0.6);
  c = mix(c, [255, 170, 110], a3);
  const r = lerp(lerp(0.17, 0.14, a1), 0.035, a2) * U;
  star(cx, cy, r, c, lerp(1, 0.85, a2) * lerp(1, 0.3, a3));
}

function nebula(cx, cy, U, p, time, heavy) {
  const a1 = seg(p, 0, 0.4), a2 = seg(p, 0.4, 0.7), a3 = seg(p, 0.7, 1);
  const full = (heavy ? 0.5 : 0.42) * U;
  // The swelling, pulsing giant.
  const pulse = 1 + 0.035 * a1 * Math.sin(time * 1.6) * (1 - a2);
  const r = lerp(0.26 * U, full, ease(a1)) * pulse;
  giant(cx, cy, r * lerp(1, 1.15, a2), time, 1 - clamp(a2 * 1.6));

  if (a2 > 0) {
    // The shell it threw off, spreading and thinning; the nebulae page's planetary nebula, at its prime.
    const R = full * (0.95 + 0.7 * a2 + 0.5 * a3), vis = clamp(a2 * 3) * (1 - a3) ** 1.3, half = PN_SPAN * R;
    g.save(); g.translate(cx, cy); g.rotate(-0.45); g.scale(1, 0.82);
    g.globalAlpha = clamp(vis);
    g.drawImage(pnTex(), -half, -half, 2 * half, 2 * half);
    g.restore(); g.globalAlpha = 1;
    // The exposed core.
    const wd = (heavy ? 0.016 : 0.022) * U;
    star(cx, cy, wd, mix(HOT, [255, 240, 220], a3), clamp(a2 * 2.5) * lerp(1, 0.8, a3));
  }
}

const SN_COLORS = [[255, 150, 60], [70, 215, 190], [230, 70, 90], [255, 214, 160]];
const WEAK_COLORS = [[255, 140, 50], [225, 60, 80], [150, 170, 255]];

function supernova(cx, cy, U, p, time) {
  const a1 = seg(p, 0, 0.4), a2 = seg(p, 0.4, 0.7), a3 = seg(p, 0.7, 1);
  const r = lerp(0.48, 0.55, a1) * U * (1 + 0.02 * Math.sin(time * 1.1)) * (1 - 0.25 * seg(a2, 0, 0.08));
  giant(cx, cy, r, time, 1 - seg(a2, 0.04, 0.22));
  if (a2 > 0) explosion(cx, cy, U, a2, a3, 1, SN_COLORS);
  if (a2 > 0.5) {
    // The pulsar: two beams swept round by its spin.
    const on = seg(a2, 0.5, 1), spin = time * 5;
    for (const side of [0, Math.PI]) {
      const a = 0.6 + side, len = U * 0.3 * Math.abs(Math.cos(spin)) + U * 0.02;
      const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      gr.addColorStop(0, rgba(HOT, 0.8 * on)); gr.addColorStop(1, rgba(HOT, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a - 0.07) * len, cy + Math.sin(a - 0.07) * len);
      g.lineTo(cx + Math.cos(a + 0.07) * len, cy + Math.sin(a + 0.07) * len); g.fill();
    }
    star(cx, cy, U * 0.012, HOT, on);
  }
}

function blackHole(cx, cy, U, p, time, t) {
  const a1 = seg(p, 0, 0.4), a2 = seg(p, 0.4, 0.7), a3 = seg(p, 0.7, 1);
  const fall = ease(seg(a2, 0, 0.45));
  const DUST = [255, 150, 90], PALE = [255, 200, 150], WR = [150, 185, 255];
  if (t > 0.3) {
    // Blue supergiant, then a luminous blue variable throwing off lobes, then a stripped Wolf–Rayet core.
    const lbv = seg(a1, 0.35, 0.75), wr = ease(seg(a1, 0.75, 0.95));
    const burst = lbv > 0 && lbv < 1 ? Math.max(0, Math.sin(lbv * Math.PI * 3)) ** 2 : 0;
    const c = mix(BLUE, WR, wr), r0 = lerp(0.36, 0.2, wr) * U * (1 + 0.1 * burst);
    if (wr > 0) shell(cx, cy, r0 * (1.6 + 0.5 * ((time * 0.5) % 1)), WR, wr * 0.5 * (1 - ((time * 0.5) % 1)) * (1 - fall), 0.5);
    star(cx, cy, r0 * (1 - fall), mix(c, WHITE, Math.max(fall * 0.5, burst * 0.5)), (1 - fall * 0.9) * (0.9 + 0.1 * burst));
    if (lbv > 0) {
      // Twin lobes of ejected gas and dust, like the nebula around Eta Carinae: mottled, with a thin skirt
      // around the waist.
      const reach = U * (0.4 + 0.3 * lbv + 0.16 * wr), vis = clamp(lbv * 3) * (1 - fall) * lerp(1, 0.6, wr);
      const tex = blastTex();
      g.save(); g.translate(cx, cy); g.rotate(-0.7);
      for (const s of [-1, 1]) {
        // The dust is in front of the star, so it covers it instead of adding to its light.
        glow(s * reach * 0.62, 0, reach * 0.62, [[0, rgba(DUST, 0.1)], [0.6, rgba(DUST, 0.07)], [1, rgba(DUST, 0)]], vis);
        g.globalCompositeOperation = 'source-over';
        gas(tex.cloud, s * reach * 0.62, 0, reach * 0.56, DUST, vis * 0.6, s > 0 ? 0.4 : 2.9, 1, 0.86);
        gas(tex.threads, s * reach * 0.62, 0, reach * 0.56, PALE, vis * 0.5, s > 0 ? 1.7 : 4.4, 1, 0.86);
        g.globalCompositeOperation = 'lighter';
      }
      g.scale(0.22, 1); gas(tex.cloud, 0, 0, reach * 0.62, DUST, vis * 0.12, 0.9);
      g.restore();
    }
  } else {
    // Red supergiant whose envelope blows away, leaving a Wolf–Rayet core.
    const strip = ease(seg(a1, 0.5, 0.8));
    const r0 = lerp(0.5, 0.2, strip) * U * (1 + 0.015 * Math.sin(time * 1.3)) * (1 - fall);
    if (strip > 0) {
      const out = U * (0.5 + 0.35 * seg(a1, 0.5, 1)), vis = strip * (1 - seg(a1, 0.8, 1) * 0.6) * (1 - fall);
      gas(blastTex().cloud, cx, cy, out, RED, vis * 0.5, 1.1);
      gas(blastTex().threads, cx, cy, out * 0.9, mix(RED, ORANGE, 0.4), vis * 0.25, 3.3);
    }
    giant(cx, cy, r0, time, (1 - strip) * (1 - fall * 0.9));
    star(cx, cy, r0, mix(mix(ORANGE, WR, strip), WHITE, fall * 0.5), strip * (1 - fall * 0.9));
  }
  // The lighter ones manage a weak explosion before the rest falls back.
  if (a2 > 0.12) explosion(cx, cy, U, seg(a2, 0.12, 1), a3, lerp(0.6, 0.12, clamp(t * 1.6)), WEAK_COLORS);

  const on = ease(seg(a2, 0.4, 0.8));
  if (on <= 0) return;
  const rh = U * lerp(0.05, 0.085, t);
  const feed = lerp(1, 0.55, a3) * on; // gas falling back, dying down
  disk(cx, cy, rh * 4, rh * 2.2, 0.42, -0.3, time, feed, false);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000'; g.globalAlpha = on;
  g.beginPath(); g.arc(cx, cy, rh, 0, 7); g.fill();
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'lighter';
  // Light bent right round the hole.
  g.strokeStyle = rgba([255, 226, 180], 0.75 * feed); g.lineWidth = Math.max(1, rh * 0.07);
  g.beginPath(); g.arc(cx, cy, rh * 1.09, 0, 7); g.stroke();
  glow(cx, cy, rh * 2.4, [[0, rgba([255, 140, 50], 0)], [0.42, rgba([255, 140, 50], 0)], [0.5, rgba([255, 140, 50], 0.3)], [1, rgba([255, 140, 50], 0)]], feed);
  disk(cx, cy, rh * 4, rh * 2.2, 0.42, -0.3, time, feed, true);
}

/** Draw the ending for a star whose fate is `fate`, a fraction t through that fate's mass range. */
export function drawEnding(ctx, w, h, fate, t, p, time) {
  g = ctx; useCtx(ctx);
  const cx = w / 2, cy = h * 0.46, U = Math.min(w * 0.3, h * 0.52);
  g.save();
  g.globalCompositeOperation = 'lighter';
  // Plain smoothing: the textures are soft noise, and 'high' cost two to seven times as much for no visible gain.
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
  if (fate.id === 'fade') fade(cx, cy, U, p);
  else if (fate.id === 'pn') nebula(cx, cy, U, p, time, false);
  else if (fate.id === 'edge') nebula(cx, cy, U, p, time, true);
  else if (fate.id === 'sn') supernova(cx, cy, U, p, time);
  else blackHole(cx, cy, U, p, time, t);
  g.restore();
}
