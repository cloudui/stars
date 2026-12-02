// Draws the last three acts of a star's life on a 2D canvas, with additive
// glows. p runs 0..1: the last act of the living star, the end, what is left.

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

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const r1 = rng(42);
const BLOBS = Array.from({ length: 70 }, () => ({ a: r1() * 6.283, rf: 0.72 + r1() * 0.36, size: 0.1 + r1() * 0.22, k: r1() }));
const SHARDS = Array.from({ length: 340 }, () => ({ a: r1() * 6.283, s: 0.35 + 0.65 * Math.pow(r1(), 0.5), len: 0.05 + r1() * 0.16, k: r1(), w: 0.6 + r1() * 1.6 }));

let g;
/** The drawing helpers below are shared with the Type Ia page, which sets the canvas to draw on here. */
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

export function clumps(x, y, r, colors, alpha, time) {
  for (const b of BLOBS) {
    const c = colors[Math.floor(b.k * colors.length)];
    const a = b.a + time * 0.01 * (b.k - 0.5);
    glow(x + Math.cos(a) * r * b.rf, y + Math.sin(a) * r * b.rf, r * b.size, [[0, rgba(c, 0.22)], [1, rgba(c, 0)]], alpha);
  }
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
  const giant = (heavy ? 0.5 : 0.42) * U;
  // The swelling, pulsing giant.
  const pulse = 1 + 0.035 * a1 * Math.sin(time * 1.6) * (1 - a2);
  const r = lerp(0.26 * U, giant, ease(a1)) * pulse;
  star(cx, cy, r * lerp(1, 1.15, a2), mix(ORANGE, RED, a1 * 0.5), 1 - clamp(a2 * 1.6));

  if (a2 > 0) {
    const grow = giant * (1 + 0.75 * a2 + 0.55 * a3);
    const vis = clamp(a2 * 3) * Math.pow(1 - a3, 1.3);
    g.save(); g.translate(cx, cy); g.rotate(-0.45); g.scale(1, 0.8);
    shell(0, 0, grow, heavy ? [255, 120, 70] : CRIMSON, vis * 0.9, 0.3);
    shell(0, 0, grow * 0.62, TEAL, vis, 0.45);
    glow(0, 0, grow * 0.5, [[0, rgba(TEAL, 0.25)], [1, rgba(TEAL, 0)]], vis);
    clumps(0, 0, grow * 0.86, [CRIMSON, AMBER, TEAL], vis, time);
    g.restore();
    // The exposed core.
    const wd = (heavy ? 0.016 : 0.022) * U;
    star(cx, cy, wd, mix(HOT, [255, 240, 220], a3), clamp(a2 * 2.5) * lerp(1, 0.8, a3));
  }
}

export function explosion(cx, cy, U, e, late, time, strength, palette) {
  // e: 0..1 through the blast; late: 0..1 through the aftermath.
  const flash = e < 0.1 ? e / 0.1 : Math.exp(-(e - 0.1) * 7);
  const R = U * (0.3 + 0.62 * Math.pow(e, 0.6)) * (1 + 0.14 * late);
  const vis = clamp(e * 8) * lerp(1, 0.5, late) * strength;
  shell(cx, cy, R * 1.04, mix(WHITE, BLUE, clamp(e * 2)), vis * (0.5 + flash), 0.12);
  g.lineCap = 'round';
  for (const s of SHARDS) {
    const c = mix(WHITE, palette[Math.floor(s.k * palette.length)], clamp(e * 2.4));
    const a = s.a + 0.04 * Math.sin(s.k * 40);
    const r1 = R * s.s, r0 = r1 * (1 - s.len * 2.2);
    g.strokeStyle = rgba(c, 0.5 * vis); g.lineWidth = s.w;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
  }
  clumps(cx, cy, R * 0.8, palette, vis * 0.9, time);
  glow(cx, cy, U * (0.35 + 1.5 * flash), [[0, rgba(WHITE, 1)], [0.2, rgba(WHITE, 0.75)], [0.55, rgba(BLUE, 0.2)], [1, rgba(BLUE, 0)]], flash * strength);
}

function supernova(cx, cy, U, p, time) {
  const a1 = seg(p, 0, 0.4), a2 = seg(p, 0.4, 0.7), a3 = seg(p, 0.7, 1);
  const r = lerp(0.48, 0.55, a1) * U * (1 + 0.02 * Math.sin(time * 1.1)) * (1 - 0.25 * seg(a2, 0, 0.08));
  star(cx, cy, r, RED, 1 - seg(a2, 0.04, 0.22));
  if (a2 > 0) explosion(cx, cy, U, a2, a3, time, 1, [AMBER, TEAL, CRIMSON, [255, 210, 150]]);
  if (a2 > 0.5) {
    // The pulsar: two beams swept round by its spin.
    const on = seg(a2, 0.5, 1), spin = time * 5;
    for (const side of [0, Math.PI]) {
      const a = 0.6 + side, sweep = Math.cos(spin + side * 0), len = U * 0.3 * Math.abs(sweep) + U * 0.02;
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
  const DUST = [255, 150, 90], WR = [150, 185, 255];
  let c, r0;
  if (t > 0.3) {
    // Blue supergiant, then a luminous blue variable throwing off lobes, then a stripped Wolf–Rayet core.
    const lbv = seg(a1, 0.35, 0.75), wr = ease(seg(a1, 0.75, 0.95));
    const burst = lbv > 0 && lbv < 1 ? Math.pow(Math.max(0, Math.sin(lbv * Math.PI * 3)), 2) : 0;
    c = mix(BLUE, WR, wr);
    r0 = lerp(0.36, 0.2, wr) * U * (1 + 0.1 * burst);
    if (lbv > 0) {
      // Twin lobes of ejected gas, like the nebula around Eta Carinae.
      const reach = U * (0.22 + 0.4 * lbv + 0.18 * wr), vis = clamp(lbv * 3) * (1 - fall) * lerp(1, 0.6, wr);
      g.save(); g.translate(cx, cy); g.rotate(-0.7);
      for (const s of [-1, 1]) {
        glow(s * reach * 0.62, 0, reach * 0.6, [[0, rgba(DUST, 0.1)], [0.7, rgba(DUST, 0.34)], [0.92, rgba([255, 190, 140], 0.42)], [1, rgba(DUST, 0)]], vis);
      }
      g.scale(0.25, 1); shell(0, 0, reach * 0.8, DUST, vis * 0.6, 0.5);
      g.restore();
    }
    if (wr > 0) shell(cx, cy, r0 * (1.6 + 0.5 * ((time * 0.5) % 1)), WR, wr * 0.5 * (1 - ((time * 0.5) % 1)) * (1 - fall), 0.5);
    star(cx, cy, r0 * (1 - fall), mix(c, WHITE, Math.max(fall * 0.5, burst * 0.5)), (1 - fall * 0.9) * (0.9 + 0.1 * burst));
  } else {
    // Red supergiant whose envelope blows away, leaving a Wolf–Rayet core.
    const strip = ease(seg(a1, 0.5, 0.8));
    c = mix(RED, WR, strip);
    r0 = lerp(0.5, 0.2, strip) * U;
    if (strip > 0) shell(cx, cy, U * (0.5 + 0.35 * seg(a1, 0.5, 1)), RED, strip * (1 - seg(a1, 0.8, 1) * 0.6) * 0.8 * (1 - fall), 0.4);
    star(cx, cy, r0 * (1 - fall) * (1 + 0.015 * Math.sin(time * 1.3)), mix(c, WHITE, fall * 0.5), 1 - fall * 0.9);
  }
  // The lighter ones manage a weak explosion before the rest falls back.
  if (a2 > 0.12) explosion(cx, cy, U, seg(a2, 0.12, 1), a3, time, lerp(0.6, 0.12, clamp(t * 1.6)), [AMBER, CRIMSON, [150, 170, 255]]);

  const on = ease(seg(a2, 0.4, 0.8));
  if (on <= 0) return;
  const rh = U * lerp(0.05, 0.085, t);
  const feed = lerp(1, 0.55, a3) * on; // gas falling back, dying down
  const disc = (front) => {
    g.save(); g.translate(cx, cy); g.rotate(-0.3); g.scale(1, 0.26);
    g.beginPath(); g.rect(-U, front ? 0 : -U, 2 * U, U); g.clip();
    for (let i = 0; i < 26; i++) {
      const rr = rh * lerp(1.5, 3.4, i / 25), a = time * (0.9 - i * 0.02) + i;
      g.strokeStyle = rgba(mix([255, 236, 200], [255, 120, 50], i / 25), 0.22 * feed);
      g.lineWidth = rh * 0.11;
      g.beginPath(); g.arc(0, 0, rr, a, a + 4.4); g.stroke();
    }
    g.restore();
  };
  disc(false);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000'; g.globalAlpha = on;
  g.beginPath(); g.arc(cx, cy, rh, 0, 7); g.fill();
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'lighter';
  // Light bent right round the hole.
  g.strokeStyle = rgba([255, 226, 180], 0.75 * feed); g.lineWidth = Math.max(1, rh * 0.07);
  g.beginPath(); g.arc(cx, cy, rh * 1.09, 0, 7); g.stroke();
  glow(cx, cy, rh * 2.4, [[0, rgba(AMBER, 0)], [0.42, rgba(AMBER, 0)], [0.5, rgba(AMBER, 0.3)], [1, rgba(AMBER, 0)]], feed);
  disc(true);
}

/** Draw the ending for a star whose fate is `fate`, a fraction t through that fate's mass range. */
export function drawEnding(ctx, w, h, fate, t, p, time) {
  g = ctx;
  const cx = w / 2, cy = h * 0.46, U = Math.min(w * 0.3, h * 0.52);
  g.save();
  g.globalCompositeOperation = 'lighter';
  if (fate.id === 'fade') fade(cx, cy, U, p);
  else if (fate.id === 'pn') nebula(cx, cy, U, p, time, false);
  else if (fate.id === 'edge') nebula(cx, cy, U, p, time, true);
  else if (fate.id === 'sn') supernova(cx, cy, U, p, time);
  else blackHole(cx, cy, U, p, time, t);
  g.restore();
}
