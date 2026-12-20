// Makes the constellations page's data from three public catalogs. Run once; the results are checked in.
//
//   node scripts/sky-data.mjs <folder holding the downloads>
//
// The downloads (not kept in the repo: the star catalog is 34 MB):
//   hyg.csv                     the HYG database v4.1, David Nash, CC BY-SA 4.0
//                               https://github.com/astronexus/HYG-Database (hyg/CURRENT/hygdata_v41.csv)
//                               Positions, distances and motions are Hipparcos's; names are the IAU's.
//   constellations.json, constellations.lines.json, constellations.bounds.json
//                               d3-celestial, Olaf Frohn, BSD 3-Clause
//                               https://github.com/ofrohn/d3-celestial (data/)
//                               The figure lines, the IAU borders (Delporte 1930) in J2000, and where to write names.
//
// It writes:
//   public/skydata/stars.bin        every star to magnitude 6.5 (and any fainter one a figure uses), brightest first:
//                               a count (uint32), then 8 16-bit numbers a star, then one byte a star for its constellation.
//   src/sky/figures.js          the lines as pairs of star numbers, the borders, the label places.
//   src/sky/names.js            names, designations and spectral types of the brighter stars.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('give the folder holding the downloads');
const RAD = Math.PI / 180;
const LIMIT = 6.5;

// ---------- the stars ----------

function csv(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    const out = []; let cur = '', q = false;
    for (const ch of line) {
      if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur); rows.push(out);
  }
  return rows;
}
const rows = csv(readFileSync(join(dir, 'hyg.csv'), 'utf8'));
const head = rows.shift(), col = Object.fromEntries(head.map((h, i) => [h, i]));
const num = (r, k) => (r[col[k]] === '' ? NaN : Number(r[col[k]]));
const all = rows.filter((r) => r[col.proper] !== 'Sol').map((r) => ({
  ra: num(r, 'ra') * 15, dec: num(r, 'dec'), mag: num(r, 'mag'), bv: num(r, 'ci'), dist: num(r, 'dist'),
  pmra: num(r, 'pmra'), pmdec: num(r, 'pmdec'), rv: num(r, 'rv'), con: r[col.con], proper: r[col.proper],
  bayer: r[col.bayer], flam: r[col.flam], spect: r[col.spect], hip: r[col.hip], hd: r[col.hd],
})).filter((s) => Number.isFinite(s.mag) && Number.isFinite(s.ra));

const unit = (ra, dec) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
const sep = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / RAD;

// ---------- the figures: each corner of a line is the nearest catalog star ----------

const cons = JSON.parse(readFileSync(join(dir, 'constellations.json'))).features;
const lines = JSON.parse(readFileSync(join(dir, 'constellations.lines.json'))).features;
const bounds = JSON.parse(readFileSync(join(dir, 'constellations.bounds.json'))).features;

const bright = all.filter((s) => s.mag < 8).map((s) => ({ s, u: unit(s.ra, s.dec) }));
const used = new Set();
let worst = 0;
const figure = {};
for (const f of lines) {
  const segs = [];
  for (const path of f.geometry.coordinates) {
    const stars = path.map(([ra, dec]) => {
      const u = unit(ra, dec);
      let best = null, bd = 1e9;
      // The brightest star within a twentieth of a degree, else the nearest.
      for (const b of bright) { const d = sep(u, b.u); if (d < 0.5) { const score = d < 0.05 ? b.s.mag - 100 : d * 1000; if (score < bd) { bd = score; best = b; } } }
      if (!best) throw new Error(`no star for ${f.id} at ${ra}, ${dec}`);
      worst = Math.max(worst, sep(u, best.u));
      used.add(best.s);
      return best.s;
    });
    for (let i = 1; i < stars.length; i++) if (stars[i] !== stars[i - 1]) segs.push([stars[i - 1], stars[i]]);
  }
  (figure[f.id] ||= []).push(...segs);
}

const ABBR = [...new Set(cons.map((c) => c.id))].sort();
if (ABBR.length !== 88) throw new Error(`expected 88 constellations, found ${ABBR.length}`);

const stars = all.filter((s) => s.mag <= LIMIT || used.has(s)).sort((a, b) => a.mag - b.mag);
stars.forEach((s, i) => { s.i = i; });
const N = stars.length;

const buf = new ArrayBuffer(4 + N * 16 + N), view = new DataView(buf);
view.setUint32(0, N, true);
const clampI = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
stars.forEach((s, i) => {
  const o = 4 + i * 16;
  view.setUint16(o, Math.round(s.ra / 360 * 65536) % 65536, true);
  view.setInt16(o + 2, clampI(s.dec / 90 * 32767), true);
  view.setInt16(o + 4, clampI(s.mag * 100), true);
  view.setInt16(o + 6, Number.isFinite(s.bv) ? clampI(s.bv * 1000) : 32767, true);
  // The catalog writes 100,000 parsecs where the distance is unknown.
  view.setUint16(o + 8, s.dist > 0 && s.dist < 99999 ? Math.round(Math.log10(s.dist) * 10000) : 65535, true);
  view.setInt16(o + 10, clampI(s.pmra || 0), true);
  view.setInt16(o + 12, clampI(s.pmdec || 0), true);
  view.setInt16(o + 14, clampI((s.rv || 0) * 10), true);
  const c = ABBR.indexOf(s.con);
  view.setUint8(4 + N * 16 + i, c < 0 ? 255 : c);
});
mkdirSync('public/skydata', { recursive: true });
writeFileSync('public/skydata/stars.bin', Buffer.from(buf));

// ---------- the borders ----------

// Area of a border, with its sides taken as straight in right ascension and declination (which is how the
// page draws them): minus the integral of sin(dec) d(ra) round it. A border that holds a pole comes out
// short by the whole turn.
function area(ring) {
  let sum = 0, turn = 0;
  for (let i = 0; i < ring.length; i++) {
    const [a1, d1] = ring[i], [a2, d2] = ring[(i + 1) % ring.length];
    let da = a2 - a1; da -= 360 * Math.round(da / 360);
    turn += da;
    const dd = (d2 - d1) * RAD;
    sum += Math.abs(dd) < 1e-9 ? Math.sin(d1 * RAD) * da * RAD : -(Math.cos(d2 * RAD) - Math.cos(d1 * RAD)) / dd * da * RAD;
  }
  let sr = Math.abs(turn) > 180 ? 2 * Math.PI - Math.abs(sum) : Math.abs(sum);
  return sr / (RAD * RAD);
}
const round2 = (v) => Math.round(v * 100) / 100;
const BOUNDS = {}, AREA = {};
for (const f of bounds) {
  const ring = f.geometry.coordinates[0].map(([ra, dec]) => [round2((ra + 360) % 360), round2(dec)]);
  // Drop a closing corner that repeats the first.
  if (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
  const id = f.id;
  (BOUNDS[id] ||= []).push(ring);
  AREA[id] = (AREA[id] || 0) + area(ring);
}

const LABEL = {};
for (const c of cons) (LABEL[c.id] ||= []).push(c.geometry.coordinates.map((v, i) => round2(i === 0 ? (v + 360) % 360 : v)));
const GEN = Object.fromEntries(cons.filter((c) => ABBR.includes(c.id)).map((c) => [c.id, c.properties.gen]));
const NAME = Object.fromEntries(cons.map((c) => [c.id, c.id === 'Ser' ? 'Serpens' : c.properties.name]));

const LINES = Object.fromEntries(Object.entries(figure).map(([id, segs]) => [id, segs.map(([a, b]) => [a.i, b.i])]));
writeFileSync('src/sky/figures.js', `// Made by scripts/sky-data.mjs from d3-celestial's data (Olaf Frohn, BSD 3-Clause). Do not edit by hand.
//
// ABBR: the 88 constellations' three-letter names, in the order the star file counts them.
// LINES: each figure as pairs of star numbers (places in public/skydata/stars.bin). The IAU defines no figures, only
//   borders; these are one common way of joining the stars.
// BOUNDS: the IAU borders (Delporte 1930), as corners in J2000 right ascension and declination, degrees. Serpens
//   is in two pieces. A side is drawn straight in those two coordinates, which follows the real border (a line of
//   constant right ascension or declination for 1875) closely.
// LABEL: where to write each name (Serpens has two places).

export const ABBR = ${JSON.stringify(ABBR)};
export const NAME = ${JSON.stringify(NAME)};
export const GEN = ${JSON.stringify(GEN)};
export const LINES = ${JSON.stringify(LINES)};
export const BOUNDS = ${JSON.stringify(BOUNDS)};
export const LABEL = ${JSON.stringify(LABEL)};
`);

// ---------- names ----------

// Every star with a name of its own or a Bayer letter, and every one to magnitude 5 with a Flamsteed number: [number, name, Bayer
// letter, Flamsteed number, spectral type].
const named = stars.filter((s) => s.proper || s.bayer || (s.mag <= 5 && s.flam))
  .map((s) => [s.i, s.proper || '', s.bayer || '', s.flam || '', (s.spect || '').trim()]);
writeFileSync('src/sky/names.js', `// Made by scripts/sky-data.mjs from the HYG database v4.1 (David Nash, CC BY-SA 4.0), and shared under the same
// license. Do not edit by hand. Each row: a star's number in public/skydata/stars.bin, its name (the IAU's list),
// its Bayer letter, its Flamsteed number, and its spectral type.

export const NAMED = ${JSON.stringify(named)};
`);

// ---------- a report ----------

console.log(`${N} stars (${stars.filter((s) => s.mag > LIMIT).length} fainter than ${LIMIT} kept for figures); file ${buf.byteLength} bytes`);
console.log(`figure corners: worst match ${worst.toFixed(3)} degrees; ${Object.values(LINES).reduce((n, s) => n + s.length, 0)} lines`);
console.log(`named: ${named.length}`);
console.log('areas (IAU: Ori 594.1, UMa 1279.7, Hya 1302.8, Cru 68.4, UMi 255.9, Oct 291.0, Ser 636.9):',
  ['Ori', 'UMa', 'Hya', 'Cru', 'UMi', 'Oct'].map((k) => `${k} ${AREA[k].toFixed(1)}`).join(', '), `Ser ${AREA.Ser.toFixed(1)}`,
  'whole sky', Object.values(AREA).reduce((a, b) => a + b, 0).toFixed(0), '(41,253)');
console.log('label ids:', Object.keys(LABEL).filter((k) => !ABBR.includes(k)), 'bounds ids:', Object.keys(BOUNDS).filter((k) => !ABBR.includes(k)));
console.log('brightest:', stars.slice(0, 12).map((s) => `${s.proper || s.bayer + ' ' + s.con} ${s.mag}`).join(', '));
console.log('unknown distance:', stars.filter((s) => !(s.dist > 0 && s.dist < 99999)).length, 'no color:', stars.filter((s) => !Number.isFinite(s.bv)).length);
const far = stars.filter((s) => Math.abs(s.pmra) > 32767 || Math.abs(s.pmdec) > 32767); console.log('motions clipped:', far.length);
