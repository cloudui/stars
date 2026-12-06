// Two stars in orbit around each other: the sizes, the orbit, the Roche lobes
// and what kind of pair that makes.
//
// What is exact here: Kepler's third law, the balance point (center of mass),
// the orbital speeds, the Roche geometry for a circular orbit, and the path of
// the gas stream (a particle released at the crossing point and followed
// under both stars' gravity; real streams also feel gas pressure). Roche lobe
// widths use Eggleton's (1983) formula; the lobe outlines and the inner
// crossing point (L1) are solved from the potential in the rotating frame.
//
// What is simplified: every orbit is a circle. A star's size and brightness
// come from rough main-sequence rules (width ~ M^0.8 below the Sun's mass,
// M^0.57 above; brightness ~ M^4 near the Sun's mass). A swollen star keeps
// its brightness and cools as it grows, with a floor of 3,000 K. White dwarf
// widths follow Nauenberg's (1972) mass–radius relation; neutron stars are
// 24 km across; black holes are their event horizon for no spin.
//
// The real pairs:
// - Sirius: Bond et al. (2017), masses 2.063 and 1.018, period 50.13 years,
//   semi-major axis 19.8 AU, eccentricity 0.59.
// - Alpha Centauri A and B: Akeson et al. (2021), masses 1.0788 and 0.9092,
//   radii 1.2175 and 0.8591, period 79.8 years, eccentricity 0.52.
// - Algol: Baron et al. (2012), masses 3.17 and 0.70, radii 2.73 and 3.48,
//   period 2.867 days. A later analysis (Kolbas et al. 2015) puts the masses
//   higher, at 3.39 and 0.77.
// - W Ursae Majoris: masses 1.14 and 0.55, period 0.3336 days (Gazeas et al.
//   2021).
// - T Coronae Borealis: Hinkle et al. (2025), white dwarf 1.37, red giant
//   0.69, using the Gaia distance of about 890 parsecs; period 227.57 days
//   (Fekel et al. 2000). The masses depend heavily on the distance: older work
//   gave the giant 1.12, and a fit with the distance left free gives 0.42.
// - Cygnus X-1: Miller-Jones et al. (2021), black hole 21.2, supergiant 40.6,
//   period 5.6 days, distance 2.22 kpc. The supergiant's width, 22.3 solar
//   radii, follows from their temperature (31,100 K) and luminosity.
// - The Hulse–Taylor pulsar, PSR B1913+16: Weisberg & Huang (2016), masses
//   1.438 and 1.390, period 7.75 hours, eccentricity 0.617.
// Separations not quoted above follow from the masses and the period.

import { whiteDwarfRadius, horizonKm, R_SUN_KM } from '../data/remnants.js';

export { R_SUN_KM };
export const AU_KM = 1.495979e8;
export const AU_RSUN = AU_KM / R_SUN_KM;

export const KINDS = {
  ms: { name: 'Star', a: 'a star', lo: 0.08, hi: 60 },
  wd: { name: 'White dwarf', a: 'a white dwarf', lo: 0.2, hi: 1.4 },
  ns: { name: 'Neutron star', a: 'a neutron star', lo: 1.1, hi: 2.2 },
  bh: { name: 'Black hole', a: 'a black hole', lo: 3, hi: 60 },
};
export const compact = (kind) => kind !== 'ms';

export const A_LO = 1e-5, A_HI = 100; // separation, AU
export const W_HI = 1500; // the widest a swollen star can be set, solar radii

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Width of an object left to itself, in solar radii. */
export function baseRadius(kind, M) {
  if (kind === 'wd') return whiteDwarfRadius(M);
  if (kind === 'ns') return 12 / R_SUN_KM;
  if (kind === 'bh') return horizonKm(M) / R_SUN_KM;
  return M < 1 ? M ** 0.8 : M ** 0.57;
}
function luminosity(M) {
  if (M < 0.43) return 0.23 * M ** 2.3;
  if (M < 2) return M ** 4;
  return 1.4 * M ** 3.5;
}
/** Surface temperature for drawing. */
export function temperature(kind, M, R) {
  if (kind === 'wd') return 25000;
  if (kind === 'ns') return 40000;
  if (kind === 'bh') return 0;
  return clamp(5772 * (luminosity(M) / (R * R)) ** 0.25, 3000, 45000);
}

/** Eggleton's Roche lobe radius, as a fraction of the separation. q is this star's mass over the other's. */
export function lobe(q) {
  const c = Math.cbrt(q), s = c * c;
  return (0.49 * s) / (0.6 * s + Math.log(1 + c));
}

// --- the Roche potential, with the separation as 1 and star 1 at the origin ---

function potential(x, y, mu1, mu2) {
  const r1 = Math.hypot(x, y), r2 = Math.hypot(x - 1, y);
  return -mu1 / r1 - mu2 / r2 - 0.5 * ((x - mu2) ** 2 + y * y);
}
/** Where the two lobes touch, as a fraction of the way from star 1 to star 2. */
function innerPoint(mu1, mu2) {
  let lo = 1e-6, hi = 1 - 1e-6;
  for (let i = 0; i < 60; i++) {
    const x = (lo + hi) / 2;
    const f = mu1 / (x * x) - mu2 / ((1 - x) * (1 - x)) - (x - mu2);
    if (f > 0) lo = x; else hi = x;
  }
  return (lo + hi) / 2;
}
/** The outline of one lobe: distance from its star at N evenly spaced angles, angle 0 pointing at the other star. */
function outline(mu1, mu2, xL, second, N = 72) {
  const phi = potential(xL, 0, mu1, mu2);
  const reach = second ? 1 - xL : xL;
  const out = [];
  for (let k = 0; k < N; k++) {
    const th = (k / N) * 2 * Math.PI;
    if (k === 0) { out.push(reach); continue; }
    let lo = 1e-5, hi = reach;
    for (let i = 0; i < 36; i++) {
      const r = (lo + hi) / 2;
      const x = second ? 1 - r * Math.cos(th) : r * Math.cos(th);
      if (potential(x, r * Math.sin(th), mu1, mu2) < phi) lo = r; else hi = r;
    }
    out.push((lo + hi) / 2);
  }
  return out;
}

let shapeKey = '', shape = null;
export function roche(m1, m2) {
  const key = `${m1}|${m2}`;
  if (key !== shapeKey) {
    const mu1 = m1 / (m1 + m2), mu2 = 1 - mu1, xL = innerPoint(mu1, mu2);
    shape = { xL, out1: outline(mu1, mu2, xL, false), out2: outline(mu1, mu2, xL, true) };
    shapeKey = key;
  }
  return shape;
}

// --- the stream ---

const streams = new Map();
/**
 * The path gas takes after it spills through the crossing point: a particle let go there with a
 * small push, followed under the gravity of both stars in the frame that turns with the pair
 * (the restricted three-body problem). `from` is the donor, 1 or 2; the path stops when it comes
 * within `stop` of the receiving star (its surface, or the rim of its disk). Returns points with
 * the separation as 1 and star 1 at the origin.
 */
export function streamPath(m1, m2, from, stop) {
  const key = `${m1}|${m2}|${from}|${stop.toFixed(4)}`;
  if (streams.has(key)) return streams.get(key);
  const mu1 = m1 / (m1 + m2), mu2 = 1 - mu1, xL = innerPoint(mu1, mu2), dir = from === 1 ? 1 : -1, tx = from === 1 ? 1 : 0;
  const acc = (x, y, vx, vy) => {
    const r1 = Math.hypot(x, y) ** 3, r2 = Math.hypot(x - 1, y) ** 3;
    return [
      2 * vy - (mu1 * x) / r1 - (mu2 * (x - 1)) / r2 + (x - mu2),
      -2 * vx - (mu1 * y) / r1 - (mu2 * y) / r2 + y,
    ];
  };
  let x = xL + dir * 0.004, y = 0, vx = dir * 0.03, vy = 0;
  const pts = [[xL - dir * 0.05, 0], [x, y]];
  const h = 0.002;
  for (let i = 0; i < 6000; i++) {
    // One step of fourth-order Runge–Kutta.
    const k1 = acc(x, y, vx, vy);
    const k2 = acc(x + vx * h / 2, y + vy * h / 2, vx + k1[0] * h / 2, vy + k1[1] * h / 2);
    const k3 = acc(x + (vx + k1[0] * h / 2) * h / 2, y + (vy + k1[1] * h / 2) * h / 2, vx + k2[0] * h / 2, vy + k2[1] * h / 2);
    const k4 = acc(x + (vx + k2[0] * h / 2) * h, y + (vy + k2[1] * h / 2) * h, vx + k3[0] * h, vy + k3[1] * h);
    x += h * (vx + (h / 6) * (k1[0] + k2[0] + k3[0]));
    y += h * (vy + (h / 6) * (k1[1] + k2[1] + k3[1]));
    vx += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    vy += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    if (i % 4 === 0) pts.push([x, y]);
    const d = Math.hypot(x - tx, y);
    // Stop at the surface or rim, or once it has swung round to the far side without reaching it.
    if (d <= stop || pts.length > 500) break;
  }
  pts.push([x, y]);
  if (streams.size > 40) streams.clear();
  streams.set(key, pts);
  return pts;
}

export const PAIRS = [
  {
    id: 'sirius', name: 'Sirius A and B', tag: 'A star and a white dwarf, far apart',
    k1: 'ms', m1: 2.063, r1: 1.711, n1: 'Sirius A', k2: 'wd', m2: 1.018, n2: 'Sirius B', a: 19.8,
    note: 'The brightest star in the night sky and its faint companion, 8.6 light-years away. Sirius B was once the heavier of the two, about 5 Suns; it lived fast, swelled, and is now a white dwarf. Their real orbit is a stretched ellipse that brings them from 31.5 AU to 8 AU apart.',
    links: [['star?star=sirius', 'Inside Sirius A'], ['star?star=siriusb', 'Inside Sirius B']],
  },
  {
    id: 'alphacen', name: 'Alpha Centauri A and B', tag: 'Two Sun-like stars',
    k1: 'ms', m1: 1.0788, r1: 1.2175, n1: 'Alpha Centauri A', k2: 'ms', m2: 0.9092, r2: 0.8591, n2: 'Alpha Centauri B', a: 23.3,
    note: 'The nearest star system, 4.37 light-years away: two stars much like the Sun, about as far apart as the Sun and Uranus. Proxima Centauri circles the pair from 13,000 AU. The real orbit is an ellipse, 11 to 35 AU.',
    links: [['star?star=proxima', 'Inside Proxima Centauri']],
  },
  {
    id: 'algol', name: 'Algol', tag: 'One star feeding the other',
    k1: 'ms', m1: 0.70, fill1: true, n1: 'Algol B', k2: 'ms', m2: 3.17, r2: 2.73, n2: 'Algol A', a: 0.0620,
    note: 'The “Demon Star” in Perseus, about 93 light-years away, dips to about a third of its brightness for some 10 hours every 2.87 days as the dim star crosses the bright one. The puzzle, called the Algol paradox: the lighter star is the more evolved. It was born the heavier, swelled first, and has since poured most of its mass onto its neighbor.',
  },
  {
    id: 'wuma', name: 'W Ursae Majoris', tag: 'Two stars touching',
    k1: 'ms', m1: 1.14, fill1: true, n1: 'the heavier star', k2: 'ms', m2: 0.55, fill2: true, n2: 'the lighter star', a: 0.01121,
    note: 'Two stars so close that they share their outer layers and circle each other every 8 hours, about 170 light-years away. Heat flows through the shared envelope, so both have nearly the same surface temperature even though one is twice as heavy.',
  },
  {
    id: 'tcrb', name: 'T Coronae Borealis', tag: 'A white dwarf near its limit',
    k1: 'ms', m1: 0.69, fill1: true, n1: 'the red giant', k2: 'wd', m2: 1.37, n2: 'the white dwarf', a: 0.928,
    note: 'The “Blaze Star”, roughly 3,000 light-years away. A red giant pours hydrogen onto a white dwarf that is already close to the heaviest a white dwarf can be. Every 80 years or so the hydrogen piled on its surface ignites and the pair flares to naked-eye brightness: a nova, seen in 1866 and 1946. How heavy the giant is depends on the pair’s distance, which is still uncertain.',
  },
  {
    id: 'cygx1', name: 'Cygnus X-1', tag: 'A black hole and a blue supergiant',
    k1: 'ms', m1: 40.6, r1: 22.3, n1: 'the blue supergiant', k2: 'bh', m2: 21.2, n2: 'the black hole', a: 0.244,
    note: 'The first black hole ever identified, about 7,200 light-years away, found in 1964 by the X-rays its hot disk gives off. The supergiant nearly fills its lobe and blows a fierce wind, and the black hole catches part of it.',
  },
  {
    id: 'psr', name: 'The Hulse–Taylor pulsar', tag: 'Two neutron stars spiraling together',
    k1: 'ns', m1: 1.438, n1: 'the pulsar', k2: 'ns', m2: 1.390, n2: 'its companion', a: 0.01303,
    note: 'Two neutron stars 21,000 light-years away, found in 1974. Their orbit shrinks by about 3.5 meters a year, exactly as fast as general relativity says it should if the pair is giving off gravitational waves. This was the first evidence that such waves exist, and won the 1993 Nobel Prize. The real orbit is a long ellipse, which brings the merger forward to about 300 million years.',
    links: [['star?star=crab', 'Inside a neutron star']],
  },
];

/** The smallest separation at which the two objects, left to themselves, do not overlap. */
export function minSeparation(s) {
  return ((baseRadius(s.k1, s.m1) + baseRadius(s.k2, s.m2)) * 1.15) / AU_RSUN;
}

/**
 * Everything the page shows, from a state { k1, m1, k2, m2, a (AU), w (width of star 1 as a multiple
 * of its own size, 1 or more), fill1, fill2, r1, r2 }.
 */
export function solve(s) {
  const M = s.m1 + s.m2, a = s.a, aR = a * AU_RSUN;
  const sh = roche(s.m1, s.m2);
  const lobe1 = lobe(s.m1 / s.m2) * aR, lobe2 = lobe(s.m2 / s.m1) * aR;

  const base1 = s.r1 || baseRadius(s.k1, s.m1), base2 = s.r2 || baseRadius(s.k2, s.m2);
  let R1 = s.k1 === 'ms' ? base1 * s.w : base1, R2 = base2;
  if (s.fill1) R1 = lobe1;
  if (s.fill2) R2 = lobe2;
  const fill1 = R1 / lobe1, fill2 = R2 / lobe2;
  const over1 = s.k1 === 'ms' && fill1 >= 0.999, over2 = s.k2 === 'ms' && fill2 >= 0.999;

  const periodYr = Math.sqrt(a ** 3 / M);
  const v = 29.785 * Math.sqrt(M / a); // km/s, one star relative to the other
  // Time for gravitational waves to bring a circular pair together (Peters 1964), years.
  const mergeYr = (1.502e8 * aR ** 4) / (s.m1 * s.m2 * M);

  let cls;
  const both = compact(s.k1) && compact(s.k2);
  if (both) cls = 'compact';
  else if (s.k1 === 'ms' && R1 >= aR * 0.97) cls = 'envelope';
  else if (over1 && over2) cls = 'contact';
  else if (over1 || over2) cls = compact(over1 ? s.k2 : s.k1) ? (s.k2 === 'wd' || s.k1 === 'wd' ? 'cv' : 'xray') : 'semi';
  else if (s.k1 === 'ms' && (s.k2 === 'ns' || s.k2 === 'bh') && s.m1 >= 15 && fill1 >= 0.7) cls = 'wind';
  else cls = 'detached';

  return {
    M, a, aR, sh, lobe1, lobe2, R1, R2, fill1, fill2, over1, over2, cls,
    T1: temperature(s.k1, s.m1, R1), T2: temperature(s.k2, s.m2, R2),
    periodYr, v, v1: (v * s.m2) / M, v2: (v * s.m1) / M,
    cm: (aR * s.m2) / M, // the balance point's distance from star 1, solar radii
    mergeYr,
  };
}

export const CLASSES = {
  detached: {
    sub: 'Detached binary',
    title: 'Two stars keeping their distance',
    text: 'Each star sits well inside its own Roche lobe, the teardrop of space where its gravity wins. Nothing passes between them, and each lives as it would alone. Most pairs spend most of their lives like this.',
  },
  semi: {
    sub: 'Semi-detached binary',
    title: 'One star is feeding the other',
    text: 'One star has swelled until it fills its Roche lobe. Gas at the tip of the teardrop is no longer held by either star and spills across to the neighbor. If the neighbor is small, the stream swings around it and settles into a disk; if it is large, the stream hits it directly.',
  },
  cv: {
    sub: 'Cataclysmic variable',
    title: 'A white dwarf feeding on its neighbor',
    text: 'Gas spills from the star, circles the white dwarf in a hot disk and settles on its surface. Hydrogen piles up there until it ignites all at once: a nova, which blows the new layer off and leaves the pair to start again. If the white dwarf keeps more than it loses, it creeps toward the heaviest a white dwarf can be.',
  },
  xray: {
    sub: 'X-ray binary',
    title: 'A dead star feeding on its neighbor',
    text: 'Gas spilling from the star falls into a gravity well so deep that the disk heats to millions of degrees and shines in X-rays. Pairs like this are how most black holes of a few Suns have been found: the hole is dark, but its meal is not.',
  },
  wind: {
    sub: 'X-ray binary, fed by a wind',
    title: 'A dead star catching its neighbor’s wind',
    text: 'The star does not quite fill its Roche lobe, but a star this heavy blows off its own surface in a fast wind. Its companion catches some of the wind as it passes, enough to build a small, very hot disk that shines in X-rays.',
  },
  contact: {
    sub: 'Contact binary',
    title: 'Two stars touching',
    text: 'Both stars fill their Roche lobes and are joined at the neck. They share one outer envelope, so heat flows between them and both show nearly the same surface temperature. Pairs like this orbit in hours, and some will merge into a single star.',
  },
  envelope: {
    sub: 'Common envelope',
    title: 'One star has swallowed the other',
    text: 'The swollen star is now wider than the gap between them, so its companion is orbiting inside it. Drag from the gas shrinks the orbit within years to centuries and throws the envelope off into space. What is left is a very close pair, or one merged star. No one has watched it happen from start to finish.',
  },
  compact: {
    sub: 'Compact binary',
    title: 'Two dead stars circling in',
    text: 'Neither can swell or shed gas, so the only thing that changes this orbit is gravitational waves: ripples in space that carry energy away and draw the two together, slowly at first, then faster and faster. Two neutron stars end in a kilonova, a major source of gold and platinum. Two white dwarfs can end as a Type Ia supernova.',
  },
};
