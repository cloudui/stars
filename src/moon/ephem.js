// Where the Moon and the Sun are, as seen from Earth's center, at any moment from 1900 to 2100. Pure: no DOM, no
// three.js, so it runs in Node for checking.
//
// The Moon is the main periodic terms of the ELP-2000/82 lunar theory as shortened by Jean Meeus ("Astronomical
// Algorithms", 2nd ed., 1998, chapter 47): 60 terms each in longitude, distance and latitude. Checked against
// JPL Horizons at seven dates from 1913 to 2050: within 0.005 degrees in direction and 40 km in distance; and against
// NASA's eclipse catalog for 2015 to 2027: every eclipse found, of the right kind, within a minute of its time (new and full moons
// 10 to 40 seconds late). The Sun is Meeus's chapter 25 with its aberration; nutation and the Moon's light-time are
// left out (nutation moves both bodies alike).
//
// Coordinates: the ecliptic of date. x toward the March equinox, z toward the ecliptic's north pole. Lengths in
// Earth's equatorial radii unless a name says km.

export const RE_KM = 6378.14, RM_KM = 1737.4, RS_KM = 695700, AU_KM = 149597870.7;
export const RM = RM_KM / RE_KM, RS = RS_KM / RE_KM;
export const SYNODIC = 29.530588861, SIDEREAL = 27.321661547, ANOMALISTIC = 27.554549886, DRACONIC = 27.212220817;
export const JD_LO = 2415020.5, JD_HI = 2488069.5; // 1 January 1900 to 1 January 2100
const D2R = Math.PI / 180, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const norm360 = (x) => ((x % 360) + 360) % 360;
/** The difference a - b folded into -180..180. */
export const wrap180 = (x) => norm360(x + 180) - 180;

// [D, M, M', F, longitude (1e-6 degrees, sine), distance (1e-3 km, cosine)]
const LR = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751], [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0], [3, 0, -1, 0, -892, 3258],
  [2, 1, 1, 0, -810, 2616], [4, -1, -2, 0, 759, -1897], [0, 2, -1, 0, -713, -2117], [2, 2, -1, 0, -700, 2354],
  [2, 1, -2, 0, 691, 0], [2, -1, 0, -2, 596, 0], [4, 0, 1, 0, 549, -1423], [0, 0, 4, 0, 537, -1117],
  [4, -1, 0, 0, 520, -1571], [1, 0, -2, 0, -487, -1739], [2, 1, 0, -2, -399, 0], [0, 0, 2, -2, -381, -4421],
  [1, 1, 1, 0, 351, 0], [3, 0, -2, 0, -340, 0], [4, 0, -3, 0, 330, 0], [2, -1, 2, 0, 327, 0],
  [0, 2, 1, 0, -323, 1165], [1, 1, -1, 0, 299, 0], [2, 0, 3, 0, 294, 0], [2, 0, -1, -2, 0, 8752],
];
// [D, M, M', F, latitude (1e-6 degrees, sine)]
const LAT = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463],
  [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475], [0, 1, 1, -1, -1410],
  [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107], [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833],
  [0, 0, 1, -3, 777], [4, 0, -2, 1, 671], [2, 0, 0, -3, 607], [2, 0, 2, -1, 596], [2, -1, 1, -1, 491],
  [2, 0, -2, 1, -451], [0, 0, 3, -1, 439], [2, 0, 2, 1, 422], [2, 0, -3, -1, 421], [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351], [4, 0, 0, 1, 331], [2, -1, 1, 1, 315], [2, -2, 0, -1, 302], [0, 0, 1, 3, -283],
  [2, 1, 1, -1, -229], [1, 1, 0, -1, 223], [1, 1, 0, 1, 223], [0, 1, -2, -1, -220], [2, 1, -1, -1, -220],
  [1, 0, 1, 1, -185], [2, -1, -2, -1, 181], [0, 1, 2, 1, -177], [4, 0, -2, -1, 176], [4, -1, -1, -1, 166],
  [1, 0, 1, -1, -164], [4, 0, 1, -1, 132], [1, 0, -1, -1, -119], [4, -1, 0, -1, 115], [2, -2, 0, 1, 107],
];

// ---------- time ----------

/** Julian day (UT) of a calendar date in the Gregorian calendar; the day may carry a fraction. */
export function jdOf(y, m, d, h = 0, min = 0) {
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5 + (h + min / 60) / 24;
}
/** The calendar date (UT) of a Julian day: { y, m, d, h, min }, rounded to the minute. */
export function dateOf(jd) {
  const z0 = jd + 0.5 + 0.5 / 1440, z = Math.floor(z0), f = z0 - z;
  const al = Math.floor((z - 1867216.25) / 36524.25), a = z + 1 + al - Math.floor(al / 4), b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25), dd = Math.floor(365.25 * c), e = Math.floor((b - dd) / 30.6001);
  const day = b - dd - Math.floor(30.6001 * e), m = e < 14 ? e - 1 : e - 13, y = m > 2 ? c - 4716 : c - 4715;
  const mins = Math.floor(f * 1440);
  return { y, m, d: day, h: Math.floor(mins / 60), min: mins % 60 };
}
export const jdOfUnix = (ms) => ms / 86400000 + 2440587.5;
/** Terrestrial time minus universal time, in seconds (Espenak & Meeus's polynomials for NASA's eclipse pages). */
export function deltaT(jd) {
  const y = 2000 + (jd - 2451544.5) / 365.25;
  let t;
  if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3; }
  if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
  if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
  if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
  // Measured since: about 69 seconds through the 2020s, rising slowly (the polynomial for these years runs a few seconds high).
  if (y < 2050) { t = y - 2000; return 64.7 + 0.21 * t + 0.0028 * t * t; }
  return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
}

// ---------- the Sun and the Moon ----------

/**
 * Everything about one moment. jd: Julian day, UT.
 * Returns the two bodies' ecliptic longitude and latitude (degrees) and distance, their places as vectors (Earth
 * radii), and the angles that describe the orbit at that moment.
 */
export function at(jd) {
  const T = (jd + deltaT(jd) / 86400 - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * D2R;
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * D2R;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * D2R;
  const F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T * T) * D2R;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T, E2 = E * E;
  const A1 = (119.75 + 131.849 * T) * D2R, A2 = (53.09 + 479264.290 * T) * D2R, A3 = (313.45 + 481266.484 * T) * D2R;
  let sl = 0, sr = 0, sb = 0;
  for (const [d, m, mp, f, l, r] of LR) {
    const arg = d * D + m * M + mp * Mp + f * F, e = m === 0 ? 1 : Math.abs(m) === 1 ? E : E2;
    sl += l * e * Math.sin(arg); sr += r * e * Math.cos(arg);
  }
  for (const [d, m, mp, f, b] of LAT) sb += b * (m === 0 ? 1 : Math.abs(m) === 1 ? E : E2) * Math.sin(d * D + m * M + mp * Mp + f * F);
  sl += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp * D2R - F) + 318 * Math.sin(A2);
  sb += -2235 * Math.sin(Lp * D2R) + 382 * Math.sin(A3) + 175 * Math.sin(A1 - F) + 175 * Math.sin(A1 + F) + 127 * Math.sin(Lp * D2R - Mp) - 115 * Math.sin(Lp * D2R + Mp);
  const lonM = norm360(Lp + sl / 1e6), latM = sb / 1e6, distKm = 385000.56 + sr / 1000;

  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const ecc = 0.016708634 - 0.000042037 * T, lonS = norm360(L0 + C - 0.00569); // less the 20 arcseconds by which light's travel time sets the Sun back
  const sunKm = 1.000001018 * (1 - ecc * ecc) / (1 + ecc * Math.cos(M + C * D2R)) * AU_KM;

  const vec = (lon, lat, r) => [r * Math.cos(lat * D2R) * Math.cos(lon * D2R), r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R)];
  const elong = wrap180(lonM - lonS); // 0 at new moon, 90 at first quarter, 180 at full
  // The angle Sun-Moon-Earth, which sets how much of the face we see lit.
  const moon = vec(lonM, latM, distKm / RE_KM), sun = vec(lonS, 0, sunKm / RE_KM);
  const cosPsi = (moon[0] * sun[0] + moon[1] * sun[1] + moon[2] * sun[2]) / (distKm / RE_KM) / (sunKm / RE_KM);
  const psi = Math.acos(clamp(cosPsi, -1, 1)), phaseAngle = Math.atan2(sunKm * Math.sin(psi), distKm - sunKm * Math.cos(psi));
  return {
    jd, T, lonM, latM, distKm, lonS, sunKm, moon, sun, elong,
    lit: (1 + Math.cos(phaseAngle)) / 2,
    // The orbit: where it crosses the ecliptic going north (it slides backward once in 18.6 years), where its near
    // point is (forward once in 8.85 years), and how far round from each the Moon is.
    node: norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T),
    perigee: norm360(83.3532465 + 4069.0137287 * T - 0.0103200 * T * T),
    anomaly: norm360(Mp / D2R), fromNode: norm360(F / D2R), meanLon: norm360(Lp),
    obliquity: 23.4392911 - 0.0130042 * T,
    // How far Greenwich has turned from the March equinox (sidereal time), degrees.
    gmst: norm360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T),
    moonDeg: Math.asin(RM_KM / distKm) * 2 / D2R, sunDeg: Math.asin(RS_KM / sunKm) * 2 / D2R,
  };
}

// ---------- new and full moons, and eclipses ----------

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * The Moon's shadow and Earth at one moment. `gamma`: how far the shadow's axis passes from Earth's center, in
 * Earth radii (under about 1 the middle of the shadow lands on Earth). `umbra`: the dark cone's radius where the
 * axis meets the ground (negative: the cone ends first, so the eclipse there is annular). `spot`: the place on Earth
 * nearest the axis, as a unit vector. `pen`: the outer shadow's radius at Earth.
 */
export function moonShadow(s) {
  const u = unit(sub(s.moon, s.sun)), sep = len(sub(s.moon, s.sun));
  const x0 = -dot(s.moon, u), foot = add(s.moon, u, x0), gamma = len(foot);
  const rU = (x) => RM - x * (RS - RM) / sep, rP = (x) => RM + x * (RS + RM) / sep;
  const hits = gamma < 1, xHit = hits ? x0 - Math.sqrt(1 - gamma * gamma) : x0;
  return {
    gamma, signed: foot[2] >= 0 ? gamma : -gamma, hits, axis: u, x0,
    umbra: rU(xHit), umbraMid: rU(x0), pen: rP(x0),
    spot: hits ? add(s.moon, u, xHit) : unit(foot),
    // The Moon must be between us and the Sun, not on the far side.
    ahead: dot(s.moon, s.sun) > 0,
  };
}
/** Earth's shadow at the Moon. `off`: the Moon's center from the shadow's axis; `umbra`, `pen`: the two radii there. */
export function earthShadow(s) {
  const a = unit([-s.sun[0], -s.sun[1], -s.sun[2]]), x = dot(s.moon, a), sd = len(s.sun);
  const off = len(sub(s.moon, [a[0] * x, a[1] * x, a[2] * x]));
  // Earth's air makes its shadow a little larger than plain geometry gives. Eclipse tables long used 2%; with the
  // equatorial radius used here, 1.27% matches NASA's magnitudes and lengths of totality (2015 to 2026) better.
  const umbra = 1.0127 * (1 - x * (RS - 1) / sd), pen = 1.0127 * (1 + x * (RS + 1) / sd);
  return { off, umbra, pen, behind: x > 0, mag: (umbra - off + RM) / (2 * RM), penMag: (pen - off + RM) / (2 * RM) };
}

/** Smallest value of fn(jd) within `half` days of jd0: [jd, value]. */
function least(fn, jd0, half) {
  let a = jd0 - half, b = jd0 + half;
  const g = 0.381966;
  let x1 = a + g * (b - a), x2 = b - g * (b - a), f1 = fn(x1), f2 = fn(x2);
  for (let i = 0; i < 40; i++) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = a + g * (b - a); f1 = fn(x1); } else { a = x1; x1 = x2; f1 = f2; x2 = b - g * (b - a); f2 = fn(x2); }
  }
  return f1 < f2 ? [x1, f1] : [x2, f2];
}

const cache = new Map();
/**
 * Lunation k (k = 0 is the new moon of 6 January 2000): its new moon and the full moon after it, each
 * { jd, kind, lat (the Moon's ecliptic latitude then), eclipse }. An eclipse is { type, jd (its middle), ... }.
 */
export function lunation(k) {
  if (cache.has(k)) return cache.get(k);
  const out = ['new', 'full'].map((kind) => {
    let jd = 2451550.09766 + SYNODIC * (k + (kind === 'full' ? 0.5 : 0));
    for (let i = 0; i < 6; i++) jd -= wrap180(at(jd).elong - (kind === 'full' ? 180 : 0)) / 12.1908;
    const s = at(jd);
    let eclipse = null;
    if (kind === 'new' && Math.abs(s.latM) < 1.7) {
      const [mid] = least((t) => moonShadow(at(t)).gamma, jd, 0.25), sh = moonShadow(at(mid));
      if (sh.gamma < 1 + sh.pen) {
        // Central when the axis itself lands on Earth (Earth is slightly flattened: 0.9972 covers the polar cases).
        const central = sh.gamma < 0.9972;
        const type = !central ? 'partial' : sh.umbra > 0 && sh.umbraMid < 0 ? 'hybrid' : sh.umbra > 0 ? 'total' : 'annular';
        // Width of the dark track where the axis lands, and the longest the Sun stays covered (or ringed) there.
        eclipse = { body: 'sun', type, jd: mid, gamma: sh.signed, widthKm: central ? Math.abs(sh.umbra) * 2 * RE_KM / Math.max(0.2, Math.sqrt(1 - sh.gamma * sh.gamma)) : 0 };
        if (central) eclipse.seconds = centralSeconds(mid);
      }
    }
    if (kind === 'full' && Math.abs(s.latM) < 1.7) {
      const [mid] = least((t) => earthShadow(at(t)).off, jd, 0.25), sh = earthShadow(at(mid));
      const type = sh.off + RM < sh.umbra ? 'total' : sh.off - RM < sh.umbra ? 'partial' : sh.off - RM < sh.pen ? 'penumbral' : null;
      if (type) {
        eclipse = { body: 'moon', type, jd: mid, mag: sh.mag, penMag: sh.penMag };
        if (type === 'total') eclipse.seconds = spanSeconds((t) => { const e = earthShadow(at(t)); return e.umbra - e.off - RM; }, mid, 0.06);
      }
    }
    return { jd, kind, lat: s.latM, distKm: s.distKm, eclipse, k };
  });
  cache.set(k, out);
  return out;
}
/** How long fn stays positive around jd (it is positive there), in seconds. */
function spanSeconds(fn, jd, reach) {
  const edge = (dir) => { let a = jd, b = jd + dir * reach; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (fn(m) > 0) a = m; else b = m; } return a; };
  return (edge(1) - edge(-1)) * 86400;
}
/**
 * How long the Sun stays fully covered (or ringed) for someone standing where the shadow's axis lands at mid-eclipse.
 * They are carried east by Earth's turning while the shadow overtakes them, which is why totality lasts longest near
 * the equator at midday.
 */
function centralSeconds(mid) {
  const s0 = at(mid), sh0 = moonShadow(s0), eps = s0.obliquity * D2R, pole = [0, Math.sin(eps), Math.cos(eps)];
  const rate = TAU * 1.00273790935; // radians a day
  const here = (t) => { // the place, turned about the pole by the time since mid-eclipse
    const a = (t - mid) * rate, p = sh0.spot, c = Math.cos(a), sn = Math.sin(a), kx = cross(pole, p), kd = dot(pole, p);
    return [p[0] * c + kx[0] * sn + pole[0] * kd * (1 - c), p[1] * c + kx[1] * sn + pole[1] * kd * (1 - c), p[2] * c + kx[2] * sn + pole[2] * kd * (1 - c)];
  };
  const inside = (t) => {
    const s = at(t), p = here(t), toS = sub(s.sun, p), toM = sub(s.moon, p);
    const sepA = len(cross(unit(toS), unit(toM))), aS = RS / len(toS), aM = RM / len(toM);
    return Math.abs(aM - aS) - sepA;
  };
  return inside(mid) > 0 ? spanSeconds(inside, mid, 0.012) : 0;
}

const kOf = (jd) => Math.floor((jd - 2451550.09766) / SYNODIC);
/** Every new and full moon between two Julian days, in order. */
export function syzygies(jd0, jd1) {
  const out = [];
  for (let k = kOf(jd0) - 1; k <= kOf(jd1) + 1; k++) for (const e of lunation(k)) if (e.jd >= jd0 && e.jd <= jd1) out.push(e);
  return out;
}
/** The next (dir 1) or previous (dir -1) new or full moon that passes `test`, from jd; null past the ends. */
export function seek(jd, dir, test = () => true) {
  // A real new moon can fall half a day either side of the average one that numbers it, so start one early.
  for (let k = kOf(jd) - dir, n = 0; n < 2600; k += dir, n++) {
    const pair = dir > 0 ? lunation(k) : [...lunation(k)].reverse();
    for (const e of pair) {
      const when = e.eclipse && test.useMid ? e.eclipse.jd : e.jd;
      if ((when - jd) * dir > 1e-4 && test(e)) return when < JD_LO || when > JD_HI ? null : e;
    }
  }
  return null;
}
/** The nearest closest point (perigee) or farthest point (apogee) of the orbit to jd: [jd, km]. */
export function apsis(jd, far = false) {
  const a = at(jd).anomaly, back = (far ? norm360(a - 180) : a) / 360 * ANOMALISTIC;
  const near = back < ANOMALISTIC / 2 ? jd - back : jd + (ANOMALISTIC - back);
  const [t, v] = least((x) => (far ? -1 : 1) * at(x).distKm, near, 2.5);
  return [t, Math.abs(v)];
}
