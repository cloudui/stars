// The geometry of the sky: where the stars are from a place on Earth at a date and an hour, how the pole
// drifts over the centuries, which constellation a point is in, and how the stars look from somewhere else or
// at another time. Pure: it runs in Node.
//
// Frames, all right-handed, as rows of 3x3 matrices (arrays of 9):
//   J2000 equatorial: x to the March equinox of 2000, z to the north celestial pole of 2000.
//   Equatorial of date: the same for the chosen year. The pole circles the pole of Earth's orbit once in about
//     25,800 years; here that is one steady turn at today's rate with today's tilt (the real rate and tilt
//     change a little: within a degree or two over a few thousand years, more beyond).
//   Horizon: x east, y north, z up.
//
// Time is by the Sun: noon is when the Sun is due south (or north), so there are no time zones and no equation
// of time. A date sets the Sun's place on its yearly path as in this century.

const RAD = Math.PI / 180;
export const OBLIQUITY = 23.4393; // degrees, at 2000
export const PRECESSION = 50.29 / 3600; // degrees a year along the ecliptic (the general precession in longitude)
export const PRECESSION_YEARS = 360 / PRECESSION; // about 25,770
export const LY = 3.26156; // light-years in a parsec
const KMS = 1.022712e-3; // one km/s, in parsecs per thousand years

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const wrap = (deg) => ((deg % 360) + 360) % 360;
/** An angle folded into -180..180. */
export const fold = (deg) => wrap(deg + 180) - 180;

// ---------- small matrix kit ----------

export const mul = (a, b) => {
  const o = new Array(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
export const apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const transpose = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const rotX = (deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [1, 0, 0, 0, c, s, 0, -s, c]; }; // turns the frame, not the vector
const rotZ = (deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [c, s, 0, -s, c, 0, 0, 0, 1]; };

export const unit = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
export const lonLat = (v) => [wrap(Math.atan2(v[1], v[0]) / RAD), Math.asin(clamp(v[2] / Math.hypot(v[0], v[1], v[2]), -1, 1)) / RAD];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** The angle between two directions, degrees. */
export const sep = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b)) / RAD;

// ---------- frames ----------

/** Equatorial to ecliptic (of the same date). */
export const TO_ECLIPTIC = rotX(OBLIQUITY);
const FROM_ECLIPTIC = transpose(TO_ECLIPTIC);
/** J2000 equatorial to the equatorial frame of a year: every star's ecliptic longitude grows by the precession. */
export function precession(year) {
  return mul(FROM_ECLIPTIC, mul(rotZ(-PRECESSION * (year - 2000)), TO_ECLIPTIC));
}
/** J2000 equatorial to galactic (the IAU's 1958 system, as a rotation of J2000). */
export const TO_GALACTIC = [
  -0.0548755604, -0.8734370902, -0.4838350155,
  0.4941094279, -0.4448296300, 0.7469822445,
  -0.8676661490, -0.1980763734, 0.4559837762,
];

// Days from 2000 January 1.5 to the start of the year the calendar is read in.
const YEAR0 = 2026, N0 = 9496.5;
/** The Sun's ecliptic longitude (of date), degrees, at a day of the year (0 is the start of January 1). */
export function sunLongitude(day) {
  const n = N0 + day, g = (357.528 + 0.9856003 * n) * RAD;
  return wrap(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
}
/** The Sun's direction in the equatorial frame of date. */
export function sunEq(day) {
  const l = sunLongitude(day) * RAD, e = OBLIQUITY * RAD;
  return [Math.cos(l), Math.sin(l) * Math.cos(e), Math.sin(l) * Math.sin(e)];
}
/** Local sidereal time, degrees: the right ascension on the meridian, at an hour by the Sun (12 is noon). */
export function siderealTime(day, hour) {
  const s = sunEq(Math.floor(day) + hour / 24);
  return wrap(Math.atan2(s[1], s[0]) / RAD + (hour - 12) * 15);
}
/** Equatorial of date to the horizon frame (east, north, up) at a latitude and a sidereal time. */
export function toHorizon(lat, lst) {
  const c = Math.cos(lat * RAD), s = Math.sin(lat * RAD);
  // After turning by the sidereal time: x is the point of the equator on the meridian, y is east, z the pole.
  const tilt = [0, 1, 0, -s, 0, c, c, 0, s];
  return mul(tilt, rotZ(lst));
}
/**
 * A frame to the view looking along (lon, lat) in it, with its z axis up on screen: rows are right, up, forward.
 * In the horizon frame lon is counted from east through north, so use `lookAzimuth` there.
 */
export function look(lon, lat) {
  const f = unit(lon, clamp(lat, -89.9, 89.9)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
  return [...r, ...u, ...f];
}
/** The view looking toward an azimuth (0 north, 90 east) and an altitude, from the horizon frame. */
export const lookAzimuth = (az, alt) => look(90 - az, alt);
/** Azimuth (0 north, 90 east) and altitude of a direction in the horizon frame. */
export const azAlt = (h) => [wrap(Math.atan2(h[0], h[1]) / RAD), Math.asin(clamp(h[2], -1, 1)) / RAD];

// The view is drawn in stereographic projection, as planetarium charts are: shapes keep their form right out to
// the edge of a wide view. A direction (x right, y up, z forward) lands at 2x/(1+z), 2y/(1+z).
export const project = (v) => (v[2] > -0.985 ? [2 * v[0] / (1 + v[2]), 2 * v[1] / (1 + v[2])] : null);
export const unproject = (X, Y) => { const q = X * X + Y * Y; return [4 * X / (4 + q), 4 * Y / (4 + q), (4 - q) / (4 + q)]; };
/** Screen pixels per unit of the projection, for a view `deg` wide across `px` pixels. */
export const scaleFor = (deg, px) => px / (4 * Math.tan(deg * RAD / 4));

// ---------- the catalog ----------

/**
 * Unpack public/skydata/stars.bin (see scripts/sky-data.mjs). Positions are in parsecs in the J2000 equatorial frame,
 * with the Sun at the origin; velocities in parsecs per thousand years. A star with no measured distance is put
 * 100,000 parsecs off, so it stays put whatever the viewpoint (as a far star would), and `far` marks it.
 */
export function decode(buffer) {
  const view = new DataView(buffer), n = view.getUint32(0, true);
  const s = {
    n, ra: new Float32Array(n), dec: new Float32Array(n), mag: new Float32Array(n), bv: new Float32Array(n), dist: new Float32Array(n),
    pos: new Float32Array(n * 3), vel: new Float32Array(n * 3), pm: new Float32Array(n * 3), con: new Uint8Array(buffer, 4 + n * 16, n), far: new Uint8Array(n),
  };
  for (let i = 0; i < n; i++) {
    const o = 4 + i * 16;
    const ra = view.getUint16(o, true) / 65536 * 360, dec = view.getInt16(o + 2, true) / 32767 * 90;
    const bv = view.getInt16(o + 6, true), d = view.getUint16(o + 8, true);
    s.ra[i] = ra; s.dec[i] = dec; s.mag[i] = view.getInt16(o + 4, true) / 100; s.bv[i] = bv === 32767 ? 0.6 : bv / 1000;
    s.far[i] = d === 65535 ? 1 : 0;
    const dist = d === 65535 ? 1e5 : 10 ** (d / 10000);
    s.dist[i] = dist;
    // Kept so a star can be placed again at another distance: proper motion (mas a year) east and north, radial velocity (km/s).
    s.pm[i * 3] = view.getInt16(o + 10, true); s.pm[i * 3 + 1] = view.getInt16(o + 12, true); s.pm[i * 3 + 2] = view.getInt16(o + 14, true) / 10;
    place(s, i, ra, dec, dist, s.pm[i * 3], s.pm[i * 3 + 1], s.pm[i * 3 + 2]);
  }
  return s;
}
/** Set star i's place and motion from right ascension, declination (degrees), distance (parsecs), proper motion (mas a year) and radial velocity (km/s). */
export function place(s, i, ra, dec, dist, pmra, pmdec, rv) {
  const ca = Math.cos(ra * RAD), sa = Math.sin(ra * RAD), cd = Math.cos(dec * RAD), sd = Math.sin(dec * RAD);
  const r = [cd * ca, cd * sa, sd], east = [-sa, ca, 0], north = [-sd * ca, -sd * sa, cd];
  // A star with no distance has no speed across the sky that means anything in parsecs: it is left still.
  const k = s.far[i] ? 0 : 4.74047e-3 * dist * KMS, ve = pmra * k, vn = pmdec * k, vr = s.far[i] ? 0 : rv * KMS;
  for (let j = 0; j < 3; j++) { s.pos[i * 3 + j] = r[j] * dist; s.vel[i * 3 + j] = east[j] * ve + north[j] * vn + r[j] * vr; }
  s.dist[i] = dist;
}

/**
 * Where star i is seen, and how bright, from `eye` (parsecs from the Sun, J2000 frame) at `kyr` thousand years
 * from now: [unit direction (J2000), magnitude, distance in parsecs].
 */
export function seen(s, i, eye, kyr) {
  const x = s.pos[i * 3] + s.vel[i * 3] * kyr - eye[0], y = s.pos[i * 3 + 1] + s.vel[i * 3 + 1] * kyr - eye[1], z = s.pos[i * 3 + 2] + s.vel[i * 3 + 2] * kyr - eye[2];
  const d = Math.hypot(x, y, z) || 1e-9;
  return [[x / d, y / d, z / d], s.mag[i] + 5 * Math.log10(d / s.dist[i]), d];
}

// ---------- which constellation a point is in ----------

// The borders (published in 1930) were drawn along lines of right ascension and declination for the year 1875, and are
// straight only in that year's coordinates. Since then precession has tilted and bent them, so the lookup and
// the drawing both go through 1875.
const TO_1875 = precession(1875), FROM_1875 = transpose(TO_1875);
const snap = (v) => Math.round(v * 60) / 60; // the corners sit on whole minutes of arc there

/**
 * Makes the lookup from the borders (`BOUNDS` in figures.js). A point is inside a border if a line from it
 * straight to the north pole crosses the border an odd number of times; the one border that holds the north pole
 * (Ursa Minor's) is the other way round. Also gives each border as a path of J2000 directions for drawing.
 */
export function makeFinder(bounds) {
  const rings = [];
  for (const [id, list] of Object.entries(bounds)) for (const ring of list) {
    const old = ring.map(([ra, dec]) => lonLat(apply(TO_1875, unit(ra, dec))).map(snap));
    let turn = 0, mean = 0;
    const edges = old.map(([a1, d1], i) => {
      const [a2, d2] = old[(i + 1) % old.length], da = fold(a2 - a1);
      turn += da; mean += d1;
      return [a1, d1, da, d2 - d1];
    });
    rings.push({ id, edges, polar: Math.abs(turn) > 180 && mean > 0 });
  }
  /** The constellation at a J2000 right ascension and declination (degrees). */
  const find = (ra, dec) => {
    const [a, d] = lonLat(apply(TO_1875, unit(ra, dec)));
    for (const ring of rings) {
      let n = 0;
      for (const [a1, d1, da, dd] of ring.edges) {
        if (da === 0) continue;
        let x = wrap(a - a1);
        if (da < 0 && x > 0) x -= 360;
        const t = x / da;
        if (t >= 0 && t < 1 && d1 + t * dd > d) n++;
      }
      if ((n % 2 === 1) !== ring.polar) return ring.id;
    }
    return null;
  };
  /** The borders of one constellation: a list of closed paths, each a list of J2000 unit directions about a degree apart. */
  find.paths = (id) => rings.filter((r) => r.id === id).map((r) => r.edges.flatMap(([a1, d1, da, dd]) => {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(da) * Math.cos(d1 * RAD), Math.abs(dd)) / 1.5));
    return Array.from({ length: steps }, (_, k) => apply(FROM_1875, unit(a1 + da * k / steps, d1 + dd * k / steps)));
  }));
  /** A border's area in square degrees (exact for sides straight in 1875's coordinates). */
  find.area = (id) => rings.filter((r) => r.id === id).reduce((sum, r) => {
    let s = 0;
    for (const [, d1, da, dd] of r.edges) s += Math.abs(dd) < 1e-9 ? Math.sin(d1 * RAD) * da * RAD : -(Math.cos((d1 + dd) * RAD) - Math.cos(d1 * RAD)) / (dd * RAD) * da * RAD;
    const whole = r.edges.reduce((t, e) => t + e[2], 0);
    return sum + (Math.abs(whole) > 180 ? 2 * Math.PI - Math.abs(s) : Math.abs(s)) / (RAD * RAD);
  }, 0);
  return find;
}

// ---------- the calendar ----------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const MONTH_STARTS = LENGTHS.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
export { MONTHS, YEAR0 };
/** Day of the year (0 to 364) as month and day. */
export function monthDay(day) {
  let d = ((Math.floor(day) % 365) + 365) % 365, m = 0;
  while (d >= LENGTHS[m]) { d -= LENGTHS[m]; m++; }
  return [m, d + 1];
}
export const dayOf = (month, date) => MONTH_STARTS[month] + date - 1;
export const dateText = (day) => { const [m, d] = monthDay(day); return `${MONTHS[m]} ${d}`; };
export function hourText(hour) {
  const h = ((hour % 24) + 24) % 24, total = Math.round(h * 60) % 1440, hh = Math.floor(total / 60), mm = total % 60;
  if (total === 0) return 'midnight';
  if (total === 720) return 'noon';
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
}
export function yearText(year) {
  const y = Math.round(year);
  // A negative year is read as that many years BC: the one-year step at the start of the era is far below anything here.
  if (y <= 0) return `${-y < 10000 ? Math.max(1, -y) : (-y).toLocaleString('en-US')} BC`;
  return y < 1000 ? `AD ${y}` : y < 10000 ? String(y) : `AD ${y.toLocaleString('en-US')}`;
}
