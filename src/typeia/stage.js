// Draws a Type Ia supernova on the 2D stage in three acts, with the same
// additive glows as the death page: the white dwarf gaining mass (from a
// companion, or from a second white dwarf), the runaway, and what is left.

import {
  useCtx, glow, star, explosion, clamp, lerp, seg, ease, mix, rgba,
  WHITE, RED, ORANGE, HOT, TEAL, AMBER,
} from '../death/stage.js';

const PALETTE = [AMBER, [255, 214, 150], [150, 190, 255], TEAL];
const TAU = Math.PI * 2;

const TILT = -0.25, SQUASH = 0.3;

/**
 * A disk of gas around a white dwarf, tilted toward us and turning counterclockwise:
 * hot and pale at the center, cooler and redder at the rim. `front` draws the near half.
 */
function disk(g, x, y, r0, r1, time, alpha, front) {
  if (alpha <= 0) return;
  g.save(); g.translate(x, y); g.rotate(TILT); g.scale(1, SQUASH);
  g.beginPath(); g.rect(-r1 * 1.2, front ? 0 : -r1 * 1.2, r1 * 2.4, r1 * 1.2); g.clip();
  const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1);
  gr.addColorStop(0, rgba([225, 236, 255], 0.55 * alpha)); gr.addColorStop(0.35, rgba([255, 214, 170], 0.36 * alpha));
  gr.addColorStop(0.8, rgba([255, 140, 70], 0.22 * alpha)); gr.addColorStop(1, rgba([255, 120, 50], 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0, 0, TAU, true); g.fill();
  // A few faint streaks, faster near the middle, to show it turning.
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const f = i / 8, rr = lerp(r0 * 1.3, r1 * 0.9, f), a = -time * lerp(2.4, 0.8, f) + i * 2.1;
    g.strokeStyle = rgba(mix([235, 242, 255], [255, 170, 100], f), 0.16 * alpha);
    g.lineWidth = Math.max(0.8, (r1 - r0) / 14);
    g.beginPath(); g.arc(0, 0, rr, a, a + 1.7); g.stroke();
  }
  g.restore();
}

/** A point on a cubic curve and the direction it is heading there. */
function cubic(P, t) {
  const u = 1 - t;
  const at = (k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k];
  const d = (k) => 3 * u * u * (P[1][k] - P[0][k]) + 6 * u * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k]);
  const dx = d(0), dy = d(1), n = Math.hypot(dx, dy) || 1;
  return [at(0), at(1), dx / n, dy / n];
}

function feed(g, cx, cy, U, o, time) {
  const { a1, a2, a3, boom } = o;
  const e = seg(a2, boom, 1); // through the blast
  const wx = cx + U * 0.3, wy = cy; // the white dwarf
  // The companion, a red giant. Once the dwarf is gone nothing holds it, and it carries on in a
  // straight line at the speed it was orbiting: steadily, from the moment of the blast.
  const fly = (e * 0.4 + a3 * 0.6) * (e > 0 ? 1 : 0);
  // We see the orbit tilted, so heading away along it reads as drifting up the screen and shrinking with distance.
  const gx = cx - U * 0.4 + fly * U * 0.05, gy = cy - fly * U * 0.24, gr = U * 0.28 * (1 - 0.42 * fly);
  const lit = clamp(e * 3) * (1 - a3 * 0.7); // the blast lighting the side that faces it
  const giant = mix(mix(ORANGE, RED, 0.45), WHITE, lit * 0.22);
  // Gas the blast strips from its outer layers, trailing away from the explosion.
  if (e > 0) glow(gx - gr * (0.5 + 0.9 * fly), gy, gr * (0.9 + 0.5 * fly), [[0, rgba(ORANGE, 0.22)], [1, rgba(ORANGE, 0)]], clamp(e * 4) * (1 - a3));
  star(gx, gy, gr * (1 + 0.012 * Math.sin(time * 1.4)), giant, 1 - a3 * 0.35);

  const fed = 1 - clamp(seg(a2, boom * 0.6, boom) + e * 4);
  const rd = U * 0.17, r0 = U * 0.03;
  if (fed > 0) disk(g, wx, wy, r0, rd, time, fed, false);
  // The dwarf itself: smaller and brighter as it gains, flickering as the carbon starts to simmer.
  const simmer = seg(a2, 0, boom), flick = simmer > 0 && e <= 0 ? 0.25 * simmer * (0.5 + 0.5 * Math.sin(time * 9) * Math.sin(time * 5.3)) : 0;
  if (e < 0.08) star(wx, wy, U * lerp(0.03, 0.019, ease(a1)) * (1 + flick), mix(HOT, WHITE, a1 * 0.5 + simmer * 0.5), 1 + flick);
  if (fed > 0) {
    disk(g, wx, wy, r0, rd, time, fed, true);
    // The stream. The giant is drawn out to a point toward the dwarf; gas leaves from the tip, is
    // turned aside by the spin of the pair, and slides into the near edge of the disk the way the disk turns.
    const tip = [gx + gr * 1.24, gy];
    const A = 0.5 * Math.PI, ct = Math.cos(TILT), st = Math.sin(TILT);
    const rim = (x, y) => [x * ct - y * SQUASH * st, x * st + y * SQUASH * ct];
    const [ex, ey] = rim(rd * 0.93 * Math.cos(A), rd * 0.93 * Math.sin(A));
    const [vx, vy] = rim(Math.sin(A), -Math.cos(A));
    const vn = Math.hypot(vx, vy), reach = (wx + ex - tip[0]) * 0.45;
    const P = [tip, [tip[0] + reach, tip[1]], [wx + ex - (vx / vn) * reach, wy + ey - (vy / vn) * reach], [wx + ex, wy + ey]];
    // The point of the teardrop and the stream are one shape: the giant's surface is drawn out toward
    // the dwarf, narrows to the width of the stream, and carries on as a ribbon that thins and fades
    // into the disk. Its color fades in from the giant's edge, so there is no seam where they join.
    const N = 30, w0 = U * 0.016, upper = [], lower = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N, [x, y, dx, dy] = cubic(P, t), w = w0 * (1 - t) ** 0.8 + U * 0.0015;
      upper.push([x + dy * w, y - dx * w]); lower.push([x - dy * w, y + dx * w]);
    }
    const th = 0.6, rr = gr * 0.9;
    const fill = g.createLinearGradient(gx + gr * 0.8, gy, wx + ex, wy + ey);
    const span = wx + ex - (gx + gr * 0.8), stop = (x) => clamp((x - (gx + gr * 0.8)) / span);
    fill.addColorStop(0, rgba(giant, 0)); fill.addColorStop(stop(gx + gr), rgba(giant, 0.9 * fed));
    fill.addColorStop(stop(tip[0]) , rgba(giant, 0.85 * fed)); fill.addColorStop(0.8, rgba([255, 226, 190], 0.75 * fed));
    fill.addColorStop(1, rgba([255, 236, 210], 0));
    g.fillStyle = fill; g.beginPath();
    g.moveTo(gx + rr * Math.cos(th), gy - rr * Math.sin(th));
    g.quadraticCurveTo(gx + gr * 1.03, gy - w0 * 1.6, upper[0][0], upper[0][1]);
    upper.forEach(([x, y]) => g.lineTo(x, y));
    lower.reverse().forEach(([x, y]) => g.lineTo(x, y));
    g.quadraticCurveTo(gx + gr * 1.03, gy + w0 * 1.6, gx + rr * Math.cos(th), gy + rr * Math.sin(th));
    g.arc(gx, gy, rr, th, -th, true); g.fill();
    // Fainter knots moving along it, speeding up as they fall.
    for (let k = 0; k < 7; k++) {
      const t = ((time * 0.3 + k / 7) % 1) ** 0.7, [x, y] = cubic(P, t);
      glow(x, y, w0 * (1.9 - t), [[0, rgba([255, 240, 220], 0.4)], [1, rgba([255, 200, 150], 0)]], fed * Math.sin(Math.PI * t));
    }
    // The hot spot where the stream meets the disk.
    glow(wx + ex, wy + ey, U * 0.035, [[0, rgba(WHITE, 0.55)], [0.4, rgba([255, 220, 180], 0.25)], [1, rgba([255, 200, 150], 0)]], fed);
  }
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
