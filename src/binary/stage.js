// Draws a pair of stars from above their orbit on the 2D stage: the two
// bodies, their paths around the balance point, the Roche lobes, and any gas
// passing between them. The gap between the two is always the same length on
// screen, so it is the stars that change size as you move them apart.

import { clamp, lerp, BONE, FAINT, GOLD, font, drawStar, drawHole, starRgb, rgba, label } from '../compare/common.js';
import { compact, streamPath } from './model.js';

const TAU = Math.PI * 2;
const MIN_PX = 2.6; // nothing is drawn smaller than this, so it can still be seen

/** A closed path through a lobe outline. `sign` is +1 for star 1 (pointing right), -1 for star 2. */
function lobePath(g, out, scale, sign) {
  g.beginPath();
  out.forEach((r, k) => {
    const th = (k / out.length) * TAU;
    const x = sign * r * scale * Math.cos(th), y = r * scale * Math.sin(th);
    if (k) g.lineTo(x, y); else g.moveTo(x, y);
  });
  g.closePath();
}

/** A star that fills its lobe: the teardrop itself, in the star's color. */
function teardrop(g, out, scale, sign, T) {
  const c = starRgb(T), reach = out[0] * scale;
  g.save();
  g.shadowColor = rgba(c, 0.55); g.shadowBlur = clamp(reach * 0.35, 6, 40);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, reach);
  gr.addColorStop(0, rgba(c.map((v) => v + (255 - v) * 0.3))); gr.addColorStop(0.6, rgba(c)); gr.addColorStop(1, rgba(c.map((v) => v * 0.72)));
  g.fillStyle = gr;
  lobePath(g, out, scale, sign); g.fill();
  g.restore();
}

/** A disk of gas circling an object, seen face-on: hot and pale inside, cooler and redder outside. */
function disk(g, x, y, rIn, rOut, time, dir, hot, alpha = 1) {
  if (rOut <= rIn + 0.5) return;
  const inner = hot ? [215, 232, 255] : [255, 236, 200], outer = hot ? [255, 150, 90] : [255, 120, 50];
  const gr = g.createRadialGradient(x, y, rIn, x, y, rOut);
  gr.addColorStop(0, rgba(inner, 0.5 * alpha)); gr.addColorStop(0.5, rgba(outer.map((v, i) => lerp(inner[i], v, 0.6)), 0.3 * alpha)); gr.addColorStop(1, rgba(outer, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, rOut, 0, TAU); g.arc(x, y, rIn, 0, TAU, true); g.fill();
  const n = Math.round(clamp(rOut / 6, 4, 9));
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), r = lerp(rIn * 1.15, rOut * 0.92, f);
    const a = dir * time * lerp(2.6, 0.7, f) + i * 2.4;
    g.strokeStyle = rgba(inner.map((v, k) => lerp(v, outer[k], f)), 0.16 * alpha);
    g.lineWidth = Math.max(0.8, (rOut - rIn) / n * 0.5);
    g.beginPath(); g.arc(x, y, r, a, a + dir * 1.8, dir < 0); g.stroke();
  }
}

/**
 * Draw the pair. s is the state, o what the model made of it, R the part of the window to draw in,
 * phase the angle of the pair in its orbit.
 */
export function drawPair(g, R, s, o, phase, time, names) {
  const cx = R.x + R.w / 2, cy = R.y + R.h * 0.46;
  const S = Math.min(R.w * 0.46, R.h * 0.4); // the gap between the two, in pixels
  const px = S / o.aR; // pixels per solar radius
  const mu2 = s.m2 / o.M, mu1 = 1 - mu2;
  const narrow = R.w < 520;

  // The paths each one takes around the balance point.
  g.lineWidth = 1; g.setLineDash([3, 5]); g.strokeStyle = 'rgba(190,205,240,.28)';
  for (const r of [mu2 * S, mu1 * S]) { if (r > 2) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); } }
  g.setLineDash([]);

  // Gravitational waves from two dead stars: a faint two-armed spiral, drawn stronger the closer they are to merging.
  if (o.cls === 'compact') {
    const strength = clamp(1.1 - Math.log10(Math.max(o.mergeYr, 1)) / 14, 0.12, 1);
    g.lineWidth = 1.2;
    for (let arm = 0; arm < 2; arm++) {
      g.beginPath();
      for (let k = 0; k <= 140; k++) {
        const r = S * 0.6 + k * (Math.max(R.w, R.h) * 0.7) / 140;
        const a = phase + arm * Math.PI - (r - S * 0.6) / (S * 0.42);
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (k) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = `rgba(160,190,255,${0.22 * strength})`; g.stroke();
    }
  }

  // Everything else is drawn in the frame that turns with the pair: star 1 at the origin, star 2 a gap to the right.
  g.save();
  g.translate(cx, cy); g.rotate(phase); g.translate(-mu2 * S, 0);

  const r1 = Math.max(o.R1 * px, MIN_PX), r2 = Math.max(o.R2 * px, MIN_PX);
  const xL = o.sh.xL * S;

  if (o.cls === 'envelope') {
    // The giant's envelope, with the companion inside it.
    const c = starRgb(o.T1), r = Math.min(r1, S * 2.6);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, rgba(c.map((v) => v + (255 - v) * 0.4), 0.95)); gr.addColorStop(0.12, rgba(c, 0.7)); gr.addColorStop(0.8, rgba(c, 0.42)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    // The wake the companion drags through the gas.
    // Drawn as a soft streak of stirred gas that widens and fades behind it, not a hard line.
    g.lineCap = 'butt';
    for (let i = 0, n = 28; i < n; i++) {
      const f = i / n, a0 = -0.05 - 1.25 * f, a1 = a0 - 1.25 / n - 0.004;
      g.strokeStyle = `rgba(255,226,190,${(0.3 * (1 - f) ** 1.6).toFixed(3)})`; g.lineWidth = 2.5 + 9 * f;
      g.beginPath(); g.arc(mu2 * S, 0, mu1 * S, a1, a0); g.stroke();
    }
  } else {
    // The Roche lobes.
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,198,92,.42)'; g.setLineDash([2, 4]);
    lobePath(g, o.sh.out1, S, 1); g.stroke();
    g.save(); g.translate(S, 0); lobePath(g, o.sh.out2, S, -1); g.stroke(); g.restore();
    g.setLineDash([]);
  }

  // Gas passing from one to the other. `from` is the donor. The flow is steady: seen in the frame that
  // turns with the pair, the stream keeps one fixed shape, and the whole pattern goes round with the orbit.
  const spots = [];
  const flow = (from) => {
    const to = from === 1 ? 2 : 1;
    const tx = to === 2 ? S : 0, rTo = to === 2 ? r2 : r1, kTo = to === 2 ? s.k2 : s.k1;
    const lobeTo = (to === 2 ? o.lobe2 : o.lobe1) * px;
    const q = (from === 1 ? s.m1 : s.m2) / (from === 1 ? s.m2 : s.m1);
    // Where the stream would settle into a circle around the receiving star (Frank, King & Raine).
    // A star wider than that is hit directly; a smaller one gathers a disk.
    const circ = (1 + q) * (0.5 - 0.227 * Math.log10(q)) ** 4 * S;
    const hasDisk = rTo < circ * 0.75;
    const rDisk = hasDisk ? Math.max(Math.min(lobeTo * 0.62, circ * 2.2), rTo * 1.6, 7) : rTo;
    const path = streamPath(s.m1, s.m2, from, (rDisk * 0.97) / S).map(([x, y]) => [x * S, y * S]);
    if (hasDisk) disk(g, tx, 0, rTo, rDisk, time, 1, compact(kTo) && kTo !== 'wd');
    // A ribbon that starts inside the donor (which is drawn over it), narrows as the gas speeds up, and fades as it lands.
    const from0 = starRgb(from === 1 ? o.T1 : o.T2), hot = [255, 232, 204];
    const w0 = clamp(S * 0.02, 2.2, 7), n = path.length - 1;
    const side = (k) => {
      const a = path[Math.max(k - 1, 0)], b = path[Math.min(k + 1, n)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = w0 * (1 - 0.6 * (k / n));
      return [(-(b[1] - a[1]) / d) * w, ((b[0] - a[0]) / d) * w];
    };
    for (let k = 0; k < n; k++) {
      const f = k / n, [ax, ay] = path[k], [bx, by] = path[k + 1], [nx, ny] = side(k), [mx, my] = side(k + 1);
      g.fillStyle = rgba(from0.map((v, i) => lerp(v, hot[i], Math.min(1, f * 1.4))), 0.9 * Math.min(1, (1 - f) * 5));
      g.beginPath(); g.moveTo(ax + nx, ay + ny); g.lineTo(bx + mx, by + my); g.lineTo(bx - mx, by - my); g.lineTo(ax - nx, ay - ny); g.fill();
    }
    // Soft knots carried along it, quicker as they fall.
    for (let k = 0; k < 6; k++) {
      const f = ((time * 0.3 + k / 6) % 1) ** 0.75, [x, y] = path[Math.min(n, Math.round(f * n))], r = w0 * (2.2 - f);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,244,228,${0.45 * Math.sin(Math.PI * f)})`); gr.addColorStop(1, 'rgba(255,220,180,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    spots.push(path[n]);
  };
  if (o.cls !== 'envelope' && o.cls !== 'contact') {
    if (o.over1) flow(1);
    if (o.over2) flow(2);
  }
  if (o.cls === 'wind') {
    // The wind blowing off the heavy star, and the small disk its companion gathers from it.
    g.strokeStyle = 'rgba(170,200,255,.22)'; g.lineWidth = 1; g.lineCap = 'round';
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * TAU + 0.11, f = (time * 0.35 + k * 0.37) % 1;
      const ra = r1 * (1.08 + 1.5 * f), rb = ra + r1 * 0.22;
      g.globalAlpha = 1 - f;
      g.beginPath(); g.moveTo(Math.cos(a) * ra, Math.sin(a) * ra); g.lineTo(Math.cos(a) * rb, Math.sin(a) * rb); g.stroke();
    }
    g.globalAlpha = 1;
    disk(g, S, 0, r2, Math.max(o.lobe2 * px * 0.3, 8), time, 1, true);
  }

  // The two bodies.
  const body = (k, kind, r, T, over, out, sign) => {
    if (o.cls === 'envelope' && k === 1) { drawStar(g, 0, 0, Math.max(MIN_PX * 1.6, r * 0.05), 30000); return; } // the giant's dense core
    if (kind === 'bh') { drawHole(g, 0, 0, Math.max(r, 3.2)); return; }
    if (over && o.cls !== 'envelope') { teardrop(g, out, S, sign, T); return; }
    drawStar(g, 0, 0, r, T);
  };
  body(1, s.k1, r1, o.T1, o.over1, o.sh.out1, 1);
  g.save(); g.translate(S, 0); body(2, s.k2, r2, o.T2, o.over2, o.sh.out2, -1); g.restore();

  // The hot spot where each stream lands.
  for (const [x, y] of spots) {
    const r = clamp(S * 0.045, 5, 13), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(0.4, 'rgba(255,225,190,.3)'); gr.addColorStop(1, 'rgba(255,200,150,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // The crossing point between the lobes.
  if (o.cls !== 'envelope') {
    g.fillStyle = GOLD; g.beginPath(); g.arc(xL, 0, 2.2, 0, TAU); g.fill();
  }
  g.restore();

  // Labels, upright. Positions of things in the turning frame, back in window coordinates.
  const at = (x) => [cx + Math.cos(phase) * (x - mu2 * S), cy + Math.sin(phase) * (x - mu2 * S)];
  const below = (x, r, lines) => {
    const [X, Y] = at(x);
    // Each name sits on the far side of its star from the balance point, and swings around with it.
    const out = x - mu2 * S >= 0 ? 1 : -1, dx = Math.cos(phase) * out, dy = Math.sin(phase) * out;
    g.font = lines[0][2];
    const half = g.measureText(lines[0][0]).width / 2;
    const d = Math.min(r, S * 0.6) * 1.12 + 16 + Math.abs(dx) * half + Math.abs(dy) * 4;
    const lx = clamp(X + dx * d, R.x + half + 4, R.x + R.w - half - 4), ly = clamp(Y + dy * d + 4, R.y + 14, R.y + R.h - 52 - (lines.length - 1) * 15);
    lines.forEach(([text, color, f], i) => label(g, text, lx, ly + i * 15, color, f));
  };
  // In a common envelope the first star is the haze around everything; what can be pointed at is its core.
  if (o.cls === 'envelope') below(0, 6, [[`${names[0]}’s core`, BONE, font(13, 500)]]);
  else below(0, Math.max(o.over1 ? o.sh.out1[36] * S : r1, 4), [[names[0], BONE, font(13, 500)]]);
  below(S, Math.max(o.over2 ? o.sh.out2[36] * S : r2, 4), [[names[1], BONE, font(13, 500)]]);

  // The balance point.
  g.strokeStyle = BONE; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx + 5, cy); g.moveTo(cx, cy - 5); g.lineTo(cx, cy + 5); g.stroke();
  if (!narrow && o.cls !== 'envelope') {
    const [lx, ly] = at(xL);
    if (Math.hypot(lx - cx, ly - cy) > 46) label(g, 'crossing point', lx, ly - 9, FAINT, font(11));
  }

  // The ruler: the gap between the two, which is always this long on screen.
  const ry = R.y + R.h - 42, x0 = cx - S / 2, x1 = cx + S / 2;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(x0, ry); g.lineTo(x0, ry + 6); g.lineTo(x1, ry + 6); g.lineTo(x1, ry); g.stroke();
  label(g, `the gap between them: ${names[2]}`, cx, ry + 22, BONE, font(12.5, 500));
  label(g, o.cls === 'envelope' ? `haze: the first star’s outer gas · dashed: the two orbits${narrow ? '' : ' · streak: the companion’s wake'}`
    : 'dashed gold: each one’s Roche lobe · cross: the balance point', cx, ry + 37, FAINT, font(11.5));
}
