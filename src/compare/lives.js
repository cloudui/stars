// Lifetimes: suppose all nine stars were born at the same moment. One bar
// per star on a shared time axis, colored by the star's surface as it ages,
// and a cursor that shows what each star is at that moment.

import { STARS } from '../data/index.js';
import {
  $, clamp, BONE, DIM, FAINT, GOLD, font, fmtYears, fmtRatio, put, putPanel,
  stateAtAge, deathAge, isRemnant, drawStar, drawHole, starRgb, rgba, label,
} from './common.js';

// The stretched axis runs from 100,000 years to 10 trillion, in billions of years.
const LO = -4, HI = 4;
const EVEN_MAX = 4500;
const UNIVERSE = 13.8;

const ROWS = STARS.map((st) => ({ st, death: deathAge(st) })).sort((a, b) => a.death - b.death);
const shortest = ROWS[0], longest = ROWS[ROWS.length - 1];

let ui, even = false, playing = false;
let t = 4.57; // billions of years since they were born
let strips = null, stripKey = '';

const frac = (age) => (even ? age / EVEN_MAX : (Math.log10(Math.max(age, 1e-4)) - LO) / (HI - LO));

function describe() {
  const now = ROWS.map((r) => ({ ...r, s: stateAtAge(r.st, t) }));
  const gone = now.filter((r) => isRemnant(r.s));
  const alive = now.length - gone.length;
  const names = (list) => list.map((r) => r.st.name.replace(/^The /, 'the ')).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const text = !gone.length ? 'All nine are still fusing.'
    : alive ? `${cap(names(gone))} ${gone.length === 1 ? 'has' : 'have'} already burned out. ${cap(names(now.filter((r) => !isRemnant(r.s))))} ${alive === 1 ? 'is' : 'are'} still fusing.`
      : 'All nine have burned out. Only their remnants are left, slowly cooling.';
  put({
    title: fmtYears(t), sub: 'after all nine are born together', text,
    vitals: [
      ['Still fusing', `${alive} of ${now.length}`],
      ['Now remnants', `${gone.length} of ${now.length}`],
      ['Shortest life', `${shortest.st.name}, ${fmtYears(shortest.death)}`],
      ['Longest life', `${longest.st.name}, ${fmtYears(longest.death)}`],
      ['Longest against shortest', `${fmtRatio(longest.death / shortest.death)} to 1`],
      ['Age of the universe', fmtYears(UNIVERSE, 3)],
    ],
    honest: even
      ? 'On an even scale almost every life is too short to draw: each is a sliver at the left edge. Switch back to the stretched scale to see them.'
      : 'The scale is stretched: each step to the right is ten times longer than the last. The white tick on each bar is that star today. Lifetimes of the heaviest stars are uncertain by tens of percent, and Proxima’s future comes from models, since no red dwarf has yet had time to die.',
  });
  $('rows').innerHTML = now.map(({ st, s, death }) => `
    <li><a href="star?star=${st.id}&u=${s.u.toFixed(3)}">
      <i style="${s.hole ? 'background:#000;box-shadow:inset 0 0 0 1px #ffab5c' : `background:${rgba(starRgb(s.Teff))}`}"></i>
      <span>${st.name}<small>${s.phase.name}</small></span>
      <em>${fmtYears(death)}</em>
    </a></li>`).join('');
}
const cap = (n) => n[0].toUpperCase() + n.slice(1);

/** The color of each star's surface along its bar, sampled once per layout. */
function buildStrips(x0, x1) {
  strips = ROWS.map(({ st, death }) => {
    const end = x0 + frac(death) * (x1 - x0), cols = [];
    for (let x = x0; x < end; x += 2) {
      const f = (x + 1 - x0) / (x1 - x0);
      const age = even ? f * EVEN_MAX : 10 ** (LO + f * (HI - LO));
      cols.push(rgba(starRgb(stateAtAge(st, Math.min(age, death * 0.999999)).Teff)));
    }
    return { end, cols, tail: stateAtAge(st, death * 1.0001) };
  });
}

export default {
  id: 'lives', name: 'Lifetimes', tab: 'All nine', sliderLabel: 'Time since birth',
  init(u) { ui = u; },
  enter() {
    putPanel({
      title: 'Each star at this moment',
      hint: 'Total lifetime is on the right. Click a star to open it at this point in its life.',
      know: [
        '<b>Heavy stars die young.</b> A star with 10 times the Sun’s mass has 10 times the fuel but burns it thousands of times faster, so it lasts only tens of millions of years.',
        '<b>Lifetime falls steeply with mass:</b> roughly as mass to the power of −2.5 for stars like the Sun.',
        '<b>No red dwarf has ever died.</b> Proxima will fuse hydrogen for about 4 trillion years, some 300 times the present age of the universe.',
        '<b>Red dwarfs waste nothing.</b> They churn all the way through, so nearly all their hydrogen reaches the core. The Sun will burn only about a tenth of its own.',
        '<b>Remnants outlast everything.</b> White dwarfs and neutron stars make no new energy. They only cool, for longer than the universe has existed.',
      ],
    });
    describe();
  },
  value: () => clamp(frac(t)),
  input(v) {
    t = even ? Math.max(v * EVEN_MAX, 1e-4) : 10 ** (LO + v * (HI - LO));
    playing = false;
    describe();
  },
  out: () => `${fmtYears(t)}`,
  opts: () => [{ label: playing ? 'Pause' : 'Play', on: playing }, { label: 'Even scale', on: even }],
  opt(i) {
    if (i === 0) {
      if (!playing && frac(t) >= 0.999) t = even ? 0.0001 : 1e-4;
      playing = !playing;
    } else {
      even = !even;
      t = clamp(t, 1e-4, even ? EVEN_MAX : 1e4);
      strips = null;
      describe();
    }
  },

  draw(g, R, time, dt) {
    if (playing) {
      const v = Math.min(1, frac(t) + dt / 26);
      t = even ? Math.max(v * EVEN_MAX, 1e-4) : 10 ** (LO + v * (HI - LO));
      if (v >= 1) playing = false;
      describe();
      ui.refresh();
    }
    const n = ROWS.length;
    const rowH = Math.min(64, (R.h - 64) / n);
    const top = R.y + Math.max(22, (R.h - 42 - rowH * n) / 2);
    const x0 = R.x + 4, x1 = R.x + R.w - 12, base = top + rowH * n;
    const X = (age) => x0 + frac(age) * (x1 - x0);
    const key = `${x0}|${x1}|${even}`;
    if (!strips || key !== stripKey) { buildStrips(x0, x1); stripKey = key; }

    // The axis.
    g.strokeStyle = 'rgba(190,205,240,.3)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0, base + 0.5); g.lineTo(x1, base + 0.5); g.stroke();
    const sparse = R.w < 620;
    const ticks = even
      ? [0, 1000, 2000, 3000, 4000].map((a) => [a, a ? `${a / 1000} trillion` : 'birth'])
      : [[1e-3, '1 million'], [1e-2, '10 million'], [0.1, '100 million'], [1, '1 billion'], [10, '10 billion'], [100, '100 billion'], [1000, '1 trillion']]
        .filter((_, k) => !sparse || k % 2 === 0);
    for (const [a, text] of ticks) {
      const x = X(a);
      g.strokeStyle = 'rgba(190,205,240,.09)'; g.beginPath(); g.moveTo(x + 0.5, top - 4); g.lineTo(x + 0.5, base + 5); g.stroke();
      label(g, text, x, base + 19, FAINT, font(11));
    }
    label(g, 'years since birth', x1, base + 35, FAINT, font(11), 'right');

    // The age of the universe.
    const xu = X(UNIVERSE);
    g.strokeStyle = 'rgba(239,232,216,.45)'; g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(xu, top - 8); g.lineTo(xu, base); g.stroke(); g.setLineDash([]);
    label(g, 'the universe is this old', even ? xu + 6 : xu - 6, top - 10, DIM, font(11), even ? 'left' : 'right');

    // The cursor.
    const xc = X(t);
    g.strokeStyle = 'rgba(255,198,92,.6)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(xc, top - 4); g.lineTo(xc, base); g.stroke();

    ROWS.forEach(({ st }, k) => {
      const y = top + k * rowH, yb = y + Math.min(30, rowH - 14), strip = strips[k];
      const s = stateAtAge(st, t);
      // Its life as a star, then a thin tail for the remnant.
      const tail = strip.tail;
      g.strokeStyle = tail.hole ? 'rgba(190,205,240,.3)' : rgba(starRgb(Math.min(tail.Teff, 30000)), 0.4);
      g.lineWidth = 2; if (tail.hole) g.setLineDash([2, 4]);
      g.beginPath(); g.moveTo(Math.max(strip.end, x0 + 2), yb + 4); g.lineTo(x1, yb + 4); g.stroke(); g.setLineDash([]);
      strip.cols.forEach((c, j) => { g.fillStyle = c; g.fillRect(x0 + j * 2, yb, 2.5, 8); });
      if (strip.end - x0 < 2) { g.fillStyle = strip.cols[0] || rgba(starRgb(st.keyframes[0].Teff)); g.fillRect(x0, yb, 2, 8); }
      if (st.supernova === true) {
        g.strokeStyle = GOLD; g.lineWidth = 1.4; g.beginPath();
        for (let a = 0; a < 8; a++) {
          const ca = Math.cos((a * Math.PI) / 4), sa = Math.sin((a * Math.PI) / 4);
          g.moveTo(strip.end + ca * 3, yb + 4 + sa * 3); g.lineTo(strip.end + ca * 8, yb + 4 + sa * 8);
        }
        g.stroke();
      }
      const xn = X(st.today.age);
      g.fillStyle = '#fff'; g.fillRect(Math.round(xn) - 0.5, yb - 3, 1.5, 14);

      // What it is at the cursor. The disk grows with the logarithm of the star's width.
      const r = clamp(7 + 2.2 * Math.log10(s.R), 2.5, 14);
      if (s.hole) drawHole(g, xc, yb + 4, 4);
      else drawStar(g, xc, yb + 4, r, s.Teff);
      g.font = font(13, 500);
      const wName = g.measureText(st.name).width;
      label(g, st.name, x0, yb - 9, BONE, font(13, 500), 'left');
      label(g, s.phase.name, x0 + wName + 10, yb - 9, isRemnant(s) ? FAINT : DIM, font(12), 'left');
    });
  },
};
