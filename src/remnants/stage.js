// Draws on the 2D stage, over the 3D drawing of the remnant (body.js for a
// white dwarf or a neutron star, hole.js for a black hole): its ruler, and
// for a white dwarf Earth's outline. Each kind is drawn to its own scale.

import { DISK_OUT } from './hole.js';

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

// ---------- black hole: the ruler under the 3D drawing (hole.js) ----------

/** Pixels per GM/c² for a black hole drawn in this layout: its disk fills the room. */
export const holeScale = (L) => (L.room * 0.98) / DISK_OUT;

function blackHole(box, o) {
  const L = layout(box, 270), U = holeScale(L);
  ruler(L.cx, L.cy + Math.min(DISK_OUT * U * 0.85, L.room) + 14, o.gmKm / U, Math.min(160, L.room));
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
  else blackHole(box, o);
  g.restore();
}
