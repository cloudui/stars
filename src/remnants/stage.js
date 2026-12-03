// Draws the remnant on the 2D stage: a white dwarf or a neutron star cut open
// to show its layers, or a black hole seen from above its disk. Each is drawn
// to its own scale, with a ruler; the white dwarf beside Earth's outline.

import { blackbody } from '../scene/color.js';
import { LAYERS } from './model.js';

const TAU = Math.PI * 2;
const BONE = '#efe8d8', DIM = '#a9b0c4', FAINT = '#6f7893', GOLD = '#ffc65c';
const font = (px, weight = 400) => `${weight} ${px}px "Instrument Sans Variable", system-ui, sans-serif`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const EARTH_KM = 6371;

let g;

/** A ruler of a round length in km, at most maxPx long, centered at (x, y). */
function ruler(x, y, kmPerPx, maxPx) {
  const raw = kmPerPx * maxPx, p = 10 ** Math.floor(Math.log10(raw));
  const km = [5, 2, 1].map((k) => k * p).find((k) => k <= raw) || p;
  const len = km / kmPerPx;
  g.strokeStyle = 'rgba(239,232,216,.55)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x - len / 2, y - 4); g.lineTo(x - len / 2, y); g.lineTo(x + len / 2, y); g.lineTo(x + len / 2, y - 4); g.stroke();
  g.fillStyle = DIM; g.font = font(12); g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText(`${km.toLocaleString('en-US')} km`, x, y + 5);
}

/** Split text into lines no wider than w pixels, in the current font. */
function wrap(text, w) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/**
 * Labels in a column to the right, each joined by a thin line to a point on the drawing.
 * items: [{ x, y, name, sub, color }]. Spread so they do not overlap; the subtitles wrap to the room there is.
 */
function labels(items, x, top, bottom, small, maxW, below = false) {
  const lh = small ? 13 : 15;
  g.font = font(small ? 11 : 12);
  const measure = (subs) => {
    for (const it of items) { it.lines = subs && it.sub ? wrap(it.sub, maxW).slice(0, 3) : []; it.h = lh + 4 + it.lines.length * (lh - 1) + 8; }
    return items.reduce((s, it) => s + it.h, 0);
  };
  let total = measure(true);
  // Where there is not room for the explanations, the names alone.
  if (total > bottom - top) total = measure(false);
  const want = items.reduce((s, it) => s + it.y, 0) / items.length;
  let y = below ? top : clamp(want - total / 2, top, Math.max(top, bottom - total));
  for (const it of items) { it.ly = y + lh; y += it.h; }
  items.forEach((it, i) => {
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    if (below) {
      // Under the drawing: a numbered marker just right of it, joined to its place by a thin line, and the same number by the name.
      const n = items.length, mx = below.mx, my = below.cy + (i - (n - 1) / 2) * Math.min(22, (2 * below.room) / n);
      g.strokeStyle = 'rgba(239,232,216,.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(mx - 7, my); g.stroke();
      g.fillStyle = it.color || BONE; g.beginPath(); g.arc(it.x, it.y, 1.8, 0, TAU); g.fill();
      for (const [px, py] of [[mx, my], [x - 14, it.ly - 4]]) {
        g.fillStyle = 'rgba(3,4,10,.8)'; g.beginPath(); g.arc(px, py, 7, 0, TAU); g.fill();
        g.strokeStyle = it.color || BONE; g.lineWidth = 1; g.stroke();
        g.fillStyle = BONE; g.font = font(9.5, 600); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(i + 1), px, py + 0.5);
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    } else {
      g.strokeStyle = 'rgba(239,232,216,.3)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(x - 14, it.ly - 4); g.lineTo(x - 6, it.ly - 4); g.stroke();
      g.fillStyle = it.color || BONE; g.beginPath(); g.arc(it.x, it.y, 2, 0, TAU); g.fill();
    }
    g.fillStyle = BONE; g.font = font(small ? 12 : 13, 600); g.fillText(it.name, x, it.ly);
    g.fillStyle = FAINT; g.font = font(small ? 11 : 12);
    it.lines.forEach((l, k) => g.fillText(l, x, it.ly + (k + 1) * (lh - 1)));
  });
}

/** A sphere's lit surface: a disk of color c, brighter in the middle. */
function sphere(x, y, r, c, glowAmt = 0.5) {
  if (glowAmt > 0) {
    const h = g.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6);
    h.addColorStop(0, rgba(c, 0.25 * glowAmt)); h.addColorStop(1, rgba(c, 0));
    g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 2.6, 0, TAU); g.fill();
  }
  const s = g.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  s.addColorStop(0, rgba(mix(c, [255, 255, 255], 0.5), 1)); s.addColorStop(0.75, rgba(c, 1)); s.addColorStop(1, rgba(mix(c, [0, 0, 0], 0.35), 1));
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}

/** One ring of the cutaway: the wedge (the upper-right quarter) between radii r0 and r1, filled with fill. */
function wedge(x, y, r0, r1, fill) {
  g.fillStyle = fill;
  g.beginPath(); g.arc(x, y, r1, -Math.PI / 2, 0); g.arc(x, y, r0, 0, -Math.PI / 2, true); g.closePath(); g.fill();
}
/** A point inside the wedge at radius r, for a label's line to land on. */
const anchor = (x, y, r, k = 0) => {
  const a = -Math.PI / 4 + (k - 0.5) * 0.35;
  return [x + r * Math.cos(a), y + r * Math.sin(a)];
};

/** Where the drawing goes and how big it can be, leaving a column on the right for labels. */
function layout(box, labelW) {
  const w = box.x1 - box.x0, h = box.y1 - box.y0;
  const small = w < 520;
  // A tall, narrow space (a phone): the drawing on top, the labels in a column under it.
  if (h > w * 1.1 && w < 560) {
    const room = Math.max(40, Math.min(w / 2 - 50, h * 0.24));
    const cx = box.x0 + w / 2 - 14, cy = box.y0 + room + 26;
    return { cx, cy, room, lx: box.x0 + 30, lw: w - 40, small, below: { top: cy + room + 46, mx: cx + room + 22, cy, room } };
  }
  const lw = Math.min(labelW, w * (small ? 0.46 : 0.4));
  const room = Math.max(40, Math.min((w - lw - 40) / 2, h / 2 - 34));
  const cx = box.x0 + (w - lw - 40) / 2, cy = box.y0 + h / 2 - 10;
  const lx = cx + room + 30;
  return { cx, cy, room, lx, lw: box.x1 - lx, small };
}

// ---------- white dwarf ----------

function whiteDwarf(box, o) {
  const L = layout(box, 250);
  // The scale is set so a white dwarf of 0.6 Suns or lighter fills most of the room; heavier ones are drawn smaller.
  const pxPerKm = (L.room * 0.9) / Math.max(o.radiusKm, 8700);
  const R = Math.max(5, o.radiusKm * pxPerKm), { cx, cy } = L;
  const earth = EARTH_KM * pxPerKm;

  const c = blackbody(o.T).map((v) => v * 255);
  sphere(cx, cy, R, c, clamp(o.T / 30000, 0.15, 1));

  // The layers, far thicker than they are, so they can be seen.
  // A helium white dwarf has no separate helium layer: its interior is helium, under a thicker hydrogen layer.
  const he = o.type === 'he';
  const rH = R, rHe = he ? R * 0.94 : R * 0.965, rCore = he ? rHe : R * 0.92;
  const coreHot = mix([255, 120, 40], [255, 240, 200], clamp((o.T - 4000) / 40000));
  const coreCol = { he: [255, 196, 120], co: coreHot, one: mix(coreHot, [200, 170, 255], 0.35) }[o.type];
  wedge(cx, cy, rHe, rH, rgba([150, 190, 255], 1));
  wedge(cx, cy, rCore, rHe, rgba([255, 230, 170], 1));
  const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rCore);
  cg.addColorStop(0, rgba(mix(coreCol, [255, 255, 255], 0.3), 1)); cg.addColorStop(1, rgba(coreCol, 1));
  wedge(cx, cy, 0, rCore, cg);
  const items = [];
  // The frozen part, by mass: it is drawn as the inner share of the radius that holds that share of the mass (roughly).
  const rX = o.crystal > 0 ? rCore * Math.pow(o.crystal, 0.5) : 0;
  if (rX > 0.5) {
    g.save();
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, rX, -Math.PI / 2, 0); g.closePath(); g.clip();
    g.fillStyle = 'rgba(205,228,255,.92)'; g.fillRect(cx, cy - rX, rX, rX);
    g.strokeStyle = 'rgba(90,120,190,.55)'; g.lineWidth = 0.8;
    const step = Math.max(3, R / 14);
    for (let d = -rX; d < rX * 2; d += step) {
      g.beginPath(); g.moveTo(cx + d, cy); g.lineTo(cx + d + rX, cy - rX); g.stroke();
      g.beginPath(); g.moveTo(cx + d, cy - rX); g.lineTo(cx + d + rX, cy); g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(3,4,10,.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy); g.lineTo(cx + R, cy); g.stroke();

  // Earth's outline, to the same scale, over the top.
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(120,170,255,.8)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(cx, cy, earth, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(140,185,255,.95)'; g.font = font(12); g.textAlign = 'center'; g.textBaseline = 'bottom';
  g.fillText('Earth’s outline, to the same scale', cx, cy - Math.max(earth, R) - 8);

  const [hx, hy] = anchor(cx, cy, (rH + rHe) / 2, 1.4);
  const [ex, ey] = anchor(cx, cy, (rHe + rCore) / 2, 0.9);
  const hl = he ? LAYERS.wd.hThick : LAYERS.wd.h;
  items.push({ x: hx, y: hy, name: hl[0], sub: hl[1], color: '#96beff' });
  if (!he) items.push({ x: ex, y: ey, name: LAYERS.wd.he[0], sub: LAYERS.wd.he[1], color: '#ffe6aa' });
  const core = LAYERS.wd.core[o.type];
  if (rX < rCore * 0.97) {
    const [kx, ky] = anchor(cx, cy, (rCore + rX) / 2, 0.5);
    items.push({ x: kx, y: ky, name: core[0], sub: core[1], color: rgba(coreCol, 1) });
  }
  if (rX > 0.5) {
    const [qx, qy] = anchor(cx, cy, rX * 0.55, 0.3);
    items.push({ x: qx, y: qy, name: `${LAYERS.wd.crystal[0]}: ${Math.round(o.crystal * 100)}% of the mass`, sub: LAYERS.wd.crystal[1], color: '#cde4ff' });
  }
  labels(items, L.lx, L.below ? L.below.top : box.y0 + 10, box.y1 - 10, L.small, L.lw, L.below);
  ruler(cx, cy + Math.max(R, earth) + 22, 1 / pxPerKm, Math.min(160, L.room));
}

// ---------- neutron star ----------

function neutronStar(box, o, time) {
  const L = layout(box, 270);
  const R = L.room * 0.62, { cx, cy } = L, km = R / o.radiusKm;
  const c = blackbody(Math.min(o.T, 40000)).map((v) => v * 255);

  // The magnetic axis leans 25 degrees from the spin axis and turns with the star.
  const spinRate = Math.min(1 / o.P, 0.35); // turns per second on screen, slowed down
  const phi = time * TAU * spinRate, tilt = 0.44;
  const ax = Math.sin(tilt) * Math.cos(phi), ay = -Math.cos(tilt), az = Math.sin(tilt) * Math.sin(phi);
  const mag = o.flavor === 'magnetar' ? clamp(Math.log10(o.B / 1e13) / 2, 0.2, 1) : 0.25;

  // Field lines: loops of a dipole around the magnetic axis, seen from the side.
  const fieldCol = o.flavor === 'magnetar' ? [200, 150, 255] : [140, 190, 255];
  const ang = Math.atan2(ax, -ay); // the axis's angle on screen
  g.save(); g.translate(cx, cy); g.rotate(ang);
  for (const Lr of [1.6, 2.3, 3.3, 4.6]) {
    for (const side of [1, -1]) {
      g.beginPath();
      for (let th = 0.02; th <= Math.PI - 0.02; th += 0.03) {
        const r = Lr * R * Math.sin(th) ** 2;
        if (r < R) continue;
        const px = side * r * Math.sin(th), py = -r * Math.cos(th);
        g.lineTo(px, py);
      }
      g.strokeStyle = rgba(fieldCol, (0.12 + 0.25 * mag) * (Lr < 3 ? 1 : 0.7)); g.lineWidth = o.flavor === 'magnetar' ? 1.4 : 1;
      g.stroke();
    }
  }
  g.restore();

  // Beams, from both magnetic poles, while they are on.
  const beam = (sgn) => {
    const front = sgn * az; // toward us is brighter
    const len = R * 3.2, wdt = 0.16;
    const dx = sgn * ax, dy = sgn * ay, n = Math.hypot(dx, dy) || 1;
    const ux = dx / n, uy = dy / n, foreshort = Math.max(0.25, Math.hypot(dx, dy));
    const gr = g.createLinearGradient(cx, cy, cx + ux * len, cy + uy * len);
    gr.addColorStop(0, `rgba(220,235,255,${0.55 + 0.35 * front})`); gr.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(cx + ux * R * 0.9, cy + uy * R * 0.9);
    g.lineTo(cx + (ux - uy * wdt) * len * foreshort, cy + (uy + ux * wdt) * len * foreshort);
    g.lineTo(cx + (ux + uy * wdt) * len * foreshort, cy + (uy - ux * wdt) * len * foreshort);
    g.closePath(); g.fill();
  };
  if (o.beams && o.flavor !== 'magnetar') { if (az < 0) { beam(1); } else { beam(-1); } }

  sphere(cx, cy, R, c, 0.7);

  // The layers, at their real depths for a star of this width (the pasta band is drawn at least 3 pixels thick).
  const r = (kmFromCenter) => kmFromCenter * km;
  const Rk = o.radiusKm;
  const rOuter = r(Rk - 0.4), rInner = r(Rk - 1.2), rPasta = rInner + Math.max(3, r(0.12));
  wedge(cx, cy, rOuter, R, 'rgb(170,170,190)');
  wedge(cx, cy, rPasta, rOuter, 'rgb(120,150,210)');
  wedge(cx, cy, rInner, rPasta, 'rgb(220,140,110)');
  const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rInner);
  cg.addColorStop(0, 'rgb(255,250,235)'); cg.addColorStop(1, 'rgb(255,190,120)');
  wedge(cx, cy, 0, rInner, cg);
  const rIn = o.inner * R;
  if (rIn > 2) {
    wedge(cx, cy, 0, rIn, 'rgba(60,40,90,.9)');
    g.setLineDash([3, 3]); g.strokeStyle = 'rgba(220,200,255,.8)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, rIn, -Math.PI / 2, 0); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(230,215,255,.9)'; g.font = font(Math.max(11, rIn * 0.5), 600); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', cx + rIn * 0.42, cy - rIn * 0.42);
  }
  g.strokeStyle = 'rgba(3,4,10,.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy); g.lineTo(cx + R, cy); g.stroke();
  // Behind the star, the beam pointing away is hidden; the one toward us is drawn over it.
  if (o.beams && o.flavor !== 'magnetar') { if (az < 0) beam(-1); else beam(1); }

  const T = LAYERS.ns, items = [];
  const at = (rad, k) => anchor(cx, cy, rad, k);
  let [x, y] = at(R, 1.7); items.push({ x, y, name: T.atmos[0], sub: T.atmos[1] });
  [x, y] = at((R + rOuter) / 2, 1.3); items.push({ x, y, name: T.outer[0], sub: T.outer[1], color: '#aaaabe' });
  [x, y] = at((rOuter + rPasta) / 2, 1.0); items.push({ x, y, name: T.inner[0], sub: T.inner[1], color: '#7896d2' });
  [x, y] = at((rPasta + rInner) / 2, 0.7); items.push({ x, y, name: T.pasta[0], sub: T.pasta[1], color: '#dc8c6e' });
  [x, y] = at((rInner + rIn) / 2, 0.45); items.push({ x, y, name: T.core[0], sub: T.core[1], color: '#ffd9a0' });
  if (rIn > 2) { [x, y] = at(rIn * 0.6, 0.1); items.push({ x, y, name: T.unknown[0], sub: T.unknown[1], color: '#d2c3ff' }); }
  labels(items, L.lx, L.below ? L.below.top : box.y0 + 10, box.y1 - 10, L.small, L.lw, L.below);
  ruler(cx, cy + R + 22, 1 / km, Math.min(160, L.room));
}

// ---------- black hole ----------

// Streaks in the disk, fixed for good so the disk does not flicker.
const STREAKS = Array.from({ length: 160 }, (_, i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  const f = s - Math.floor(s), f2 = (Math.sin(i * 78.233) * 12345.678) % 1;
  return { u: f, a0: Math.abs(f2) * TAU, len: 0.3 + 0.6 * ((f * 7) % 1), w: 0.6 + ((f * 13) % 1) * 1.6 };
});
const DISK_OUT = 8.5; // GM/c²

function blackHole(box, o, time) {
  const L = layout(box, 270);
  const { cx, cy } = L, U = (L.room * 0.98) / DISK_OUT; // pixels per GM/c²
  const geo = o.geo;

  // The disk, from the innermost stable orbit outward: hottest at its inner edge.
  const r0 = geo.isco * U, r1 = DISK_OUT * U;
  const dg = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
  dg.addColorStop(0, 'rgba(235,240,255,.95)'); dg.addColorStop(0.12, 'rgba(255,215,150,.85)');
  dg.addColorStop(0.45, 'rgba(255,140,60,.45)'); dg.addColorStop(1, 'rgba(180,50,30,0)');
  g.fillStyle = dg; g.beginPath(); g.arc(cx, cy, r1, 0, TAU); g.arc(cx, cy, r0, 0, TAU, true); g.fill();
  // Streaks orbit at the Kepler rate (faster inside), slowed down a great deal.
  g.lineCap = 'round';
  for (const s of STREAKS) {
    const rr = geo.isco + (DISK_OUT - geo.isco) * s.u ** 1.6;
    const w = 1.6 / Math.pow(rr / geo.isco, 1.5);
    const a = s.a0 - time * w, rad = rr * U;
    g.strokeStyle = `rgba(255,${200 + 50 * (1 - s.u) | 0},${150 + 100 * (1 - s.u) | 0},${0.35 * (1 - s.u * 0.8)})`;
    g.lineWidth = s.w;
    g.beginPath(); g.arc(cx, cy, rad, a, a + s.len / Math.max(1, rr / 3)); g.stroke();
  }
  g.lineCap = 'butt';

  // Ergosphere: in the equator it reaches 2 GM/c² whatever the spin, outside a horizon that shrinks as the spin grows.
  if (o.a > 0.02) {
    const eg = g.createRadialGradient(cx, cy, geo.horizon * U, cx, cy, geo.ergo * U);
    eg.addColorStop(0, `rgba(150,110,255,${0.35 * o.a})`); eg.addColorStop(1, 'rgba(150,110,255,0.04)');
    g.fillStyle = eg; g.beginPath(); g.arc(cx, cy, geo.ergo * U, 0, TAU); g.fill();
    g.setLineDash([2, 3]); g.strokeStyle = 'rgba(190,160,255,.6)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, geo.ergo * U, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  // Photon orbit (for light going the same way as the spin).
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(239,232,216,.65)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(cx, cy, geo.photon * U, 0, TAU); g.stroke(); g.setLineDash([]);
  // Innermost stable orbit.
  g.strokeStyle = GOLD; g.lineWidth = 1.5;
  g.beginPath(); g.arc(cx, cy, geo.isco * U, 0, TAU); g.stroke();
  // Horizon.
  g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, geo.horizon * U, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,190,120,.5)'; g.lineWidth = 1; g.stroke();

  const T = LAYERS.bh, items = [];
  const pt = (rad, deg) => [cx + rad * U * Math.cos(deg), cy + rad * U * Math.sin(deg)];
  let [x, y] = pt(geo.horizon * 0.5, -0.5); items.push({ x, y, name: T.horizon[0], sub: T.horizon[1], color: '#ffbe78' });
  if (o.a > 0.02) { [x, y] = pt((geo.horizon + geo.ergo) / 2, -0.25); items.push({ x, y, name: T.ergo[0], sub: T.ergo[1], color: '#be9fff' }); }
  [x, y] = pt(geo.photon, -0.05); items.push({ x, y, name: T.photon[0], sub: T.photon[1] });
  [x, y] = pt(geo.isco, 0.15); items.push({ x, y, name: T.isco[0], sub: T.isco[1], color: GOLD });
  [x, y] = pt((geo.isco + DISK_OUT) / 2, 0.4); items.push({ x, y, name: T.disk[0], sub: T.disk[1], color: '#ffa860' });
  labels(items, L.lx, L.below ? L.below.top : box.y0 + 10, box.y1 - 10, L.small, L.lw, L.below);
  ruler(cx, cy + Math.min(r1 * 0.85, L.room) + 14, o.gmKm / U, Math.min(160, L.room));
}

/** Draw the remnant `o` into the free part of the window, box = { x0, x1, y0, y1 }. */
export function drawRemnant(ctx, box, o, time) {
  g = ctx;
  g.save();
  g.beginPath(); g.rect(box.x0 - 12, box.y0 - 12, box.x1 - box.x0 + 24, box.y1 - box.y0 + 24); g.clip();
  if (o.kind === 'wd') whiteDwarf(box, o);
  else if (o.kind === 'ns') neutronStar(box, o, time);
  else blackHole(box, o, time);
  g.restore();
}
