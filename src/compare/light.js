// Brightness: how bright each star looks from Earth (apparent magnitude)
// against how bright it really is (absolute magnitude, its brightness from 10
// parsecs). The slider moves all nine to one distance, so the only thing
// left to tell them apart is the light they give off.
//
// Magnitudes are for visible light, and absolute magnitudes come straight
// from the apparent magnitude and the distance, with no correction for dust.

import { STARS } from '../data/index.js';
import { R_SUN_KM } from '../data/model.js';
import {
  $, clamp, lerp, BONE, DIM, FAINT, font, LY_KM, AU_LY, PC_LY, fmtDist, fmtMag, fmtRatio,
  put, putPanel, drawStar, starRgb, rgba, label,
} from './common.js';

const TEN_PC = 10 * PC_LY;
const D_LO = Math.log(AU_LY), D_HI = Math.log(1e5);
const M_TOP = -43, M_BOTTOM = 36;

const NAMES = { sun: 'Sun', proxima: 'Proxima', sirius: 'Sirius A', siriusb: 'Sirius B', betelgeuse: 'Betelgeuse', arcturus: 'Arcturus', deltacep: 'Delta Cephei', crab: 'Crab Pulsar', eta: 'Eta Carinae' };
const COLS = [...STARS].sort((a, b) => a.distLy - b.distLy || a.vmag - b.vmag).map((st) => ({
  st, name: NAMES[st.id],
  abs: st.vmag - 5 * Math.log10(st.distLy / TEN_PC),
  rLy: (st.today.R * R_SUN_KM) / LY_KM,
  cur: Math.log(st.distLy), // where it is drawn, as the log of its distance; eases toward the target
}));
// Things to measure against. Approximate.
const MARKS = [
  [-26.7, 'The Sun in our sky', 'The Sun'], [-12.7, 'The full Moon', 'Full Moon'], [-4.6, 'Venus at its brightest', 'Venus'],
  [6, 'Faintest the eye can see', 'Eye’s limit'], [10, 'Binoculars', 'Binoculars'], [31, 'Hubble’s limit', 'Hubble'],
];

let ui, same = false, D = TEN_PC;

const distOf = (c) => (same ? D : c.st.distLy);
const magAt = (c, ly) => c.abs + 5 * Math.log10(ly / TEN_PC);
const inside = (c, ly) => ly < c.rLy;
function seen(m) {
  if (m < -4.5) return 'visible in daylight';
  if (m <= 6) return 'naked eye';
  if (m <= 10) return 'needs binoculars';
  return 'needs a telescope';
}

function describe() {
  const now = COLS.map((c) => ({ ...c, d: distOf(c), m: magAt(c, distOf(c)), in: inside(c, distOf(c)) }));
  const out = now.filter((c) => !c.in).sort((a, b) => a.m - b.m);
  const top = out[0], low = out[out.length - 1];
  const swallowed = now.filter((c) => c.in).map((c) => c.name);
  let title = 'As seen from Earth', sub = 'each star at its real distance';
  if (same) {
    const ten = Math.abs(Math.log(D / TEN_PC)) < 0.02;
    title = ten ? 'All at 10 parsecs' : D < 0.01 ? 'All where the Sun is' : `All ${fmtDist(D)} away`;
    sub = ten ? 'the standard distance: this is absolute magnitude' : D < 0.01 ? `${fmtDist(D).replace(', where the Sun is', '')} from each star` : 'the same distance for every star';
  }
  put({
    title, sub,
    text: '<b>Apparent magnitude</b> is how bright a star looks from here. <b>Absolute magnitude</b> is how bright it would look from 10 parsecs (32.6 light-years), which puts every star on an equal footing. The scale runs backwards: smaller numbers are brighter. Five magnitudes is exactly 100 times the light, so one magnitude is about 2.5 times.'
      + (swallowed.length ? ` At this distance you would be inside ${swallowed.join(' and ')}.` : ''),
    vitals: [
      ['Brightest', `${top.name}, ${fmtMag(top.m)}`],
      ['Faintest', `${low.name}, ${fmtMag(low.m)}`],
      ['Brightest against faintest', `${fmtRatio(10 ** (0.4 * (low.m - top.m)))}×`],
      ['Naked-eye stars', `${out.filter((c) => c.m <= 6).length + swallowed.length} of ${out.length + swallowed.length}`],
    ],
    honest: 'For visible light only. Betelgeuse gives off most of its light as infrared, so it is far more powerful than it looks here. Eta Carinae and the Crab Pulsar are dimmed by dust, which is not corrected for. Delta Cephei and Betelgeuse vary; these are typical values.',
  });
  $('rows').innerHTML = now.map((c) => `
    <li><a href="star?star=${c.st.id}">
      <i style="background:${rgba(starRgb(c.st.today.Teff))}"></i>
      <span>${c.st.name}<small>${fmtDist(c.st.distLy).replace(', where the Sun is', '')} away · absolute ${fmtMag(c.abs)}<br>${c.in ? 'you would be inside it' : seen(c.m)}</small></span>
      <em>${c.in ? '' : fmtMag(c.m)}</em>
    </a></li>`).join('');
}

export default {
  id: 'light', name: 'Brightness', tab: 'All nine', sliderLabel: 'Move them all to',
  init(u) { ui = u; },
  enter() {
    putPanel({
      title: 'How bright each one looks',
      hint: 'The large number is its apparent magnitude at the distance set below. Drag the slider to move all nine.',
      know: [
        '<b>The distance modulus:</b> m − M = 5 log₁₀(d ÷ 10 parsecs), where m is apparent magnitude, M is absolute and d is the distance.',
        '<b>The Sun is ordinary.</b> From 10 parsecs it would be magnitude +4.8, a faint star you would lose from a city.',
        '<b>Sirius wins by being close.</b> It is the brightest star of our night, but Betelgeuse gives off several hundred times more visible light from 60 times farther away.',
        '<b>Sirius A and B are the same distance away,</b> so the gap of about 10 magnitudes between them is real: the white dwarf gives off about 10,000 times less visible light.',
        '<b>Light thins with the square of distance.</b> Ten times farther is 100 times fainter, which is 5 magnitudes.',
      ],
    });
    describe();
  },
  value: () => (Math.log(D) - D_LO) / (D_HI - D_LO),
  input(v) {
    D = Math.exp(lerp(D_LO, D_HI, v));
    // Settle on 10 parsecs when the slider passes close to it.
    if (Math.abs(Math.log(D / TEN_PC)) < 0.06) D = TEN_PC;
    same = true;
    describe();
  },
  out: () => (same ? fmtDist(D) + (D === TEN_PC ? ' (10 parsecs)' : '') : 'their real distances'),
  opts: () => [{ label: 'Real distances', on: !same }, { label: '10 parsecs', on: same && D === TEN_PC }],
  opt(i) {
    if (i === 0) same = false;
    else { same = true; D = TEN_PC; }
    describe();
  },

  draw(g, R, time, dt, still) {
    const wide = R.w >= 620, gutter = wide ? 196 : 112, x0 = R.x + gutter, x1 = R.x + R.w - 6;
    // Names sit on staggered lines under the chart, so neighbors do not collide.
    const lines = wide ? 2 : 3;
    const top = R.y + 18, base = R.y + R.h - 16 - lines * 15;
    const Y = (m) => top + ((clamp(m, M_TOP, M_BOTTOM) - M_TOP) / (M_BOTTOM - M_TOP)) * (base - top);
    const step = (x1 - x0) / COLS.length;

    label(g, 'brighter ↑', R.x, top + 2, FAINT, font(11), 'left');
    label(g, 'fainter ↓', R.x, base, FAINT, font(11), 'left');
    for (const [m, long, short] of MARKS) {
      const y = Math.round(Y(m)) + 0.5;
      g.strokeStyle = 'rgba(190,205,240,.16)'; g.lineWidth = 1; g.setLineDash([2, 5]);
      g.beginPath(); g.moveTo(R.x, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]);
      label(g, `${wide ? long : short}, ${fmtMag(m).replace('.0', '')}`, R.x, y - 5, DIM, font(11), 'left');
    }

    COLS.forEach((c, k) => {
      const x = x0 + step * (k + 0.5);
      const want = Math.log(distOf(c));
      c.cur = still || Math.abs(want - c.cur) < 1e-3 ? want : c.cur + (want - c.cur) * Math.min(1, dt * 5);
      const d = Math.exp(c.cur), m = magAt(c, d), isIn = inside(c, d);
      const y = Y(m), ya = Y(c.abs), T = c.st.today.Teff;

      // The ring is its absolute magnitude; the line to it is how far distance has moved it.
      g.strokeStyle = 'rgba(190,205,240,.3)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, ya); g.stroke();
      g.strokeStyle = rgba(starRgb(T), 0.9); g.lineWidth = 1.3;
      g.beginPath(); g.arc(x, ya, 6, 0, 7); g.stroke();

      const r = isIn ? 20 : clamp(2.5 + (8 - m) * 0.42, 2.5, 20);
      drawStar(g, x, y, r, T, clamp(1 - (m - 6) * 0.03, 0.5, 1));
      label(g, isIn ? 'inside it' : fmtMag(m), x, y - r - 7, BONE, font(11.5, 500));
      label(g, c.name, x, base + 22 + (k % lines) * 15, DIM, font(11.5));
    });
  },
};
