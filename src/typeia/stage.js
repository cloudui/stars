// Draws a Type Ia supernova on the 2D stage in three acts, with the same
// additive glows as the death page: the white dwarf gaining mass (from a
// companion, or from a second white dwarf), the runaway, and what is left.

import {
  useCtx, glow, star, explosion, clamp, lerp, seg, ease, mix, rgba,
  WHITE, RED, ORANGE, HOT, TEAL, AMBER,
} from '../death/stage.js';

const PALETTE = [AMBER, [255, 214, 150], [150, 190, 255], TEAL];
const TAU = Math.PI * 2;

/** A disk of gas around a white dwarf, tilted toward us. `front` draws the near half. */
function disk(g, x, y, r0, r1, time, alpha, front) {
  g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(1, 0.3);
  g.beginPath(); g.rect(-r1 * 1.2, front ? 0 : -r1 * 1.2, r1 * 2.4, r1 * 1.2); g.clip();
  for (let i = 0; i < 22; i++) {
    const f = i / 21, rr = lerp(r0, r1, f), a = time * lerp(2.2, 0.7, f) + i * 1.7;
    g.strokeStyle = rgba(mix([225, 236, 255], [255, 130, 60], f), 0.3 * alpha);
    g.lineWidth = Math.max(1, (r1 - r0) / 22 * 0.9);
    g.beginPath(); g.arc(0, 0, rr, a, a + 4.2); g.stroke();
  }
  g.restore();
}

function feed(g, cx, cy, U, o, time) {
  const { a1, a2, a3, boom } = o;
  const e = seg(a2, boom, 1); // through the blast
  const wx = cx + U * 0.3, wy = cy; // the white dwarf
  // The companion, a red giant, which is flung away once the dwarf is gone.
  const away = ease(a3) * U * 0.45;
  const gx = cx - U * 0.4 - away * 0.25, gy = cy + away, gr = U * 0.28;
  const lit = clamp(e * 3) * (1 - a3 * 0.7); // the blast lighting the side that faces it
  star(gx, gy, gr * (1 + 0.012 * Math.sin(time * 1.4)), mix(mix(ORANGE, RED, 0.45), WHITE, lit * 0.22), 1 - a3 * 0.35);

  const fed = 1 - clamp(seg(a2, boom * 0.6, boom) + e * 4);
  if (fed > 0) {
    // The stream from the giant, turned aside by the spin of the pair, and the disk it feeds.
    const rd = U * 0.17;
    g.lineCap = 'round';
    const draw = (width, color, dash) => {
      g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash ? [7, 8] : []); g.lineDashOffset = -time * 40;
      g.beginPath(); g.moveTo(gx + gr * 0.93, gy);
      g.quadraticCurveTo(lerp(gx + gr, wx, 0.6), wy + U * 0.02, wx - rd * 0.7, wy - rd * 0.19);
      g.stroke(); g.setLineDash([]);
    };
    draw(U * 0.03, rgba(ORANGE, 0.22 * fed), false);
    draw(Math.max(1.2, U * 0.008), rgba([255, 226, 190], 0.8 * fed), true);
    disk(g, wx, wy, U * 0.03, rd, time, fed, false);
  }
  // The dwarf itself: smaller and brighter as it gains, flickering as the carbon starts to simmer.
  const simmer = seg(a2, 0, boom), flick = simmer > 0 && e <= 0 ? 0.25 * simmer * (0.5 + 0.5 * Math.sin(time * 9) * Math.sin(time * 5.3)) : 0;
  if (e < 0.08) star(wx, wy, U * lerp(0.03, 0.019, ease(a1)) * (1 + flick), mix(HOT, WHITE, a1 * 0.5 + simmer * 0.5), 1 + flick);
  if (fed > 0) disk(g, wx, wy, U * 0.03, U * 0.17, time, fed, true);
  if (e > 0) explosion(wx, wy, U, e, a3, time, 1, PALETTE);
}

function merge(g, cx, cy, U, o, time) {
  const { a1, a2, a3, boom, explodes } = o;
  const join = seg(a2, 0, boom), e = explodes ? seg(a2, boom, 1) : 0;
  // The lighter dwarf is the wider one.
  const share = o.heavy / o.m;
  const rh = U * lerp(0.03, 0.02, clamp((o.heavy - 0.5) / 0.8)), rl = U * lerp(0.04, 0.026, clamp((o.light - 0.4) / 0.8));
  const sep = U * lerp(0.62, 0.1, ease(a1)) * (1 - join);
  // The orbit quickens as it shrinks.
  const ang = time * 0.6 + 9 * a1 * a1 + 14 * join;

  if (a2 < boom) {
    // Gravitational waves: faint rings moving outward, closer together as the two speed up.
    for (let k = 0; k < 5; k++) {
      const f = (time * (0.12 + 0.3 * a1) + k / 5) % 1;
      g.strokeStyle = rgba([160, 190, 255], 0.16 * (1 - f) * (0.4 + 0.6 * a1) * (1 - join));
      g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, U * (0.2 + 0.9 * f), 0, TAU); g.stroke();
    }
    const hx = cx - Math.cos(ang) * sep * (1 - share), hy = cy - Math.sin(ang) * sep * (1 - share) * 0.55;
    const lx = cx + Math.cos(ang) * sep * share, ly = cy + Math.sin(ang) * sep * share * 0.55;
    // The lighter one is drawn out into a stream and then a disk around the heavier.
    if (join > 0) disk(g, hx, hy, rh * 1.3, U * lerp(0.05, 0.2, ease(join)), time * 2, join, false);
    star(lx, ly, rl * (1 - join * 0.9), HOT, 1 - join);
    star(hx, hy, rh * (1 + 0.5 * join), mix(HOT, WHITE, join), 1);
    if (join > 0) disk(g, hx, hy, rh * 1.3, U * lerp(0.05, 0.2, ease(join)), time * 2, join, true);
  } else if (explodes) {
    explosion(cx, cy, U, e, a3, time, 1, PALETTE);
  } else {
    // One hot, fast-spinning white dwarf, with the last of the disk settling onto it.
    const calm = seg(a2, boom, 1), left = (1 - calm) * (1 - a3);
    disk(g, cx, cy, rh * 1.4, U * 0.2, time * 2, left, false);
    glow(cx, cy, U * lerp(0.3, 0.12, a3), [[0, rgba(HOT, 0.35)], [1, rgba(HOT, 0)]], 1 - a3 * 0.6);
    star(cx, cy, rh * lerp(1.5, 0.9, calm), mix(WHITE, HOT, a3), 1);
    disk(g, cx, cy, rh * 1.4, U * 0.2, time * 2, left, true);
  }
}

/** Draw the moment `o` (from model.js outcome()) in the part of the window between the panels. */
export function drawIa(ctx, w, h, o, time) {
  useCtx(ctx);
  const cx = w / 2, cy = h * 0.46, U = Math.min(w * 0.3, h * 0.52);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (o.route === 'feed') feed(ctx, cx, cy, U, o, time); else merge(ctx, cx, cy, U, o, time);
  ctx.restore();
}
