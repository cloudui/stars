// Draws a star forming, in five acts, on a 2D canvas with additive glows.
// p runs 0..1: cloud, collapse, protostar, disk and jets, first light.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;

export const ACT_ENDS = [0.2, 0.4, 0.6, 0.8, 1];

const WHITE = [255, 255, 255];
const DUSTS = [[150, 78, 52], [110, 62, 84], [58, 78, 112], [168, 104, 62], [84, 52, 58]];
const EMBER = [255, 118, 58], JET = [150, 205, 255], PINK = [255, 92, 128];

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const r = rng(7);
const gauss = () => (r() + r() + r() - 1.5) * 1.15;
const CLOUD = Array.from({ length: 110 }, () => ({ x: gauss() * 1.25, y: gauss() * 0.8, size: 0.28 + r() * 0.45, c: DUSTS[Math.floor(r() * DUSTS.length)], a: 0.04 + r() * 0.045, ph: r() * 6.283 }));
const SIBLINGS = Array.from({ length: 9 }, () => ({ x: (r() - 0.5) * 2.5, y: (r() - 0.5) * 1.5, size: 0.5 + r(), hue: r() })).filter((s) => Math.hypot(s.x, s.y) > 0.6);
const RAIN = Array.from({ length: 46 }, () => ({ a: r() * 6.283, k: r(), len: 0.04 + r() * 0.06 }));

let g;

// The gas is large and soft: 110 overlapping glows, many screens' worth of
// blending per frame. Drawn at full resolution it made the page stutter, so it
// goes on a small offscreen canvas that is scaled up. Additive blending does
// not depend on order, so moving these glows to their own layer changes nothing.
const LOW = 0.5; // offscreen pixels per CSS pixel
let low, lowCtx;
function lowLayer(w, h) {
  const lw = Math.max(1, Math.round(w * LOW)), lh = Math.max(1, Math.round(h * LOW));
  if (!low) { low = document.createElement('canvas'); lowCtx = low.getContext('2d'); }
  if (low.width !== lw || low.height !== lh) { low.width = lw; low.height = lh; }
  lowCtx.setTransform(lw / w, 0, 0, lh / h, 0, 0);
  lowCtx.globalCompositeOperation = 'source-over';
  lowCtx.clearRect(0, 0, w, h);
  lowCtx.globalCompositeOperation = 'lighter';
  return lowCtx;
}

function glow(x, y, rad, stops, alpha = 1) {
  if (rad <= 0 || alpha <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.globalAlpha = clamp(alpha); g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  g.globalAlpha = 1;
}
function star(x, y, rad, c, bright = 1) {
  if (bright <= 0) return;
  glow(x, y, rad * 3.2, [[0, rgba(c, 0.32)], [0.36, rgba(c, 0.13)], [1, rgba(c, 0)]], bright);
  glow(x, y, rad, [[0, rgba(mix(c, WHITE, 0.85), 1)], [0.5, rgba(mix(c, WHITE, 0.35), 1)], [0.9, rgba(c, 0.92)], [1, rgba(c, 0)]], bright);
}

/**
 * o: { color: [r,g,b] of the finished star, heft: 0..1 from lightest to
 * heaviest, ignites: false for a brown dwarf }
 */
export function drawBirth(ctx, w, h, o, p, time) {
  g = ctx;
  const cx = w / 2, cy = h * 0.46, U = Math.min(w * 0.3, h * 0.52);
  const [, a2, a3, a4, a5] = ACT_ENDS.map((end, i) => seg(p, end - 0.2, end));
  const pull = 0.5 * ease(a2) + 0.25 * ease(a3) + 0.1 * a4; // how far the gas has fallen in
  const cleared = ease(a5) * (o.ignites ? lerp(0.55, 0.92, o.heft) : 0.3);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // The soft, wide glows, on the low-resolution layer.
  g = lowLayer(w, h);

  // The cloud. Gas near the middle falls in; the rest is blown away at the end.
  for (const b of CLOUD) {
    const d = Math.hypot(b.x, b.y);
    const near = clamp(1.3 - d);
    const k = 1 - pull * near;
    const push = 1 + cleared * 0.5 * (1 - near);
    const x = cx + (b.x * k * push + 0.03 * Math.sin(time * 0.1 + b.ph)) * U;
    const y = cy + (b.y * k * push + 0.03 * Math.cos(time * 0.08 + b.ph)) * U;
    const size = b.size * U * lerp(1, 0.7, pull * near);
    // Gas piling up in the middle would add up to white, so thin it out as it converges.
    glow(x, y, size, [[0, rgba(b.c, b.a * 1.6)], [0.5, rgba(b.c, b.a * 0.7)], [1, rgba(b.c, 0)]], (1 - cleared * (0.5 + 0.5 * near)) * (1 - 0.55 * pull * near));
  }
  // A massive newborn lights up what is left of the cloud.
  if (o.ignites && o.heft > 0.72) glow(cx, cy, U * 1.5, [[0, rgba(PINK, 0.2)], [0.5, rgba(PINK, 0.09)], [1, rgba(PINK, 0)]], ease(a5) * (o.heft - 0.72) * 3.4);
  // The dense core, then the cocoon around the protostar.
  glow(cx, cy, U * lerp(0.42, 0.26, a3), [[0, rgba([190, 60, 34], 0.3)], [0.5, rgba([150, 50, 40], 0.13)], [1, rgba([120, 40, 40], 0)]], ease(a2) * (1 - 0.75 * a4) * (1 - a5));

  g = ctx;
  g.drawImage(low, 0, 0, w, h);

  // Other clumps from the same cloud, which become the star's siblings.
  for (const s of SIBLINGS) {
    const lit = seg(a5, 0.2 + s.hue * 0.5, 0.7 + s.hue * 0.3);
    const c = mix(EMBER, s.hue < 0.6 ? [255, 190, 130] : s.hue < 0.85 ? [255, 240, 215] : [190, 212, 255], lit);
    const x = cx + s.x * U * (1 - 0.12 * pull), y = cy + s.y * U * (1 - 0.12 * pull);
    glow(x, y, U * 0.09 * s.size, [[0, rgba(EMBER, 0.4)], [1, rgba(EMBER, 0)]], ease(a2) * (1 - lit));
    star(x, y, U * 0.008 * (1 + s.size), c, lit);
  }

  // Gas raining onto the protostar.
  if (a3 > 0 && a4 < 1) {
    g.lineCap = 'round';
    for (const d of RAIN) {
      const f = 1 - ((time * 0.22 + d.k) % 1);
      const r1 = U * (0.1 + 0.42 * f), r0 = r1 + U * d.len;
      g.strokeStyle = rgba([255, 150, 96], 0.34 * a3 * (1 - a4) * (1 - f * 0.6)); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(cx + Math.cos(d.a) * r0, cy + Math.sin(d.a) * r0); g.lineTo(cx + Math.cos(d.a) * r1, cy + Math.sin(d.a) * r1); g.stroke();
    }
  }

  const tilt = -0.32;
  const discOn = ease(a4) * (o.ignites ? lerp(1, lerp(0.5, 0.12, o.heft), a5) : 1);
  const disc = (front) => {
    if (discOn <= 0) return;
    g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(1, 0.27);
    g.beginPath(); g.rect(-U * 2, front ? 0 : -U * 2, U * 4, U * 2); g.clip();
    for (let i = 0; i < 22; i++) {
      // Once the star is shining, gaps open where planets are forming.
      const gap = a5 > 0.4 && (i === 7 || i === 8 || i === 14) ? 1 - seg(a5, 0.4, 0.8) : 1;
      const rr = U * lerp(0.1, 0.46, i / 21), a = time * (0.5 - i * 0.015) + i * 1.7;
      g.strokeStyle = rgba(mix([255, 214, 160], [200, 96, 52], i / 21), 0.2 * discOn * gap);
      g.lineWidth = U * 0.02;
      g.beginPath(); g.arc(0, 0, rr, a, a + 5.2); g.stroke();
    }
    g.restore();
  };
  disc(false);

  // Twin jets along the spin axis.
  const jets = ease(seg(a4, 0.1, 0.7)) * (1 - seg(a5, 0.1, 0.7)) * (o.ignites ? 1 : 0.5);
  if (jets > 0) {
    for (const side of [-1, 1]) {
      const a = tilt - Math.PI / 2, len = U * 0.95 * ease(seg(a4, 0.1, 0.9)) * side;
      const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
      const gr = g.createLinearGradient(cx, cy, ex, ey);
      gr.addColorStop(0, rgba(JET, 0.75 * jets)); gr.addColorStop(1, rgba(JET, 0));
      g.strokeStyle = gr; g.lineWidth = U * 0.014;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
      for (let i = 0; i < 3; i++) {
        const f = (time * 0.25 + i / 3) % 1;
        glow(cx + Math.cos(a) * len * f, cy + Math.sin(a) * len * f, U * 0.035, [[0, rgba(mix(JET, WHITE, 0.5), 0.9)], [1, rgba(JET, 0)]], jets * (1 - f));
      }
      // Where the jet runs into the cloud.
      glow(ex, ey, U * 0.09, [[0, rgba([255, 130, 150], 0.5)], [1, rgba(PINK, 0)]], jets * seg(a4, 0.6, 1));
    }
  }

  // The protostar itself, flickering while it is young, then steady.
  if (a3 > 0) {
    const final = U * lerp(0.035, 0.085, o.heft);
    const rad = lerp(lerp(U * 0.085, U * 0.06, a4), final, ease(a5));
    let c = mix(EMBER, [255, 176, 96], a4);
    c = mix(c, o.ignites ? o.color : [178, 64, 70], ease(a5));
    const flicker = 1 - 0.14 * a4 * (1 - a5) * (0.5 + 0.5 * Math.sin(time * 7.3) * Math.sin(time * 2.1));
    const fadeOut = o.ignites ? 1 : lerp(1, 0.5, a5);
    star(cx, cy, rad, c, ease(clamp(a3 * 2)) * flicker * fadeOut);
    // The moment fusion catches.
    if (o.ignites) {
      const flash = Math.exp(-Math.pow((a5 - 0.3) / 0.12, 2));
      glow(cx, cy, U * 0.7, [[0, rgba(WHITE, 0.9)], [0.25, rgba(mix(o.color, WHITE, 0.5), 0.4)], [1, rgba(o.color, 0)]], flash * 0.8);
    }
  }
  disc(true);
  ctx.restore();
}
