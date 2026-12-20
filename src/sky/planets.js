// The Moon and the five planets the eye can see, for a date of this year: where each is among the stars, how
// bright, how far. Pure: it runs in Node.
//
// Sources:
//   Planets: E. M. Standish & J. G. Williams, "Keplerian elements for approximate positions of the major
//     planets" (JPL Solar System Dynamics, ssd.jpl.nasa.gov/planets/approx_pos.html), Table 1: mean elements and
//     their rates for 1800 to 2050, in the plane of Earth's orbit as it was in 2000. JPL gives their errors as
//     under a minute of arc for Mercury to Mars, up to 7 for Jupiter and 10 for Saturn (a third of the Moon's
//     width). Earth is taken as the Earth–Moon pair's center of mass; light's travel time is left out.
//   Brightness: the Astronomical Almanac's formulas as given by Meeus, Astronomical Algorithms, chapter 41
//     (from memory, then checked against JPL Horizons; see the fact-check log). Saturn's rings are left out, so
//     it can run up to a magnitude faint when they are wide open.
//   The Moon: the Moon page's own ephemeris (src/moon/ephem.js), turned from the equinox of the date to 2000's.

import * as A from './astro.js';
import { at as moonAt, jdOf, RE_KM, AU_KM } from '../moon/ephem.js';

const RAD = Math.PI / 180;

// a (AU), e, I, L, longitude of perihelion, longitude of the node (degrees), then each one's change a century.
const ELEMENTS = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
};
// Brightness at 1 AU from the Sun and from us, fully lit, and how it falls with the phase angle (degrees).
const BRIGHT = {
  mercury: (a) => -0.42 + 0.0380 * a - 0.000273 * a * a + 0.000002 * a ** 3,
  venus: (a) => -4.40 + 0.0009 * a + 0.000239 * a * a - 0.00000065 * a ** 3,
  mars: (a) => -1.52 + 0.016 * a,
  jupiter: (a) => -9.40 + 0.005 * a,
  saturn: () => -8.88,
};
export const PLANETS = [
  { id: 'mercury', name: 'Mercury', color: [222, 214, 200] },
  { id: 'venus', name: 'Venus', color: [255, 250, 232] },
  { id: 'mars', name: 'Mars', color: [255, 158, 110] },
  { id: 'jupiter', name: 'Jupiter', color: [255, 236, 204] },
  { id: 'saturn', name: 'Saturn', color: [240, 220, 160] },
];

/** A planet's place from the Sun, in AU, in the plane of Earth's orbit (of 2000). T: centuries from 2000. */
export function fromSun(id, T) {
  const el = ELEMENTS[id], [a, e, I, L, peri, node] = [0, 1, 2, 3, 4, 5].map((k) => el[k] + el[k + 6] * T);
  const M = A.fold(L - peri) * RAD;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) E += (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (peri - node) * RAD, O = node * RAD, i = I * RAD;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  return [
    (cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y,
    (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y,
    sw * si * x + cw * si * y,
  ];
}

const FROM_ECLIPTIC = A.transpose(A.TO_ECLIPTIC);
const PHASES = ['new', 'a waxing crescent', 'at first quarter', 'waxing gibbous', 'full', 'waning gibbous', 'at last quarter', 'a waning crescent'];
/** The Moon's phase in words, from how far round from the Sun it is (0 new, 180 full) */
export const phaseName = (elong) => {
  const e = A.wrap(elong);
  return e < 8 || e > 352 ? PHASES[0] : e < 82 ? PHASES[1] : e < 98 ? PHASES[2] : e < 172 ? PHASES[3] : e < 188 ? PHASES[4] : e < 262 ? PHASES[5] : e < 278 ? PHASES[6] : PHASES[7];
};

/**
 * The longitude, east of Greenwich, that this device's time zone is centered on: the page keeps time by the Sun
 * and never asks where on Earth the reader is, and the Moon moves its own width in an hour.
 */
export function zoneLongitude(year = new Date().getFullYear()) {
  const off = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset()); // standard time
  return A.clamp(-off / 4, -180, 180);
}

/** The Julian day (UT) of the page's moment: a day of the year, an hour by the Sun (12 to 36), at a longitude. */
export function julianDay(year, day, hour, lonEast = 0) {
  const [m, d] = A.monthDay(day);
  return jdOf(year, m + 1, d) + (hour - lonEast / 15) / 24;
}

/**
 * The Moon and the planets at a Julian day. `zenith`: the J2000 direction overhead, to see the Moon from the
 * ground and not from Earth's center (it shifts by up to a degree); leave it out for the view from the center.
 * Each: { id, name, kind, dir (J2000), mag, elong (degrees from the Sun), lit (share of the disk), and au or km }.
 */
export function wanderers(jd, zenith) {
  const T = (jd - 2451545) / 36525, earth = fromSun('earth', T), sunDir = A.norm(earth.map((v) => -v));
  const out = PLANETS.map((p) => {
    const h = fromSun(p.id, T), g = h.map((v, k) => v - earth[k]), r = Math.hypot(...h), delta = Math.hypot(...g);
    const phase = Math.acos(A.clamp(A.dot(h, g) / (r * delta), -1, 1)) / RAD;
    return {
      ...p, kind: 'planet', dir: A.apply(FROM_ECLIPTIC, A.norm(g)), au: delta, sunAu: r,
      mag: BRIGHT[p.id](phase) + 5 * Math.log10(r * delta), elong: A.sep(g, sunDir), lit: (1 + Math.cos(phase * RAD)) / 2,
      evening: A.fold(A.lonLat(g)[0] - A.lonLat(sunDir)[0]) > 0,
    };
  });
  const m = moonAt(jd), lon = m.lonM - A.PRECESSION * (jd - 2451545) / 365.25, dist = m.distKm / RE_KM;
  let v = A.apply(FROM_ECLIPTIC, A.unit(lon, m.latM)).map((x) => x * dist);
  if (zenith) v = v.map((x, k) => x - zenith[k]);
  out.push({
    id: 'moon', name: 'the Moon', kind: 'moon', color: [240, 236, 224], dir: A.norm(v), km: Math.hypot(...v) * RE_KM,
    // Full, it is about magnitude −12.7; the rest is a rough fit to how steeply it fades toward new.
    mag: -12.7 + 0.026 * Math.abs(180 - Math.abs(m.elong)) + 4e-9 * Math.abs(180 - Math.abs(m.elong)) ** 4,
    elong: A.wrap(m.elong), lit: m.lit, deg: m.moonDeg, evening: m.elong > 0,
  });
  return out;
}
export { AU_KM };
