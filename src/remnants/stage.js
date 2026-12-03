// Draws on the 2D stage: a black hole seen from above its disk, and, over the
// 3D body of a white dwarf or a neutron star (body.js), its ruler and Earth's
// outline. Each is drawn to its own scale.

import { LAYERS } from './model.js';

const TAU = Math.PI * 2;
const BONE = '#efe8d8', DIM = '#a9b0c4', FAINT = '#6f7893', GOLD = '#ffc65c';
const font = (px, weight = 400) => `${weight} ${px}px "Instrument Sans Variable", system-ui, sans-serif`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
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

/** Where the drawing goes and how big it can be, leaving a column on the right for labels. */
export function layout(box, labelW) {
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

/**
 * Where a white dwarf or a neutron star sits in the box and how big it is drawn: the layout, its radius on screen
 * and the scale. The 3D body is drawn to this, and so are the ruler and Earth's outline.
 */
export function fit(box, o) {
  const L = layout(box, 270);
  if (o.kind === 'wd') {
    // The scale is set so a white dwarf of 0.6 Suns or lighter fills most of the room; heavier ones are drawn smaller.
    const pxPerKm = (L.room * 0.9) / Math.max(o.radiusKm, 8700);
    return { L, pxPerKm, R: Math.max(5, o.radiusKm * pxPerKm) };
  }
  const R = L.room * 0.62;
  return { L, pxPerKm: R / o.radiusKm, R };
}

// ---------- white dwarf and neutron star: what is drawn over the 3D body ----------

function whiteDwarf(box, o) {
  const { L, pxPerKm, R } = fit(box, o), { cx, cy } = L;
  const earth = EARTH_KM * pxPerKm;
  // Earth's outline, to the same scale, over the top.
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(120,170,255,.8)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(cx, cy, earth, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(140,185,255,.95)'; g.font = font(12); g.textAlign = 'center'; g.textBaseline = 'bottom';
  g.fillText('Earth’s outline, to the same scale', cx, cy - Math.max(earth, R) - 8);
  ruler(cx, cy + Math.max(R, earth) + 22, 1 / pxPerKm, Math.min(160, L.room));
}

function neutronStar(box, o) {
  const { L, pxPerKm, R } = fit(box, o);
  ruler(L.cx, L.cy + R + 22, 1 / pxPerKm, Math.min(160, L.room));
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
export function drawRemnant(ctx, box, o, time, s = 1) {
  g = ctx;
  g.save();
  g.beginPath(); g.rect(box.x0 - 12, box.y0 - 12, box.x1 - box.x0 + 24, box.y1 - box.y0 + 24); g.clip();
  // While one kind gives way to another (s under 1): everything fades, and a black hole shrinks to its center.
  g.globalAlpha = s;
  if (s < 1 && o.kind === 'bh') {
    const { cx, cy } = layout(box, 270);
    g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
  }
  if (o.kind === 'wd') whiteDwarf(box, o);
  else if (o.kind === 'ns') neutronStar(box, o);
  else blackHole(box, o, time);
  g.restore();
}
