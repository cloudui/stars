// Sizes: the eight stars, a few familiar things and two black holes in one row, smallest to
// largest, all at one scale. The slider flies along the row, zooming out as
// the things get bigger, so each one in turn fills the same part of the view.

import { STARS } from '../data/index.js';
import { R_SUN_KM } from '../data/model.js';
import {
  $, clamp, lerp, sig, nf, BONE, DIM, FAINT, font, AU_KM, fmtKm, fmtYears, fmtRatio, versus, fmtTemp,
  put, putPanel, drawStar, drawHole, starRgb, rgba, label,
} from './common.js';

const km = (x) => x / R_SUN_KM;
const R_EARTH = km(6371);
// Mean radii from the NASA planetary fact sheets; Manhattan is 21.6 km end to end.
const REFS = [
  { name: 'Manhattan', sub: 'An island in New York', r: km(10.8), shape: 'bar', across: 'long' },
  { name: 'The Moon', sub: 'Earth’s moon', r: km(1737.4), rgb: [158, 158, 163] },
  { name: 'Earth', sub: 'Our planet', r: R_EARTH, rgb: [62, 112, 218] },
  { name: 'Jupiter', sub: 'The largest planet', r: km(69911), rgb: [209, 168, 128] },
  { name: 'Earth’s orbit', sub: 'The path Earth takes around the Sun', r: km(AU_KM), shape: 'ring', across: 'across' },
  { name: 'Jupiter’s orbit', sub: 'The path Jupiter takes around the Sun', r: km(5.2038 * AU_KM), shape: 'ring', across: 'across' },
  // Two supermassive black holes, drawn as their event horizons. The radius is the Schwarzschild
  // radius, 2.953 km for each solar mass, which assumes the hole does not spin; a spinning hole's
  // horizon is somewhat smaller. Sagittarius A*: 4.30 million solar masses, 8.28 kpc away (GRAVITY
  // Collaboration 2022). M87*: 6.5 billion solar masses, 16.8 Mpc away (Event Horizon Telescope
  // Collaboration 2019), uncertain by about a tenth.
  { name: 'Sagittarius A*', sub: 'The black hole at the center of our galaxy', r: km(2.953 * 4.297e6), hole: true, M: 4.297e6, far: '27,000 light-years' },
  { name: 'M87*', sub: 'The black hole at the center of the galaxy M87, the first ever photographed', r: km(2.953 * 6.5e9), hole: true, M: 6.5e9, far: '55 million light-years' },
];

let ui, mode = 'now';
let items = [], centers = [];
let p = 0, pT = 0, focus = -1;

/** The moment a star is widest. Where it holds that width for a while, the moment nearest today. */
function largest(st) {
  let max = 0;
  const samples = Array.from({ length: 501 }, (_, i) => st.stateAt(i / 500));
  for (const s of samples) if (!s.hole) max = Math.max(max, s.R);
  let best = null;
  for (const s of samples) {
    if (!s.hole && s.R >= max * 0.995 && (!best || Math.abs(s.u - st.nowU) < Math.abs(best.u - st.nowU))) best = s;
  }
  return Math.abs(best.u - st.nowU) < 0.003 ? st.today : best;
}
function when(st, s) {
  const dt = s.age - st.today.age;
  if (s === st.today) return 'today';
  return dt > 0 ? `in ${fmtYears(dt)}` : `${fmtYears(-dt)} ago`;
}

function build() {
  const keep = items[focus]?.name;
  const stars = STARS.map((st) => {
    const s = mode === 'now' ? st.today : largest(st);
    return {
      name: st.name, st, s, r: s.R, T: s.Teff,
      sub: mode === 'now' ? st.kind : `${s.phase.name}, ${when(st, s)}`,
      href: `star?star=${st.id}&u=${s.u.toFixed(3)}`,
    };
  });
  items = [...REFS, ...stars].sort((a, b) => a.r - b.r);
  // Each thing sits just clear of the one before it, so the next size up is always in view.
  centers = [0];
  for (let i = 1; i < items.length; i++) centers[i] = centers[i - 1] + items[i - 1].r * 1.6 + items[i].r;
  const at = Math.max(0, items.findIndex((it) => it.name === (keep || 'The Sun')));
  p = pT = at;
  focus = -1;
  $('rows').innerHTML = items.map((it, i) => `
    <li><button type="button" data-i="${i}" aria-pressed="false">
      <i style="background:${it.st ? rgba(starRgb(it.T)) : it.rgb ? rgba(it.rgb) : it.hole ? '#000' : 'none'};${it.st || it.rgb ? '' : `box-shadow:inset 0 0 0 1px ${it.hole ? '#ffab5c' : 'var(--faint)'}`}"></i>
      <span>${it.name}${it.st && mode !== 'now' ? `<small>${it.sub}</small>` : ''}</span>
      <em>${fmtKm(2 * it.r * R_SUN_KM)}</em>
    </button></li>`).join('');
}

function crossing(kmWide) {
  const s = kmWide / 299792.458;
  if (s < 1e-3) return `${sig(s * 1e6)} millionths of a second`;
  if (s < 1) return `${sig(s)} seconds`;
  if (s < 90) return `${sig(s)} seconds`;
  if (s < 5400) return `${sig(s / 60)} minutes`;
  return `${sig(s / 3600)} hours`;
}
function density(M, R) {
  const water = (M / R ** 3) * 1.41; // the Sun averages 1.41 times water
  if (water >= 0.05) return `${fmtRatio(water)}× water`;
  return `1/${fmtRatio(1.2e-3 / water)} of the air you breathe`;
}

function describe() {
  const it = items[focus], prev = items[focus - 1], next = items[focus + 1];
  const wide = 2 * it.r * R_SUN_KM;
  const parts = [];
  if (prev) parts.push(`${fmtRatio(it.r / prev.r)} times as wide as ${lower(prev.name)}, the next size down.`);
  if (next) parts.push(`${cap(lower(next.name))}, the next size up, is ${fmtRatio(next.r / it.r)} times as wide again.`);
  const vitals = [
    [it.across === 'long' ? 'Length' : 'Width', fmtKm(wide)],
    ['Light crosses it in', crossing(wide)],
  ];
  if (Math.abs(it.r - 1) > 0.005) vitals.push(['Next to the Sun', versus(it.r, 'its width')]);
  if (it.name !== 'Earth') vitals.push(['Next to Earth', versus(it.r / R_EARTH, 'its width')]);
  if (it.st) {
    vitals.push(['Mass', versus(it.s.M, 'the Sun')], ['Average density', density(it.s.M, it.r)], ['Surface', fmtTemp(it.T)]);
    vitals.push(['Look inside', `<a href="${it.href}">Open ${lower(it.name)}</a>`]);
  }
  if (it.hole) vitals.push(['Mass', versus(it.M, 'the Sun')], ['Distance from us', it.far]);
  put({
    title: it.name, sub: it.sub, text: parts.join(' '), vitals,
    honest: 'Everything on screen is at one scale, and the ruler at the top shows it. Only the glow around each star is added. Widths of the giants are uncertain by about a tenth, and Eta Carinae’s is the edge of its thick wind, not a surface. The black holes are drawn as their event horizons, the edge nothing comes back from, worked out from their mass as if they did not spin.',
  });
  for (const b of $('rows').querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === focus));
}
const lower = (n) => n.replace(/^The /, 'the ');
const cap = (n) => n[0].toUpperCase() + n.slice(1);

function niceKm(x) {
  const e = 10 ** Math.floor(Math.log10(x)), m = x / e;
  return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e;
}

export default {
  id: 'sizes', name: 'Sizes', tab: 'All sizes', sliderLabel: 'From smallest to largest',
  init(u) {
    ui = u;
    $('rows').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b || ui.view() !== this) return;
      pT = Number(b.dataset.i);
      ui.refresh();
    });
  },
  enter() {
    putPanel({
      title: 'Smallest to largest',
      hint: 'Drag the slider to fly along the row, or click anything here to go to it.',
      know: [
        '<b>A white dwarf is the size of Earth</b> but holds about as much mass as the Sun. A teaspoon of it would weigh several tons.',
        '<b>A neutron star is the size of a city</b> and heavier than the Sun: as dense as the nucleus of an atom.',
        '<b>Bigger is not heavier.</b> Betelgeuse is about 760 times wider than the Sun but only about 17 times its mass, so on average it is about 20,000 times thinner than the air you breathe.',
        '<b>The smallest stars are barely wider than Jupiter.</b> Proxima is about 1.5 times its width, with about 130 times its mass.',
        '<b>A black hole’s width is set by its mass alone:</b> about 6 km for each solar mass. Sagittarius A* holds 4.3 million Suns in a space only 18 times the Sun’s width. <a href="galaxy?part=center">Where it sits in the galaxy</a>.',
        '<b>The Sun will outgrow Earth’s orbit.</b> Switch to “At their largest” to see every star at the widest moment of its life.',
      ],
    });
    build();
  },
  value: () => pT / (items.length - 1),
  input(v) { pT = v * (items.length - 1); },
  out: () => items[Math.round(pT)]?.name || '',
  opts: () => [{ label: 'Today', on: mode === 'now' }, { label: 'At their largest', on: mode === 'max' }],
  opt(i) {
    const next = i === 0 ? 'now' : 'max';
    if (next === mode) return;
    mode = next;
    focus = Math.round(pT);
    build();
  },

  draw(g, R, time, dt, still) {
    p = still || Math.abs(pT - p) < 1e-4 ? pT : p + (pT - p) * Math.min(1, dt * 8);
    const f = Math.round(p);
    if (f !== focus) { focus = f; describe(); }

    // Units are solar radii. w is how many of them one pixel covers.
    const target = Math.min(R.w * 0.3, R.h * 0.26);
    const i = Math.min(Math.floor(p), items.length - 2), t = p - i;
    const wa = items[i].r / target, wb = items[i + 1].r / target;
    const w = Math.exp(lerp(Math.log(wa), Math.log(wb), t));
    // The view slides in step with how far it has zoomed out, the way a camera pulling back would.
    const c = lerp(centers[i], centers[i + 1], wb === wa ? t : (w - wa) / (wb - wa));
    const cx = R.x + R.w / 2, cy = R.y + R.h * 0.48;

    const seen = [];
    items.forEach((it, j) => {
      const x = cx + (centers[j] - c) / w, r = it.r / w;
      if (x - r * 2.2 - 8 > R.W || x + r * 2.2 + 8 < 0) return;
      seen.push({ it, j, x, r });
      if (r < 1) {
        g.fillStyle = 'rgba(239,232,216,.8)'; g.beginPath(); g.arc(x, cy, 1, 0, 7); g.fill();
      } else if (it.shape === 'bar') {
        g.strokeStyle = BONE; g.lineWidth = 1.5; g.beginPath();
        g.moveTo(x - r, cy); g.lineTo(x + r, cy);
        g.moveTo(x - r, cy - 5); g.lineTo(x - r, cy + 5); g.moveTo(x + r, cy - 5); g.lineTo(x + r, cy + 5);
        g.stroke();
      } else if (it.shape === 'ring') {
        g.strokeStyle = 'rgba(190,205,240,.55)'; g.lineWidth = 1.2; g.setLineDash([5, 6]);
        g.beginPath(); g.arc(x, cy, r, 0, 7); g.stroke(); g.setLineDash([]);
        // The Sun at its center, at the same scale.
        drawStar(g, x, cy, Math.max(1.2, 1 / w), 5772);
      } else if (it.hole) {
        drawHole(g, x, cy, r);
      } else if (it.st) {
        drawStar(g, x, cy, r, it.T);
      } else {
        const gr = g.createRadialGradient(x - r * 0.3, cy - r * 0.3, 0, x, cy, r);
        gr.addColorStop(0, rgba(it.rgb)); gr.addColorStop(1, rgba(it.rgb.map((v) => v * 0.45)));
        g.fillStyle = gr; g.beginPath(); g.arc(x, cy, r, 0, 7); g.fill();
      }
    });

    // Names: the one in focus first, then any other large enough to need one, if there is room.
    const placed = [];
    seen.sort((a, b) => (b.j === focus) - (a.j === focus) || b.r - a.r);
    for (const { it, j, x, r } of seen) {
      if (j !== focus && r < 14) continue;
      // A disk wider than the stage is named on whatever part of it shows; a small one only if it is on the stage.
      if (r < 70 ? x < R.x + 30 || x > R.x + R.w - 30 : x + r < R.x + 60 || x - r > R.x + R.w - 60) continue;
      const lx = clamp(r < 70 ? x : clamp(x, x - r + 70, x + r - 70), R.x + 70, R.x + R.w - 70);
      const flat = it.shape === 'bar' || r < 1;
      const ly = Math.min(cy + (flat ? 0 : r) + 26, R.y + R.h - 22);
      if (placed.some((q) => Math.abs(q[0] - lx) < 130 && Math.abs(q[1] - ly) < 34)) continue;
      placed.push([lx, ly]);
      label(g, it.name, lx, ly, BONE, font(13, 500));
      label(g, `${fmtKm(2 * it.r * R_SUN_KM)} ${it.across || 'wide'}`, lx, ly + 16, DIM, font(12));
    }

    // The ruler.
    const len = niceKm(120 * w * R_SUN_KM), px = len / R_SUN_KM / w, ry = R.y + 8;
    g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
    g.moveTo(cx - px / 2, ry); g.lineTo(cx - px / 2, ry + 6); g.lineTo(cx + px / 2, ry + 6); g.lineTo(cx + px / 2, ry);
    g.stroke();
    const au = len / AU_KM;
    label(g, len >= 1e7 ? `${fmtKm(len)} (${nf(sig(au), au < 1 ? 2 : 0)} AU)` : fmtKm(len), cx, ry + 22, BONE, font(12.5, 500));
    label(g, 'everything is at this one scale', cx, ry + 37, FAINT, font(11.5));
  },
};
