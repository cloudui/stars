// The constellations page: what it says. The sky's geometry is in astro.js; this joins it to the catalog, the 88
// constellations and the site's own objects, and writes the captions. Pure: it runs in Node.
//
// Sources (the constellations' own are at the top of constellations.js):
//   Stars: the HYG database v4.1 (David Nash), which takes positions, distances and motions from Hipparcos
//     and names from the IAU. The five stars with pages of their own use those pages' distance and brightness.
//   Borders: Delporte, Délimitation scientifique des constellations (IAU, 1930); the list of 88 was agreed in 1922.
//   Precession: 50.29 arcseconds a year (IAU 2006), so one turn in about 25,800 years; Hipparchus found it
//     about 130 BC from Spica (Ptolemy, Almagest VII). When the equinox and solstice points cross each border,
//     compared with Meeus, Mathematical Astronomy Morsels (1997): March equinox into Pisces 68 BC (here 53 BC)
//     and into Aquarius 2597 (here 2599); June solstice into Taurus 1989 (here 1990).
//   The dates the Sun is in each constellation are worked out here from the borders and agree with the usual
//     tables to a day.
//   First dawn appearances (heliacal risings): the star must be about 3° up when the Sun is 9° down for
//     Sirius, and the Sun 16° down for the Pleiades (rounded from Schaefer 1987 and Ptolemy's arcus visionis).
//     Real dates shift by several days with the clearness of the air.
//   The Sun's motion among the stars, Halley 1718, the Ursa Major group: standard; see the fact-check log.

import * as A from './astro.js';
import { ABBR, NAME, GEN, LINES, BOUNDS, LABEL } from './figures.js';
import { NAMED } from './names.js';
import { CONSTELLATIONS, ORIGINS } from './constellations.js';
import { OBJECTS } from './objects.js';
import { STARS } from '../data/index.js';
import { LORE, MEANING } from './lore.js';
import { wanderers, julianDay, phaseName, zoneLongitude, AU_KM } from './planets.js';

export { ORIGINS };
export const { clamp, dateText, hourText, yearText, LY } = A;
const RAD = Math.PI / 180;

// The year the page opens on. The calendar itself (which day the Sun is where) is 2026's, which is right to within a day for any year near now.
export const NOW_YEAR = Math.max(A.YEAR0, new Date().getFullYear());
export const FOV_LO = 12, FOV_HI = 220;
export const YEAR_LO = -13000, YEAR_HI = 15000; // one turn of the pole, with today a little before the middle
export const KYR = 250; // the star-motion slider runs this many thousand years each way
export const AWAY_HI = 1000; // light-years
export const LIMIT = 6.5;
/** The faintest magnitude drawn at a view width: the widest views leave out the faintest stars, which only crowd them. */
export const limitFor = (fov) => LIMIT - 1.3 * A.clamp((fov - 100) / 120);

const round = (v, to = 1) => Math.round(v / to) * to;
const num = (v) => Math.round(v).toLocaleString('en-US');
/** A magnitude to one decimal, with a true minus sign and no "-0.0". */
const magText = (m) => { const t = (Math.round(m * 10) / 10 || 0).toFixed(1); return t.replace('-', '−'); };
/** A count or distance to two figures: 548 -> 550, 1977 -> 2,000. */
export const two = (v) => { const p = 10 ** (Math.floor(Math.log10(Math.abs(v) || 1)) - 1); return (Math.round(v / p) * p).toLocaleString('en-US'); };
export const latText = (lat) => (Math.abs(lat) < 0.5 ? 'the equator' : `${Math.round(Math.abs(lat))}° ${lat > 0 ? 'north' : 'south'}`);
const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const wind = (az) => WINDS[Math.round(A.wrap(az) / 45) % 8];

// ---------- the sky: catalog, figures, objects ----------

const GREEK = { Alp: 'Alpha', Bet: 'Beta', Gam: 'Gamma', Del: 'Delta', Eps: 'Epsilon', Zet: 'Zeta', Eta: 'Eta', The: 'Theta', Iot: 'Iota', Kap: 'Kappa', Lam: 'Lambda', Mu: 'Mu', Nu: 'Nu', Xi: 'Xi', Omi: 'Omicron', Pi: 'Pi', Rho: 'Rho', Sig: 'Sigma', Tau: 'Tau', Ups: 'Upsilon', Phi: 'Phi', Chi: 'Chi', Psi: 'Psi', Ome: 'Omega' };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// The site's own stars: their pages' distance and brightness replace the catalog's, so the pages agree.
const OWN = [['sirius', 'Sirius'], ['arcturus', 'Arcturus'], ['betelgeuse', 'Betelgeuse'], ['deltacep', ['Del', 'Cep']], ['eta', ['Eta', 'Car']]];

export function createSky(buffer) {
  const S = A.decode(buffer), n = S.n;
  const named = new Map(NAMED.map(([i, proper, bayer, flam, spect]) => [i, { proper, bayer, flam, spect }]));
  const byProper = new Map(NAMED.filter((r) => r[1]).map((r) => [r[1], r[0]]));
  const starAt = (key) => (Array.isArray(key) ? NAMED.find((r) => r[2] === key[0] && ABBR[S.con[r[0]]] === key[1])?.[0] : byProper.get(key)) ?? -1;
  for (const [id, key] of OWN) {
    const own = STARS.find((s) => s.id === id), i = starAt(key);
    if (!own || i < 0) continue;
    S.mag[i] = own.vmag; S.far[i] = 0;
    A.place(S, i, S.ra[i], S.dec[i], own.distLy / A.LY, S.pm[i * 3], S.pm[i * 3 + 1], S.pm[i * 3 + 2]);
  }
  const dir = (i) => A.unit(S.ra[i], S.dec[i]);
  const find = A.makeFinder(BOUNDS);
  const text = Object.fromEntries(CONSTELLATIONS.map(([id, means, by, story]) => [id, { means, by, story }]));
  const members = ABBR.map(() => []);
  for (let i = 0; i < n; i++) if (S.con[i] < 88 && S.mag[i] <= LIMIT) members[S.con[i]].push(i);

  const desig = (i) => {
    const s = named.get(i), gen = GEN[ABBR[S.con[i]]];
    if (!s || !gen) return '';
    if (s.bayer) { const [letter, k] = s.bayer.split('-'); return `${GREEK[letter] ?? letter}${k ? SUP[k] : ''} ${gen}`; }
    return s.flam ? `${s.flam} ${gen}` : '';
  };
  const starName = (i) => named.get(i)?.proper || desig(i);

  const cons = ABBR.map((id, k) => {
    const lines = LINES[id] ?? [], stars = [...new Set(lines.flat())];
    const center = A.norm(stars.map(dir).reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]));
    const list = members[k].slice().sort((a, b) => S.mag[a] - S.mag[b]);
    return {
      id, k, name: NAME[id], gen: GEN[id], ...text[id], lines, stars, center,
      radius: Math.max(...stars.map((i) => A.sep(center, dir(i)))),
      labels: LABEL[id].map(([ra, dec]) => A.unit(ra, dec)),
      area: find.area(id), members: list, brightest: list[0], count: list.length,
      get paths() { return (this._paths ??= find.paths(id)); },
    };
  });
  [...cons].sort((a, b) => b.area - a.area).forEach((c, i) => { c.rank = i + 1; });
  const con = (id) => cons.find((c) => c.id === id) ?? null;

  const objects = OBJECTS.map((o) => {
    const i = o.star ? starAt(o.star) : -1;
    if (o.star && i < 0) throw new Error(`objects.js: no star for ${o.id}`);
    const d = i >= 0 ? dir(i) : A.unit(o.ra, o.dec), [ra, dec] = A.lonLat(d);
    // Far things are put a million parsecs off: they keep their direction wherever the viewpoint goes.
    const pc = o.ly ? o.ly / A.LY : 1e6;
    return { ...o, i, dir: d, pos: d.map((v) => v * pc), con: o.con ?? find(ra, dec) };
  });
  for (const c of cons) c.objects = objects.filter((o) => o.con === c.id);

  /** Where an object is seen from `eye` at `kyr`: a J2000 direction. */
  const objectDir = (o, eye, kyr) => (o.i >= 0 ? A.seen(S, o.i, eye, kyr)[0] : A.norm([o.pos[0] - eye[0], o.pos[1] - eye[1], o.pos[2] - eye[2]]));

  /**
   * Whether an object's marker can be trusted at `kyr`: one that is not a catalog star has no measured motion
   * here, so it is left off once a typical 30 km a second would have carried it over a degree.
   */
  const objectShown = (o, kyr) => o.i >= 0 || !o.ly || Math.abs(kyr) * 0.1 / o.ly * 57.3 < 1;

  return { S, n, find, cons, con, objects, objectDir, objectShown, named, starName, desig, dir, starAt };
}

// ---------- a moment at a place ----------

/** The frames for a state { day, hour, lat, year }: hour runs 12 (noon) to 36 (the next noon). */
export function frames(t) {
  const P = A.precession(t.year), when = Math.floor(t.day) + t.hour / 24;
  const lst = A.siderealTime(t.day, t.hour), H = A.toHorizon(t.lat, lst), JH = A.mul(H, P);
  const sunD = A.sunEq(when), sunJ = A.apply(A.transpose(P), sunD), sunH = A.apply(H, sunD);
  return { P, H, JH, lst, sunD, sunJ, sunH, sunAlt: Math.asin(clamp(sunH[2], -1, 1)) / RAD, poleJ: A.apply(A.transpose(P), [0, 0, 1]) };
}
export const whenText = (t) => `${dateText(Math.floor(t.day) + Math.floor(t.hour / 24))}, ${hourText(t.hour)}`;
/** How much daylight there is, 0 (night) to 1 (day), and the faintest magnitude that shows through it. */
export function daylight(sunAlt) {
  const day = clamp((sunAlt + 12) / 13), k = clamp((sunAlt + 17) / 15);
  return { day, twilight: clamp((sunAlt + 18) / 9) * (1 - day), limit: LIMIT - k * k * (LIMIT + 4.5) };
}

/**
 * The Moon and the five bright planets at the page's moment, each with the constellation it is in and its height
 * above the horizon; null where they are not shown (another year, or a view from off the Earth). They are worked
 * out for this year only: the page's calendar is one year long, and where a planet is depends on the year.
 * `lonEast` is the reader's rough longitude (the Moon moves its own width in an hour, and the page keeps time by
 * the Sun). From the ground the Moon is seen from the place, not from Earth's center.
 */
export function bodiesAt(sky, s, fr, lonEast = 0) {
  if (s.year !== NOW_YEAR || s.feature === 'depth' || s.feature === 'motion') return null;
  const ground = s.cam?.mode !== 'chart';
  return wanderers(julianDay(NOW_YEAR, Math.floor(s.day), s.hour, lonEast), ground ? A.apply(A.transpose(fr.JH), [0, 0, 1]) : null).map((b) => {
    const [ra, dec] = A.lonLat(b.dir);
    return { ...b, con: sky.find(ra, dec), alt: A.azAlt(A.apply(fr.JH, b.dir))[1] };
  });
}
export { zoneLongitude };
/** A planet or the Moon for the tooltip: { name, lines }. */
export function bodyText(sky, b) {
  const where = `in ${sky.con(b.con).name}`;
  if (b.kind === 'moon') return { name: 'The Moon', lines: [`${b.lit < 0.005 ? 'new' : b.lit > 0.995 ? 'full' : `${phaseName(b.elong).replace(/^(a|at) /, '')}, ${Math.round(b.lit * 100)}% lit`} · ${where}`, `${two(b.km)} km away`], note: 'Its glare, which hides the faint stars, is left out.' };
  const km = b.au * AU_KM;
  return {
    name: b.name,
    lines: [`a planet · ${where} · magnitude about ${magText(b.mag)}`, `${km < 1e9 ? `${two(km / 1e6)} million` : `${(km / 1e9).toFixed(1)} billion`} km away · ${Math.round(b.elong)}° from the Sun, ${b.evening ? 'an evening' : 'a morning'} object`],
    note: 'It moves among the stars from week to week, and shines more steadily than they do.',
  };
}

/** Hour angle at rising (degrees) for a declination at a latitude: 180 never sets, 0 never rises. */
const semiArc = (dec, lat, h0 = 0) => {
  const c = (Math.sin(h0 * RAD) - Math.sin(lat * RAD) * Math.sin(dec * RAD)) / (Math.cos(lat * RAD) * Math.cos(dec * RAD) || 1e-9);
  return c >= 1 ? 0 : c <= -1 ? 180 : Math.acos(c) / RAD;
};

/** Where a J2000 direction is now and what it does at this latitude. */
export function placeNow(d, t, fr) {
  const [az, alt] = A.azAlt(A.apply(fr.JH, d)), [ra, dec] = A.lonLat(A.apply(fr.P, d)), arc = semiArc(dec, t.lat);
  // Solar hours until it next rises and sets.
  const until = (lst) => A.wrap(lst - fr.lst) / 15 / 1.0027379;
  return { az, alt, ra, dec, never: arc === 0, always: arc === 180, rises: t.hour + until(ra - arc), sets: t.hour + until(ra + arc), top: 90 - Math.abs(t.lat - dec) };
}

/** The day of the year when a direction is highest at 9 pm. */
export function bestDay(d, year) {
  const ra = A.lonLat(A.apply(A.precession(year), d))[0];
  let best = 0, err = 1e9;
  for (let day = 0; day < 365; day++) { const e = Math.abs(A.fold(A.siderealTime(day, 21) - ra)); if (e < err) { err = e; best = day; } }
  return best;
}
/** The latitudes from which the whole of a figure climbs above the horizon: [farthest south, farthest north]. */
export function latRange(sky, c, year) {
  const P = A.precession(year), decs = c.stars.map((i) => A.lonLat(A.apply(P, sky.dir(i)))[1]);
  return [Math.max(-90, Math.max(...decs) - 90), Math.min(90, Math.min(...decs) + 90), Math.min(...decs), Math.max(...decs)];
}
/** Does the whole figure stay up (1), stay down (-1), or rise and set (0) at a latitude? */
function polar(range, lat) {
  const [, , lo, hi] = range;
  if (lat > 0 ? lo >= 90 - lat : lat < 0 && hi <= -90 - lat) return 1;
  if (lat > 0 ? hi <= lat - 90 : lat < 0 && lo >= 90 + lat) return -1;
  return 0;
}

const sunCache = new Map();
let pathTable = null;
/**
 * The constellations along the Sun's path, as [{ id, lon }]: from that ecliptic longitude (J2000) on, the path is
 * in that constellation. The path and the borders are both fixed among the stars, so this is worked out once;
 * only the dates on which the Sun reaches each stretch change with the year.
 */
function pathCons(sky) {
  if (pathTable) return pathTable;
  const back = A.transpose(A.TO_ECLIPTIC), at = (lon) => { const [ra, dec] = A.lonLat(A.apply(back, A.unit(lon, 0))); return sky.find(ra, dec); };
  const out = [];
  let last = at(0);
  for (let lon = 0.25; lon <= 360; lon += 0.25) {
    const id = at(lon);
    if (id === last) continue;
    let a = lon - 0.25, b = lon;
    for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (at(m) === last) a = m; else b = m; }
    out.push({ id, lon: b }); last = id;
  }
  return (pathTable = out);
}
/** When the Sun is in each constellation, for a year: [{ id, from (day of the year), days }], in order from January. */
export function sunPath(sky, year) {
  const key = Math.round(year / 10) * 10;
  if (sunCache.has(key)) return sunCache.get(key);
  const table = pathCons(sky), toPath = A.mul(A.TO_ECLIPTIC, A.transpose(A.precession(key)));
  const at = (day) => { const lon = A.wrap(A.lonLat(A.apply(toPath, A.sunEq(day)))[0]); let id = table[table.length - 1].id; for (const t of table) { if (t.lon > lon) break; id = t.id; } return id; };
  const out = [];
  let last = at(0);
  for (let day = 0.05; day < 365.25; day += 0.05) { const id = at(day); if (id !== last) { out.push({ id, from: day }); last = id; } }
  out.forEach((s, i) => { s.days = (out[(i + 1) % out.length].from - s.from + 365.25) % 365.25; });
  sunCache.set(key, out);
  return out;
}
/** The constellation the Sun is in at a moment. */
export const sunCon = (sky, fr) => { const [ra, dec] = A.lonLat(fr.sunJ); return sky.find(ra, dec); };

/**
 * The first morning a star shows before sunrise after its weeks in the Sun's glare: the day of the year, or null
 * if it never sets or never rises here. `depth` is how far down the Sun must be, `up` how high the star.
 */
export function dawnReturn(d, lat, year, depth = 9, up = 3) {
  const [ra, dec] = A.lonLat(A.apply(A.precession(year), d));
  const arc = semiArc(dec, lat);
  if (arc === 0 || arc === 180) return null;
  const altAtDawn = (day) => {
    const s = A.sunEq(day + 0.25), [sra, sdec] = A.lonLat(s), hs = semiArc(sdec, lat, -depth);
    if (hs === 0 || hs === 180) return null;
    const h = A.fold(sra - hs - ra) * RAD; // the star's hour angle when the Sun is `depth` down in the east
    return [Math.asin(Math.sin(lat * RAD) * Math.sin(dec * RAD) + Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(h)) / RAD, h];
  };
  for (let day = 0; day < 365; day++) {
    const a = altAtDawn(day), b = altAtDawn(day + 1);
    if (a && b && a[0] < up && b[0] >= up && b[1] < 0) return (day + 1) % 365;
  }
  return null;
}

/** The nearest star brighter than magnitude 3.8 (which lets Thuban in) to the raised pole of the sky: [name, degrees off]. */
export function poleStar(sky, fr, lat) {
  const pole = lat >= 0 ? fr.poleJ : fr.poleJ.map((v) => -v);
  let best = -1, sep = 1e9;
  for (let i = 0; i < sky.n && sky.S.mag[i] <= 3.8; i++) { const s = A.sep(pole, sky.dir(i)); if (s < sep) { sep = s; best = i; } }
  return [sky.starName(best), sep, best];
}

// ---------- words about a star ----------

// The color a star is usually called, from its spectral class where the catalog's is clean, else from its measured color.
const BY_CLASS = { O: 'blue-white', B: 'blue-white', A: 'white', F: 'yellow-white', G: 'yellow', K: 'orange', M: 'red' };
const colorWord = (bv, spect = '') => (/^[OBAFGKM]\d[^:+]*$/.test(spect) ? BY_CLASS[spect[0]] : bv < 0 ? 'blue-white' : bv < 0.3 ? 'white' : bv < 0.58 ? 'yellow-white' : bv < 0.82 ? 'yellow' : bv < 1.6 ? 'orange' : 'red');
const CLASS = [[/^[OBAFGKM][\d.]*I[ab]/, 'supergiant'], [/^[OBAFGKM][\d.]*III/, 'giant'], [/^[OBAFGKM][\d.]*II(?!I)/, 'bright giant'], [/^[OBAFGKM][\d.]*IV/, 'subgiant'], [/^[OBAFGKM][\d.]*V/, 'star in its prime']];
export function distText(ly) {
  return ly < 20 ? `${ly.toFixed(1)} light-years` : ly < 100 ? `${Math.round(ly)} light-years` : `about ${two(ly)} light-years`;
}
/** More of a constellation's story, where there is more. */
export const loreOf = (c) => LORE[c.id] ?? '';
/** A constellation's named stars, brightest first, for its card: { i, name, also, meaning, line }. */
export function conStars(sky, c, max = 10) {
  const out = [];
  for (const [i, s] of sky.named) {
    if (!s.proper || sky.S.con[i] !== c.k) continue;
    const t = starText(sky, i, [0, 0, 0], 0);
    out.push({ i, name: s.proper, also: t.also, meaning: MEANING[s.proper] ?? '', line: t.lines.join(' · ') });
    if (out.length >= max) break;
  }
  return out;
}
/** How wide a view shows one constellation on its own. */
export const fitAlone = (c) => clamp(c.radius * 2.15 + 7, 16, 150);
/** A star for the tooltip: { name, also, lines, meaning }. */
export function starText(sky, i, eye, kyr) {
  const { S } = sky, [, mag, d] = A.seen(S, i, eye, kyr), s = sky.named.get(i), c = sky.cons[S.con[i]];
  const proper = s?.proper, des = sky.desig(i), kind = CLASS.find(([re]) => re.test(s?.spect ?? ''))?.[1] ?? 'star';
  const moved = Math.hypot(...eye) > 0.01 || kyr !== 0;
  const here = moved ? `magnitude ${magText(mag)} from here (${magText(S.mag[i])} from the Sun, now)` : `magnitude ${magText(S.mag[i])}`;
  const far = S.far[i] ? 'distance not well measured' : `${distText((moved ? d : S.dist[i]) * A.LY)} away`;
  return {
    name: proper || des || `A star in ${c?.name ?? 'the sky'}`,
    also: proper && des ? des : !proper && !des ? '' : c ? `in ${c.name}` : '',
    lines: [`${here} · ${far}`, `${/^[aeiou]/.test(colorWord(S.bv[i], s?.spect)) ? 'an' : 'a'} ${colorWord(S.bv[i], s?.spect)} ${kind}`],
    meaning: proper ? MEANING[proper] ?? '' : '',
  };
}

// ---------- the things to see ----------

export const WHOLE = {
  id: null, name: 'The sky tonight', size: 'from any place, on any night', dial: 'hour',
  cam: { mode: 'ground', az: 180, alt: 44, fov: 105 },
  title: 'The night sky',
  what: 'Every star the eye can see, about 8,900 of them, where they stand from one place on Earth at one moment.',
  text: 'A constellation is a region of the sky. By 1930 astronomers had divided the whole sky into 88 of them, as a map is divided into countries, so that every star belongs to exactly one. The stick figures are older and unofficial: bright stars joined into pictures so that people could find their way around the sky, keep a calendar and tell stories. The stars of a figure usually have nothing to do with each other. They lie at very different distances and only line up from here. Click a figure to open it on its own, with its stars named and its story beside it. Drag to look around, and set the date, the hour and your latitude below.',
  facts: [['Constellations', '88, covering the whole sky'], ['Borders', 'Eugène Delporte’s, published 1930'], ['From Ptolemy’s list', '48 of them, about AD 150'], ['Stars shown', '8,920, to magnitude 6.5']],
};
export const FEATURES = [
  {
    id: 'night', name: 'Through the night', size: 'the sky turns once a day', dial: 'hour',
    cam: { mode: 'ground', az: 'pole', alt: 'pole', fov: 115 },
    title: 'Why the sky turns',
    what: 'Earth spins once a day, so the whole sky seems to wheel around two fixed points: the poles of the sky, straight above Earth’s own poles.',
    text: 'Face the pole and run the hours. Stars close to the pole circle it and never set; stars farther off rise in the east and set in the west, as the Sun does; stars near the other pole never rise at all. How the sky divides into those three depends only on your latitude. The stars also come back to the same place 4 minutes earlier each night. One turn of Earth against the stars takes 23 hours 56 minutes; the other 4 minutes are Earth turning a little farther to face the Sun again, after moving along its orbit.',
    facts: [['One turn against the stars', '23 h 56 min 4 s'], ['The sky moves', '15° an hour'], ['Height of the pole', 'your latitude'], ['Stars turn', 'counterclockwise in the north, clockwise in the south']],
  },
  {
    id: 'year', name: 'Through the year', size: 'the same hour, night after night', dial: 'day', hour: 21,
    cam: { mode: 'ground', az: 'away', alt: 36, fov: 120 },
    title: 'The sky as a calendar',
    what: 'The same hour on each night of the year: the constellations slide west, a new set takes their place, and after a year they are back.',
    text: 'Earth’s orbit turns our night side toward a different part of space each season. Stars in the Sun’s direction are up by day and cannot be seen; six months later they are opposite the Sun and up all night. So each figure has its season: Orion on winter evenings in the north, Leo in spring, Scorpius in summer, Pegasus in autumn. Before written calendars this was the calendar. A star’s first appearance at dawn, after weeks lost in the Sun’s glare, fixes a date to within a few days. In Egypt the return of Sirius announced the Nile flood; the return or the setting of the Pleiades timed planting and harvest from Greece to the Andes, and opens the new year in parts of Polynesia.',
    facts: [['Shift each night', 'about 1°, or 4 minutes'], ['Each month', '2 hours earlier'], ['A star’s dawn return', 'its heliacal rising'], ['An early star calendar', 'MUL.APIN, Mesopotamia, about 1000 BC']],
  },
  {
    id: 'zodiac', name: 'The Sun’s path', size: 'the zodiac, and its thirteenth member', dial: 'day',
    cam: { mode: 'chart', follow: 'sun', fov: 75 },
    title: 'The Sun’s path and the zodiac',
    what: 'The sky with the air taken away: the Sun among the stars, moving about 1° a day along one line, the ecliptic.',
    text: 'As Earth goes round the Sun, the Sun seems to circle the sky once a year. The constellations it crosses are the zodiac. Babylonian astronomers divided the path into twelve equal signs about 2,400 years ago. By the modern borders the Sun crosses thirteen constellations and spends unequal times in them: a week in Scorpius, over six in Virgo, and 18 days in Ophiuchus, which was never a sign. Precession has also slid the signs along by almost a whole constellation since they were set: on March 21, the first day of the sign of Aries, the Sun is in Pisces. The Moon and planets keep close to the same line, because the Solar System is nearly flat.',
    facts: [['The Sun moves', 'about 1° a day, twice its own width'], ['Constellations crossed', '13'], ['Signs set', 'about 2,400 years ago, in Babylon'], ['Signs and stars now differ by', 'about 30°: a month']],
  },
  {
    id: 'lat', name: 'Another latitude', size: 'the pole is as high as your latitude', dial: 'lat',
    cam: { mode: 'ground', az: 'away', alt: 34, fov: 125 },
    title: 'The sky from somewhere else',
    what: 'The pole of the sky stands as high above the horizon as your latitude, so going north or south tips the whole sky.',
    text: 'At the North Pole the sky’s pole is overhead: the stars circle level with the horizon, and the same half of the sky is always up. At the equator the poles lie on the horizon and every star rises and sets. In between, a cap of stars around your pole never sets, and an equal cap around the other pole never rises. That is why the Greek constellations stop short of the south: from 30° to 40° north, a circle of sky was never seen. People who lived under those stars had figures of their own, such as the Emu of Aboriginal Australia. The 88 that astronomers use come from Europe, so that circle was filled with what European navigators and astronomers of 1590 to 1760 chose: tropical birds and scientific instruments.',
    facts: [['At the poles', 'half the sky, always the same half'], ['At the equator', 'all of it, over a year'], ['Never seen from 40° north', 'stars within 40° of the south pole'], ['South pole star', 'none bright enough to count']],
  },
  {
    id: 'pole', name: 'The drifting pole', size: 'one circle in 26,000 years', dial: 'year',
    cam: { mode: 'chart', ra: 270, dec: 66.56, fov: 64 },
    title: 'The drifting pole',
    what: 'Earth’s axis swings slowly round like the axis of a leaning top, once in about 26,000 years, so the pole of the sky draws a circle among the stars.',
    text: 'The Moon and the Sun pull on the bulge at Earth’s equator, trying to stand the tilted axis upright. Because Earth is spinning, the axis does not straighten: it swings round instead, keeping its tilt. This is precession. The pole star changes with it: Thuban for the pyramid builders, no star at all for the Greeks, Polaris now, Vega in 12,000 years. The equinoxes slide along the zodiac at the same rate, 1° in 72 years, which is how Hipparchus discovered it about 130 BC. And the sky seen from any one place slowly changes: 3,000 years ago the Southern Cross rose over Athens.',
    facts: [['One circle', 'about 25,800 years'], ['Rate', '1° in 72 years'], ['Radius of the circle', '23.4°, the tilt of Earth’s axis'], ['Found by', 'Hipparchus, about 130 BC']],
  },
  {
    id: 'depth', name: 'Shapes that are not there', size: 'step away from the Sun', dial: 'away',
    cam: { mode: 'chart', follow: 'con', con: 'Ori' },
    title: 'Shapes that are not there',
    what: 'Leave the Sun and the figures fall apart: the stars of a constellation are at very different distances and only line up from here.',
    text: 'A constellation is a direction, not a place. In Orion, Bellatrix is about 250 light-years away, Betelgeuse about 550, and the middle star of the belt perhaps 2,000. Move a few hundred light-years to one side and the near stars slide across the far ones until the hunter cannot be recognized, while the Sun shrinks to a faint star and then out of sight. Nearby stars shift most and far ones least. The same effect on a tiny scale, seen from opposite sides of Earth’s orbit, is how the distances were measured in the first place.',
    facts: [['The viewpoint moves', 'sideways, at right angles to the figure'], ['The Sun fades from view', 'about 70 light-years out'], ['Distances from', 'the Hipparcos satellite'], ['Beyond a few hundred light-years', 'uncertain by a tenth or more']],
  },
  {
    id: 'motion', name: 'Stars on the move', size: 'the figures over 250,000 years', dial: 'kyr',
    cam: { mode: 'chart', follow: 'con', con: 'UMa' },
    title: 'Stars on the move',
    what: 'Every star is on its own path around the galaxy, so over tens of thousands of years the figures change shape.',
    text: 'The stars seem fixed only because they are far away. Most move at tens of kilometers a second compared with the Sun, and in 1718 Edmond Halley found that Sirius, Arcturus and Aldebaran had shifted since the Greeks measured them. The Big Dipper shows it best. Its five middle stars were born together and travel together; the two end stars are going another way, so the dipper is slowly being bent out of shape. Nearby stars cross the sky fastest: Arcturus covers the width of the Moon in about 800 years. Here each star keeps a straight course at its measured speed, which holds for a few hundred thousand years.',
    facts: [['Typical speed', 'tens of km a second'], ['Fastest across the sky', 'Barnard’s Star: a Moon-width in 180 years'], ['Found by', 'Edmond Halley, 1718'], ['Precession', 'left out here, so the view stays level']],
  },
];
export const feature = (id) => FEATURES.find((f) => f.id === id) ?? WHOLE;

/** The view a constellation wants, in degrees across. */
export const fitFov = (c) => clamp(c.radius * 2.9 + 14, 34, 150);

// ---------- captions ----------

const list = (names, max = 4) => {
  const a = names.slice(0, max), more = names.length - a.length;
  if (!a.length) return 'none';
  return more > 0 ? `${a.join(', ')} and ${more} more` : a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0];
};
const sunWords = (alt, daylightOn) => (alt > 0 ? (daylightOn ? 'The Sun is up, and its light hides the stars.' : 'The Sun is up; the stars are shown as if the air were not there.')
  : alt > -6 ? 'The Sun has just set or is about to rise: only the brightest stars show.' : alt > -18 ? 'It is twilight; the faint stars are still lost.' : 'It is fully dark.');

/** The changing line under the title. `s` is the page's state, `fr` its frames, `c` the chosen constellation. */
export function caption(sky, s, fr, c, live) {
  const f = s.feature, lat = s.lat, north = lat >= 0;
  if (f === 'depth' || f === 'motion') {
    const who = c ?? sky.con(f === 'depth' ? 'Ori' : 'UMa');
    const eye = live.eye, kyr = s.kyr;
    let top = null, shift = 0;
    for (const i of who.stars) { const d = A.sep(sky.dir(i), A.seen(sky.S, i, eye, kyr)[0]); if (d > shift) { shift = d; top = i; } }
    if (f === 'depth') {
      if (s.away < 0.5) return `${who.name} from the Sun. Its stars lie ${distText(Math.min(...who.stars.filter((i) => !sky.S.far[i]).map((i) => sky.S.dist[i])) * A.LY).replace('about ', '')} to ${distText(Math.max(...who.stars.filter((i) => !sky.S.far[i]).map((i) => sky.S.dist[i])) * A.LY)} away. Drag “Leave the Sun” and watch which ones move.`;
      const sunMag = 4.83 + 5 * Math.log10(s.away / A.LY / 10);
      const near = who.stars.filter((i) => !sky.S.far[i]).sort((a, b) => sky.S.dist[a] - sky.S.dist[b])[0];
      return `${two(s.away)} light-years to one side of the Sun. ${sky.starName(top) || 'One star'} has swung farthest, ${shift < 10 ? shift.toFixed(1) : Math.round(shift)}°${top === near ? ', because it is the nearest of the figure’s stars to the Sun' : ': the stars nearest the Sun swing most'}. The Sun, ringed, is magnitude ${magText(sunMag)}: ${sunMag < 4 ? 'an ordinary star' : sunMag < 6 ? 'a faint star' : sunMag < 6.5 ? 'at the limit of the eye' : 'too faint to see without a telescope'}.`;
    }
    if (Math.abs(kyr) < 0.05) return `${who.name} as it is now. Drag “Years from now” either way: the figure is a snapshot.`;
    const yrs = `${num(Math.abs(kyr) * 1000)} years ${kyr > 0 ? 'from now' : 'ago'}`;
    return `${who.name}, ${yrs}. Of its stars ${sky.starName(top) || 'one'} ${kyr > 0 ? 'will have' : 'had'} moved farthest across the sky: ${shift < 10 ? shift.toFixed(1) : Math.round(shift)}°, ${shift < 0.4 ? 'less than the width of the Moon' : shift < 0.75 ? 'about the width of the Moon' : `${num(shift * 2)} times the width of the Moon`}.`;
  }
  if (f === 'zodiac') {
    const id = sunCon(sky, fr), path = sunPath(sky, s.year), at = path.find((p) => p.id === id), who = sky.con(id);
    const start = dateText(at.from), end = dateText(at.from + at.days - 1);
    const sign = SIGNS[Math.floor(A.wrap(A.sunLongitude(Math.floor(s.day) + s.hour / 24)) / 30)];
    return `${dateText(Math.floor(s.day) + Math.floor(s.hour / 24))}${s.year === NOW_YEAR ? '' : `, ${yearText(s.year)}`}: the Sun is in ${who.name}, where it stays ${Math.round(at.days)} days, from ${start} to ${end}. By the calendar of the signs it is in ${sign}${sign === who.name ? '.' : s.year < -400 ? ', though the signs were not set until about 400 BC.' : `: the signs keep the places the constellations had ${s.year > 1200 && s.year < 2800 ? 'over two thousand years ago' : 'when they were set, about 400 BC'}.`}`;
  }
  if (f === 'pole') {
    const [name, off] = poleStar(sky, fr, 90), [ra, dec] = A.lonLat(fr.poleJ), eq = sky.con(sky.find(...A.lonLat(A.apply(A.transpose(fr.P), [1, 0, 0]))));
    return `${yearText(s.year)}: the north pole of the sky is in ${sky.con(sky.find(ra, dec)).name}. ${off < 1.5 ? `${name} is ${off.toFixed(1)}° from it: a true pole star.` : off < 5 ? `${name}, ${off.toFixed(1)}° off, is the nearest bright star: a rough pole star.` : `No bright star marks it; the nearest, ${name}, is ${Math.round(off)}° away.`} At the March equinox the Sun is in ${eq.name}.`;
  }
  const up = sky.cons.map((k) => ({ k, ...placeNow(k.center, s, fr) }));
  if (f === 'night' || f === 'lat') {
    const ranges = sky.cons.map((k) => ({ k, p: polar(latRange(sky, k, s.year), lat) }));
    const always = ranges.filter((r) => r.p === 1).sort((a, b) => b.k.area - a.k.area).map((r) => r.k.name), never = ranges.filter((r) => r.p === -1).sort((a, b) => b.k.area - a.k.area).map((r) => r.k.name);
    if (Math.abs(lat) < 0.5) return 'On the equator both poles of the sky lie on the horizon. Nothing stays up and nothing stays down: every one of the 88 rises and sets.';
    if (Math.abs(lat) > 89.5) return `At the ${north ? 'North' : 'South'} Pole the sky’s pole is overhead and nothing rises or sets. ${always.length} constellations are always up, ${never.length} are never seen, and the rest are cut by the horizon for good.`;
    return `From ${latText(lat)} the pole of the sky is ${Math.round(Math.abs(lat))}° up in the ${north ? 'north' : 'south'}. Never setting here: ${list(always)}. Never rising: ${list(never)}.`;
  }
  const d = daylight(fr.sunAlt), high = up.filter((u) => u.alt > 0).sort((a, b) => b.alt - a.alt);
  const polar90 = Math.abs(lat) > 89.5, turns = (u) => !u.always && !u.never; // at a pole nothing rises or sets, and every way is south (or north)
  const dueS = !polar90 && up.filter((u) => u.alt > 12 && u.alt < 75 && Math.abs(A.fold(u.az - (north ? 180 : 0))) < 22).sort((a, b) => a.k.rank - b.k.rank)[0];
  const east = !polar90 && up.filter((u) => turns(u) && u.alt > 2 && u.alt < 28 && Math.abs(A.fold(u.az - 90)) < 40).sort((a, b) => a.k.rank - b.k.rank)[0];
  const west = !polar90 && up.filter((u) => turns(u) && u.alt > 2 && u.alt < 28 && Math.abs(A.fold(u.az - 270)) < 40).sort((a, b) => a.k.rank - b.k.rank)[0];
  const sunIn = sky.con(sunCon(sky, fr)).name;
  const parts = [`${high[0].alt > 75 ? 'Overhead' : 'Highest'}: ${high[0].k.name}.`];
  if (dueS) parts.push(`Due ${north ? 'south' : 'north'}: ${dueS.k.name}.`);
  if (east) parts.push(`Rising in the east: ${east.k.name}.`);
  if (west) parts.push(`Setting in the west: ${west.k.name}.`);
  if (f === 'year') return `${whenText(s)}. ${parts.join(' ')} The Sun is in ${sunIn}, so ${sunIn} and its neighbors are up only by day.`;
  if (s.cam?.mode === 'chart') return `The sky as a chart, north up: no ground and no daylight. On ${dateText(Math.floor(s.day))} the Sun is in ${sunIn}, so ${sunIn} and its neighbors are up only by day, and the figures on the far side of the sky from it are up all night.`;
  // The Moon and whichever planets are up and bright enough to show through what daylight there is.
  const lim = s.daylight ? d.limit : LIMIT, wand = (live.bodies ?? []).filter((b) => b.alt > 3 && (b.kind === 'moon' || b.mag < lim));
  const also = wand.length ? ` Up with the stars: ${list(wand.map((b) => `${b.kind === 'moon' ? `the Moon (${phaseName(b.elong).replace(/^(a|at) /, '')})` : b.name} in ${sky.con(b.con).name}`), 6)}.` : '';
  return `${sunWords(fr.sunAlt, s.daylight)} ${fr.sunAlt > -6 && d.day > 0 ? `It is in ${sunIn}.` : parts.join(' ')}${also}`;
}
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

/** "At this place and time": [label, value, small]. */
export function vitals(sky, s, fr) {
  const north = s.lat >= 0, [name, off] = poleStar(sky, fr, s.lat);
  const sirius = sky.dir(sky.starAt('Sirius')), pleiades = sky.objects.find((o) => o.id === 'pleiades').dir;
  const ret = (d, depth) => {
    const day = dawnReturn(d, s.lat, s.year, depth), p = placeNow(d, s, fr);
    if (day !== null) return [dateText(day), 'first seen before sunrise'];
    // No dawn return: it never rises, it never sets, or the nights when it would come back are too light to see it.
    return p.never ? ['never rises here', ''] : p.always ? ['never sets here', ''] : ['no dawn return here', 'the summer nights are too light'];
  };
  const ranges = sky.cons.map((k) => polar(latRange(sky, k, s.year), s.lat));
  const eq = sky.con(sky.find(...A.lonLat(A.apply(A.transpose(fr.P), [1, 0, 0])))).name;
  return [
    ['The Sun', `in ${sky.con(sunCon(sky, fr)).name}`, fr.sunAlt >= 0 ? `${Math.round(fr.sunAlt)}° up` : `${Math.round(-fr.sunAlt)}° below the horizon`],
    ['Pole of the sky', Math.abs(s.lat) < 0.5 ? 'on the horizon' : `${Math.round(Math.abs(s.lat))}° up, due ${north ? 'north' : 'south'}`, off < 12 ? `${name} is ${off < 3 ? off.toFixed(1) : Math.round(off)}° from it` : 'no bright star near it'],
    ['Never set here', `${ranges.filter((p) => p === 1).length} of the 88`, `${ranges.filter((p) => p === -1).length} never rise`],
    ['Sirius returns at dawn', ...ret(sirius, 9)],
    ['The Pleiades return', ...ret(pleiades, 16)],
    ['March equinox', `Sun in ${eq}`, s.year === NOW_YEAR ? 'since the first century BC' : yearText(s.year)],
  ];
}

// ---------- a constellation's card ----------

/** The line that changes with place and time. */
export function conNow(sky, c, s, fr) {
  const p = placeNow(c.center, s, fr), range = latRange(sky, c, s.year), pol = polar(range, s.lat);
  // What never rises here lies toward the other pole: the way to it is across the equator, whichever hemisphere the figure is in.
  if (pol === -1) return `From ${latText(s.lat)} it never rises. Go ${s.lat > 0 ? 'south' : 'north'} of ${latText(s.lat > 0 ? range[1] : range[0])} to see all of it.`;
  const where = p.alt > 0 ? `${Math.round(p.alt)}° up in the ${wind(p.az)}` : 'below the horizon';
  const sunny = fr.sunAlt > -6;
  if (pol === 1) return `Now: ${where}. From ${latText(s.lat)} it never sets${sunny ? ', but the Sun is up' : ''}.`;
  if (p.never) return `Now: below the horizon. From ${latText(s.lat)} only its ${s.lat > 0 ? 'northern' : 'southern'} edge ever rises.`;
  if (p.alt > 0) return `Now: ${where}${sunny ? ', in daylight' : ''}. It sets about ${hourText(p.sets)} and stands highest, ${Math.round(Math.min(90, p.top))}° up, due ${s.lat > p.dec ? 'south' : 'north'}.`;
  return `Now: below the horizon. It rises about ${hourText(p.rises)}.`;
}

/** The figures beside the story: [label, value]. */
export function conFacts(sky, c, s) {
  const { S } = sky, b = c.brightest, range = latRange(sky, c, s.year), best = bestDay(c.center, s.year);
  const path = sunPath(sky, s.year).find((p) => p.id === c.id);
  const far = c.stars.filter((i) => !S.far[i]).map((i) => S.dist[i] * A.LY);
  const out = [
    ['Brightest star', `${sky.starName(b) || 'unnamed'}, magnitude ${magText(S.mag[b])}`],
    ['Size', `${num(c.area)} square degrees: ${ordinal(c.rank)} of 88`],
    ['Stars the eye can see', `${c.count}`],
    ['Best evenings', `around ${dateText(best)}, highest at 9 pm`],
    ['Seen whole from', range[0] > range[1] ? 'nowhere all at once' : `${range[1] >= 89.5 ? 'the North Pole' : Math.abs(range[1]) < 1.5 ? 'the equator' : latText(range[1])} to ${range[0] <= -89.5 ? 'the South Pole' : Math.abs(range[0]) < 1.5 ? 'the equator' : latText(range[0])}`],
    ['Its figure’s stars', `${two(Math.min(...far))} to ${two(Math.max(...far))} light-years away`],
  ];
  if (path) out.push(['The Sun is in it', `${dateText(path.from)} to ${dateText(path.from + path.days - 1)}: ${Math.round(path.days)} days`]);
  return out;
}
const ordinal = (n) => (n === 1 ? 'the largest' : n === 88 ? 'the smallest' : `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'} largest`);

// ---------- the rest of the page's words ----------

export const FACTS = [
  '<b>A constellation is a patch of sky, not a picture.</b> The International Astronomical Union agreed on the list of 88 in 1922 and approved borders drawn by Eugène Delporte in 1928; they were published in 1930. The borders follow the grid of sky coordinates as it stood in 1875, which is why they run in steps; precession has since tilted them slightly.',
  '<b>Everything in the sky has an address.</b> “Alpha Centauri”, “the Andromeda galaxy” and “the Perseid meteors” all name the constellation they are seen in. The Greek letters come from Johann Bayer’s atlas of 1603: roughly in order of brightness within each constellation, but not reliably. Rigel outshines Betelgeuse, which got Orion’s alpha.',
  '<b>Most star names are Arabic.</b> Many began as Ptolemy’s Greek descriptions of where a star sits in its figure, translated in Baghdad and garbled on their way into Latin: Deneb is “tail”, Rigel “foot”, Fomalhaut “mouth of the fish”, Betelgeuse most likely “hand of the giant”.',
  '<b>The Big Dipper is not a constellation.</b> Nor are the Summer Triangle, the Teapot or the Pleiades. A well-known pattern that is not one of the 88 is called an asterism. It may be part of a constellation or made from several.',
  '<b>The wanderers.</b> Five bright points do not keep their places among the stars: Mercury, Venus, Mars, Jupiter and Saturn. “Planet” is from the Greek for wanderer. With the Sun and the Moon they made seven, and the seven days of the week are named for them: plainly in Saturday, Sunday and Monday, and for the rest in French or Spanish, where Tuesday is Mars’s day (mardi, martes). They never stray far from the Sun’s path, the dashed line, because the planets’ orbits lie nearly in one plane, and we look along it. A planet also shines steadily where a star twinkles: it shows a tiny disk, not a point, and the air’s shimmer averages out across it.',
  '<b>Other skies.</b> China’s astronomers divided the same stars quite differently: 283 small groups, organized as an empire with a court, markets and armies. The Inca, and many Aboriginal Australian peoples, also saw figures in the dark dust lanes of the Milky Way, such as the Emu, whose head is the Coalsack beside the Southern Cross.',
  '<b>Magnitudes run backward.</b> Greek astronomers sorted stars into six classes, the brightest first: the scheme is credited to Hipparchus and survives in Ptolemy’s catalog. The modern scale keeps that: each step is 2.5 times fainter, five steps exactly 100 times. The faintest stars the eye can see in a dark sky are about 6.5. From a city the limit is nearer 3 or 4, and the 8,900 stars here become a few hundred.',
  '<b>Why the old figures stop where they do.</b> The Greek constellations leave an empty circle in the south, and its center is not today’s south pole. Some historians have used that to argue the figures were first put together by people near 36° north, anywhere from before 2000 BC to about 1100 BC; the dating is disputed.',
];

export const HONEST = 'Stars: places, distances and motions across the sky from the Hipparcos satellite, by way of the HYG catalog (speeds toward or away from us are from other catalogs, and are missing, so taken as zero, for about 420 stars); their colors are the measured ones, strengthened a little so they show. Time is by the Sun (noon is when it is highest), so a clock can differ by an hour or more. The Moon and the five planets the eye can see are shown for this year only, since where they are depends on the year, and are placed for the middle of your device’s time zone: the planets to a small fraction of a degree, the Moon to about its own width. The Moon’s glare, which hides faint stars, is left out, and so are Saturn’s rings in its brightness. The widest views leave out the faintest stars. The air’s bending of light at the horizon is left out, and dates of dawn returns can be off by several days. Precession is one steady turn at today’s rate: good to a degree or two over a few thousand years, less beyond. Changing the year moves only the pole: the stars stay where they are now, though over 10,000 years the nearest shift by several degrees (Arcturus by 9). Dates are by today’s calendar carried backward, with the March equinox always near March 20; history books use the Julian calendar, about three weeks different by 3000 BC. Away from the Sun and through time, each star keeps a straight course at its measured speed, a fair approximation for a few hundred thousand years. The figure lines are one common choice; only the borders are official. Distances past a few hundred light-years are uncertain by a tenth or more. The Milky Way is ESO/S. Brunier’s photograph of the whole sky with its stars taken out.';

export const LINKS = [['galaxy', 'The Milky Way, where these stars are'], ['compare?view=light', 'Why some stars look brighter'], ['star', 'Inside a star'], ['moon', 'The Sun, Earth and Moon'], ['about', 'Sources and accuracy']];
