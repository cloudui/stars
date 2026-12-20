// The remnants page: what white dwarfs, neutron stars and stellar black holes
// are as objects. One slider for the mass, which decides the kind; a second
// for the age (white dwarfs cool and freeze, pulsars slow down, magnetars
// fade) or, for a black hole, its spin.
//
// Sizes and limits come from ../data/remnants.js, shared with the death,
// pairs and clusters pages.
//
// White dwarf cooling: the Montréal cooling sequences (Bédard et al. 2020, ApJ
// 901, 93; thick hydrogen layer, carbon–oxygen core), read at 0.6, 1.0 and 1.2
// Suns from https://www.astro.umontreal.ca/~bergeron/CoolingModels/ on
// 2026-12-03, and interpolated between them in mass and log age. Beyond 4,000
// K the temperatures are extrapolated. The 0.2-Sun sequence there is for a
// carbon–oxygen core; a real helium white dwarf of that mass keeps a thicker
// hydrogen skin that may go on burning, and cools more slowly, so below 0.6
// Suns the page uses the 0.6-Sun track and says so.
// Crystallization: the same sequences give where the center starts to freeze
// and where 80% of the mass is solid: 0.6 Suns at 5,800 K (2.7 billion years)
// and 4,900 K (6.9); 0.8 at 8,600 K (1.5) and 5,700 K (5.7); 1.0 at 12,900 K
// (0.86) and 8,100 K (3.4); 1.2 at 21,900 K (0.40) and 13,300 K (1.7). Sirius
// B's page uses about 14,000 K and 0.9 billion years, which agrees.
//
// Pulsars: spin-down by magnetic dipole braking, P·dP/dt = (B / 3.2e19 G)²
// seconds, with the field B constant for ordinary and recycled pulsars and,
// for a magnetar, falling as 1 / (1 + t / 10,000 years) (fields at birth of
// 3e14 to 1e15 G that decay over several thousand years: Beniamini et al.
// 2019; arXiv 2109.07484; this levels off near a 15-second spin, close to
// the observed cutoff of real magnetars at about 12). The
// beams switch off at the death line, B / P² = 1.7e11 G/s² (Chen & Ruderman
// 1993), which for the Crab's field comes at about 20 million years; radio
// pulsars typically last about 10 million years (Lorimer & Kramer). Surface
// temperatures follow a standard cooling curve, rounded: about 1.6 million K
// at 1,000 years (the Crab's upper limit is 2 to 3 million), 700,000 to
// 900,000 K at 10,000 (Vela: Page et al. 1996; Mori et al.), then a steep fall
// after about 100,000 years once neutrinos stop and the surface does the
// cooling.
//
// Old neutron stars: see nsTeff.
//
// Black holes: Bardeen, Press & Teukolsky (1972) for the innermost stable
// orbit and the photon orbit in the equator of a spinning hole; the horizon
// is GM/c² (1 + √(1 − a²)); the ergosphere reaches 2GM/c² in the equator.
//
// The real ones (see EXAMPLES; the Sirius B, Crab and Cygnus X-1 figures come
// from their own files):
// - 40 Eridani B: Bond et al. (2017, ApJ 848, 16): 0.573 ± 0.018 Suns, radius
//   0.01308 Suns, about 17,200 K, cooling for about 122 million years
//   (another analysis gives 145). 16.3 light-years.
// - Procyon B: Bond et al. (2015): 0.592 ± 0.006 Suns, radius 0.01232;
//   7,740 K (Provençal et al. 2002; another analysis gives 8,690); cooling age
//   about 1.2 to 1.4 billion years. 11.5 light-years.
// - ZTF J1901+1458: Caiazzo et al. (2021, Nature 595, 39): 1.327 to 1.365
//   Suns, spins every 6.94 minutes; a reanalysis with Hubble ultraviolet
//   spectra (arXiv 2509.03216) gives about 28,000 K and a radius of 2,630 km
//   (2021: 46,000 K, 2,140 km). About 130 light-years.
// - Vela Pulsar: period 89 ms; characteristic age 11,000 years (true age
//   perhaps 10,000 to 25,000, Lyne et al. 1996); field 3.4e12 G from its
//   spin-down; distance 287 pc, about 950 light-years (Dodson et al. 2003).
//   Mass not measured.
// - PSR J0740+6620: Fonseca et al. (2021): 2.08 ± 0.07 Suns, period 2.89 ms,
//   orbit 4.77 days around a cool white dwarf of about a quarter of a Sun;
//   radius 12.5 (+1.3, −0.9) km (Salmi et al. 2024, NICER). About 1.1 to 1.4
//   kpc, roughly 4,000 light-years.
// - SGR 1806−20: period about 7.5 s; dipole field 1 to 2e15 G from its
//   spin-down (McGill magnetar catalog: about 2e15; older measurements 8e14);
//   characteristic age about 240 years, true age not known; giant flare on 27 December 2004. Distance uncertain: 8.7 kpc
//   (Bibby et al. 2008), about 28,000 light-years; others give 6 to 15 kpc.
// - Gaia BH1: El-Badry et al. (2023): 9.6 Suns, 480 pc (1,560 light-years),
//   the nearest known black hole until Gaia's fourth data release (ESA,
//   "Gaia DR4: Black holes", 2 December 2026): 23 more dormant ones, the nearest
//   Gaia BH21 at 650 light-years, the heaviest Gaia BH15 at 37.4 Suns. Gaia BH3:
//   Gaia Collaboration (2024): 32.7 ± 0.8 Suns, 590 pc (1,930 light-years), then
//   the heaviest known of stellar origin in the Milky Way; the same release
//   refined it to 31 Suns. Neither spin is measured.
// - Cygnus X-1: spin above 0.9985 (Zhao et al. 2021); mass and distance from
//   the pairs page.
// - GW150914: Abbott et al. (2016): 36 and 29 Suns merging into 62, spin about
//   0.67, about 1.3 billion light-years.
// Other facts are cited where they are used.

import { CHANDRASEKHAR, NS_MIN, NS_MAX, NS_MAX_RANGE, GM_KM, R_SUN_KM, whiteDwarfRadiusKm, neutronStarRadiusKm, horizonKm, holeGeometry } from '../data/remnants.js';
import siriusb, { WD_AGE as SIRIUS_B_WD_AGE, NOW as SIRIUS_NOW } from '../data/siriusb.js';
import crab, { SINCE as CRAB_SINCE } from '../data/crab.js';
import { PAIRS } from '../binary/model.js';
import { innerCore } from '../data/remnantLayers.js';

export { CHANDRASEKHAR, NS_MIN, NS_MAX, NS_MAX_RANGE };

export const M_LO = 0.15, M_HI = 80;
export const UNIVERSE = 1.38e10; // years
const YEAR_S = 3.156e7;
const G = 6.674e-11, C = 2.998e8, M_SUN = 1.989e30;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
/** Interpolate y at x through a table of [x, y] sorted by x, in whatever space the caller passes. */
function interp(table, x) {
  if (x <= table[0][0]) return table[0][1] + (table[1][1] - table[0][1]) * (x - table[0][0]) / (table[1][0] - table[0][0]);
  for (let i = 1; i < table.length; i++) {
    if (x <= table[i][0]) return lerp(table[i - 1][1], table[i][1], (x - table[i - 1][0]) / (table[i][0] - table[i - 1][0]));
  }
  const n = table.length;
  return table[n - 1][1] + (table[n - 1][1] - table[n - 2][1]) * (x - table[n - 1][0]) / (table[n - 1][0] - table[n - 2][0]);
}

// ---------- which kind ----------

export const KINDS = {
  wd: { name: 'White dwarf', short: 'White dwarf', color: '#cfe0ff' },
  ns: { name: 'Neutron star', short: 'Neutron star', color: '#9fd0ff' },
  bh: { name: 'Black hole', short: 'Black hole', color: '#ffab5c' },
};

/** The masses each kind can have. A white dwarf and a neutron star overlap between 1.1 and 1.44 Suns. */
export const RANGE = { wd: [M_LO, CHANDRASEKHAR - 0.005], ns: [NS_MIN, NS_MAX], bh: [NS_MAX, M_HI] };
/** The kind a mass falls in, keeping the current one where they overlap. */
export function kindFor(m, current) {
  const [lo, hi] = RANGE[current] || [0, 0];
  if (m >= lo && m <= hi) return current;
  if (m < CHANDRASEKHAR && (current !== 'ns' || m < NS_MIN)) return 'wd';
  if (m < NS_MAX) return 'ns';
  return 'bh';
}

// ---------- white dwarfs ----------

/** Which kind of white dwarf a mass gives: helium (light), carbon–oxygen, or oxygen–neon (heavy). Rounded boundaries. */
export const wdType = (m) => (m < 0.45 ? 'he' : m < 1.05 ? 'co' : 'one');

// Cooling: [log10 years, Teff] for three masses (Montréal sequences, thick hydrogen).
const COOL = [
  [0.6, [[5, 98000], [6.30, 50000], [6.95, 30000], [7.77, 20000], [8.29, 15000], [8.80, 10000], [9.05, 8000], [9.38, 6000], [9.80, 5000], [10.0, 4000]]],
  [1.0, [[5.16, 100000], [6.25, 50000], [7.79, 30000], [8.40, 20000], [8.76, 15000], [9.31, 10000], [9.54, 8000], [9.78, 6000], [9.98, 5000], [10.03, 4000]]],
  [1.2, [[5.12, 100000], [7.25, 50000], [8.20, 30000], [8.73, 20000], [9.10, 15000], [9.44, 10000], [9.58, 8000], [9.76, 6000], [9.86, 5000], [9.89, 4000]]],
];
// Crystallization: [mass, log10 years at onset, log10 years at 80% solid].
const XTAL = [[0.6, 9.426, 9.839], [0.8, 9.177, 9.757], [1.0, 8.933, 9.531], [1.2, 8.597, 9.220]];

function teffOnTrack(track, la) {
  const lt = interp(track.map(([a, T]) => [a, Math.log10(T)]), la);
  return 10 ** clamp(lt, Math.log10(2000), 5.1);
}
/** Surface temperature (K) of a white dwarf of mass m after cooling for t years. */
export function wdTeff(m, t) {
  const la = Math.log10(Math.max(t, 1e3)), mm = clamp(m, 0.6, 1.2);
  const i = mm <= 1.0 ? 0 : 1, f = (mm - COOL[i][0]) / (COOL[i + 1][0] - COOL[i][0]);
  return 10 ** lerp(Math.log10(teffOnTrack(COOL[i][1], la)), Math.log10(teffOnTrack(COOL[i + 1][1], la)), f);
}
/** The share of a white dwarf's mass that has frozen solid (0 to 1). Helium white dwarfs: none in the age of the universe. */
export function wdCrystal(m, t) {
  if (wdType(m) === 'he') return 0;
  const la = Math.log10(Math.max(t, 1));
  const on = interp(XTAL.map((r) => [r[0], r[1]]), m), eighty = interp(XTAL.map((r) => [r[0], r[2]]), m);
  if (la <= on) return 0;
  if (la <= eighty) return 0.8 * (la - on) / (eighty - on);
  return 1 - 0.2 * Math.exp(-(la - eighty) / 0.15);
}
/** When the center starts to freeze, in years. */
export const wdFreezeAge = (m) => 10 ** interp(XTAL.map((r) => [r[0], r[1]]), m);

// ---------- neutron stars ----------

export const FLAVORS = {
  pulsar: { name: 'Pulsar', B0: 3.8e12, P0: 0.019, lo: 10, hi: UNIVERSE },
  magnetar: { name: 'Magnetar', B0: 1e15, P0: 0.01, lo: 10, hi: UNIVERSE, decay: 4000 },
  recycled: { name: 'Recycled', B0: 2e8, P0: 0.0025, lo: 1e6, hi: UNIVERSE },
};
const DEATH = 1.7e11; // G per s²: below B / P² of this the beams switch off

/** Magnetic field (gauss) of a neutron star of this flavor at age t years. */
export function nsField(flavor, t) {
  const f = FLAVORS[flavor];
  return f.decay ? Math.max(f.B0 / (1 + t / f.decay), 3e12) : f.B0;
}
// Spin period against age, integrated once per flavor: d(P²)/dt = 2 (B / 3.2e19)².
const SPIN = {};
for (const id of Object.keys(FLAVORS)) {
  const f = FLAVORS[id], rows = [];
  let P2 = f.P0 * f.P0, t = 0;
  for (let la = -1; la <= 10.3; la += 0.01) {
    const t1 = 10 ** la, dt = (t1 - t) * YEAR_S, k = (nsField(id, Math.sqrt(t * t1) || t1) / 3.2e19) ** 2;
    P2 += 2 * k * dt; t = t1;
    rows.push([la, Math.sqrt(P2)]);
  }
  SPIN[id] = rows;
}
/** Spin period (s) at age t years. */
export const nsPeriod = (flavor, t) => interp(SPIN[flavor], Math.log10(Math.max(t, 0.1)));
/** Whether the beams are still on. */
export const nsBeams = (flavor, t) => nsField(flavor, t) / nsPeriod(flavor, t) ** 2 > DEATH;
/** The age at which the beams switch off, in years. */
export function nsDeathAge(flavor) {
  const rows = SPIN[flavor];
  for (const [la, P] of rows) if (nsField(flavor, 10 ** la) / (P * P) < DEATH) return 10 ** la;
  return Infinity;
}
// Surface temperature, rounded from standard cooling curves: [log10 years, log10 K].
const NS_COOL = [[0, 6.5], [3, 6.2], [4, 5.92], [5, 5.78], [5.5, 5.6], [6, 5.35], [7, 5.0], [8, 4.4], [9, 3.8], [10.2, 3.3]];
/** Surface temperature (K) of a neutron star at age t years. Magnetars are kept hot by their decaying field. */
export function nsTeff(flavor, t) {
  const base = 10 ** interp(NS_COOL, Math.log10(Math.max(t, 1)));
  if (flavor === 'magnetar') return Math.max(base, 4e6 * Math.min(1, nsField(flavor, t) / 1e15) ** 0.5);
  // Old millisecond pulsars are warmer than cooling alone allows: PSR J0437−4715, billions of years old, is about
  // 100,000 K (Kargaltsev, Pavlov & Romani 2004) or warmer (NICER). What keeps them warm is not settled.
  if (flavor === 'recycled') return 1e5;
  return base;
}
// ---------- black holes ----------

// holeGeometry(a), the radii around a black hole of spin a, is in src/data/remnants.js, shared with the active galaxies page.
export { holeGeometry };

// ---------- everything about one remnant ----------

/** Everything the page shows for a remnant: kind, mass m (Suns), age t (years) or spin a, flavor of neutron star. */
export function remnant({ kind, m, t, a, flavor }) {
  const o = { kind, m };
  const kg = m * M_SUN;
  if (kind === 'wd') {
    o.type = wdType(m);
    o.radiusKm = whiteDwarfRadiusKm(m);
    o.T = o.type === 'he' ? wdTeff(0.6, t) : wdTeff(m, t);
    o.crystal = wdCrystal(m, t);
    o.freezeAge = o.type === 'he' ? Infinity : wdFreezeAge(m);
    o.L = (o.radiusKm / R_SUN_KM) ** 2 * (o.T / 5772) ** 4;
  } else if (kind === 'ns') {
    o.radiusKm = neutronStarRadiusKm(m);
    o.flavor = flavor;
    o.P = nsPeriod(flavor, t);
    o.B = nsField(flavor, t);
    o.beams = nsBeams(flavor, t);
    o.deathAge = nsDeathAge(flavor);
    o.T = nsTeff(flavor, t);
    o.bursting = flavor === 'magnetar' && o.B > 1e14;
    o.inner = innerCore(m);
    // How fast the spin is slowing: dP/dt from the dipole rule, seconds per second.
    o.Pdot = (o.B / 3.2e19) ** 2 / o.P;
    // Spin-down power, I (2π)² Pdot / P³ with I = 1e45 g cm², in watts.
    o.power = 1e38 * 4 * Math.PI ** 2 * o.Pdot / o.P ** 3;
  } else {
    o.a = a;
    o.geo = holeGeometry(a);
    o.radiusKm = horizonKm(m, a);
    o.gmKm = GM_KM * m;
  }
  const R = o.radiusKm * 1000;
  // Mean density, mass over volume (for a black hole, inside the horizon of a hole with no spin).
  const Rv = kind === 'bh' ? horizonKm(m) * 1000 : R;
  o.density = kg / ((4 / 3) * Math.PI * Rv ** 3) / 1000; // grams per cm³
  o.teaspoonTons = o.density * 5 / 1e6; // a teaspoon is 5 cm³
  if (kind !== 'bh') {
    o.gravity = G * kg / (R * R) / 9.81; // times Earth's, ignoring relativity
    o.escape = Math.sqrt(2 * G * kg / R) / C; // share of the speed of light
  } else {
    // How much harder the horizon pulls on your feet than your head, for a 2-meter person, in Earth gravities.
    const r = 2 * G * kg / (C * C);
    o.tidal = 2 * G * kg * 2 / r ** 3 / 9.81;
  }
  return o;
}

// ---------- the real ones ----------

const cygx1 = PAIRS.find((p) => p.id === 'cygx1');
const sb = siriusb.today;

export const EXAMPLES = [
  { id: 'siriusb', kind: 'wd', name: 'Sirius B', sub: 'the nearest white dwarf', m: +sb.M.toFixed(3), t: (SIRIUS_NOW - SIRIUS_B_WD_AGE) * 1e9, photo: 'sirius',
    measured: [['Mass', `${sb.M.toFixed(2)} Suns`], ['Width', `${Math.round(2 * sb.R * R_SUN_KM / 10) * 10} km`], ['Surface', `${Math.round(sb.Teff / 100) * 100} K`], ['Cooling for', 'about 126 million years'], ['Distance', `${sb.distLy || 8.6} light-years`]],
    text: 'The faint companion of Sirius, the brightest star in the night sky. About as heavy as the Sun and a little smaller than Earth, and heavy for a white dwarf: it came from a star of about 5 Suns.',
    links: [['star?star=siriusb', 'Inside Sirius B'], ['binary?pair=sirius', 'Sirius A and B as a pair']] },
  { id: 'eri40b', kind: 'wd', name: '40 Eridani B', sub: 'a typical white dwarf', m: 0.573, t: 1.22e8,
    measured: [['Mass', '0.57 Suns'], ['Width', 'about 18,200 km'], ['Surface', 'about 17,200 K'], ['Cooling for', 'about 120 to 150 million years'], ['Distance', '16.3 light-years']],
    text: 'Part of a triple star, and the easiest white dwarf to see in a small telescope. It weighs what most white dwarfs weigh, so it is wider than Sirius B: about one and a half times Earth.' },
  { id: 'procyonb', kind: 'wd', name: 'Procyon B', sub: 'an older, cooler one', m: 0.592, t: 1.3e9,
    measured: [['Mass', '0.59 Suns'], ['Width', 'about 17,100 km'], ['Surface', 'about 7,700 K'], ['Cooling for', 'about 1.2 to 1.4 billion years'], ['Distance', '11.5 light-years']],
    text: 'The companion of Procyon, the bright star in the Little Dog. It has cooled for over a billion years, to a surface cooler than Sirius A’s, and is still far from beginning to freeze.' },
  { id: 'ztf1901', kind: 'wd', name: 'ZTF J1901+1458', sub: 'nearly at the limit', m: 1.35, t: 1.6e8,
    measured: [['Mass', '1.33 to 1.37 Suns'], ['Width', 'about 4,300 to 5,300 km'], ['Surface', 'about 28,000 K'], ['Spins', 'once every 6.9 minutes'], ['Distance', 'about 130 light-years']],
    text: 'Found in 2021: one of the heaviest white dwarfs known, and so one of the smallest, not much wider than the Moon. It spins every 7 minutes and has a magnetic field about a billion times Earth’s, signs that it was made when two white dwarfs merged.' },
  { id: 'crab', kind: 'ns', flavor: 'pulsar', name: 'The Crab Pulsar', sub: 'young, fast, still in its nebula', m: 1.4, t: CRAB_SINCE, photo: 'crab',
    measured: [['Spins', '30 times a second (33 ms)'], ['Age', `${CRAB_SINCE} years, since the supernova of 1054`], ['Magnetic field', 'about 4 trillion gauss'], ['Mass', 'not measured; 1.4 Suns assumed'], ['Distance', `about ${crab.distLy.toLocaleString('en-US')} light-years`]],
    text: 'Left by the supernova Chinese astronomers recorded in 1054. Its slowing spin powers the whole Crab Nebula.',
    links: [['star?star=crab', 'Inside the Crab Pulsar'], ['nebula?kind=remnant', 'The wreckage: a supernova remnant']] },
  { id: 'vela', kind: 'ns', flavor: 'pulsar', name: 'The Vela Pulsar', sub: 'a middle-aged pulsar', m: 1.4, t: 1.1e4, photo: 'vela',
    measured: [['Spins', '11 times a second (89 ms)'], ['Age', 'roughly 10,000 to 25,000 years'], ['Magnetic field', 'about 3 trillion gauss'], ['Mass', 'not measured; 1.4 Suns assumed'], ['Distance', 'about 950 light-years']],
    text: 'One of the brightest pulsars in the radio sky, inside the much older-looking Vela supernova remnant. It is famous for glitches: every few years its spin suddenly jumps, probably as superfluid neutrons inside the crust unpin and pass their spin to it.' },
  { id: 'j0740', kind: 'ns', flavor: 'recycled', name: 'PSR J0740+6620', sub: 'one of the heaviest known', m: 2.08, t: 9e8,
    measured: [['Mass', '2.08 ± 0.07 Suns'], ['Width', 'about 25 km (radius 12.5, +1.3 or −0.9)'], ['Spins', '346 times a second (2.9 ms)'], ['Partner', 'a cool white dwarf, every 4.8 days'], ['Distance', 'roughly 4,000 light-years']],
    text: 'A millisecond pulsar: a neutron star spun up by gas from its partner, which is now a white dwarf. Its mass was weighed by the delay its partner’s gravity puts on its pulses, and NICER, an X-ray telescope on the Space Station, measured its width. Any theory of neutron-star matter has to hold up at least this much.',
    links: [['binary', 'How a partner spins a pulsar up']] },
  { id: 'sgr1806', kind: 'ns', flavor: 'magnetar', name: 'SGR 1806−20', sub: 'a magnetar', m: 1.4, t: 1000,
    measured: [['Spins', 'once every 7.5 seconds'], ['Magnetic field', 'one to two thousand trillion gauss'], ['Age', 'not known'], ['Mass', 'not measured; 1.4 Suns assumed'], ['Distance', 'about 28,000 light-years (uncertain)']],
    text: 'On 27 December 2004 a starquake on its surface let out, in a fifth of a second, as much energy as the Sun gives off in about 100,000 years. From across the galaxy, the flash briefly disturbed Earth’s upper atmosphere.' },
  { id: 'gaiabh1', kind: 'bh', name: 'Gaia BH1', sub: 'the nearest known until 2026', m: 9.6, a: 0,
    measured: [['Mass', 'about 9.6 Suns'], ['Spin', 'not known; shown as none'], ['Partner', 'a Sun-like star, every 186 days'], ['Distance', '1,560 light-years']],
    text: 'Found in 2022 by the wobble it gives an ordinary star that orbits it, measured by the Gaia spacecraft. It gives off no light at all: nothing is falling into it. Most black holes in the galaxy are probably like this, dark and unseen. In December 2026 Gaia’s next release of data added 23 more; the nearest of them is about 650 light-years away.' },
  { id: 'cygx1', kind: 'bh', name: 'Cygnus X-1', sub: 'the first one identified', m: cygx1.m2, a: 0.998, link: 'binary?pair=cygx1',
    measured: [['Mass', `${cygx1.m2} Suns`], ['Spin', 'above 0.998 of the maximum, by one method'], ['Partner', `a blue supergiant of ${cygx1.m1} Suns`], ['Distance', 'about 7,200 light-years']],
    text: 'Feeds on the wind of a blue supergiant, and the gas glows in X-rays as it spirals in. That is how it was found, in 1964. Its spin, measured by one method from the inner edge of that disk, is close to the most a black hole can have; other methods give lower values.',
    links: [['binary?pair=cygx1', 'Cygnus X-1 and its star']] },
  { id: 'gaiabh3', kind: 'bh', name: 'Gaia BH3', sub: 'one of the heaviest known in our galaxy', m: 31, a: 0,
    measured: [['Mass', 'about 31 Suns (32.7 when first measured)'], ['Spin', 'not known; shown as none'], ['Partner', 'an old, metal-poor giant, every 11.6 years'], ['Distance', '1,930 light-years']],
    text: 'Found in 2024, also by Gaia, and for two years the heaviest black hole known in the galaxy that formed from a star; one of about 37 Suns was announced in December 2026. Its partner star has very few heavy elements, which supports the idea that heavy black holes come from metal-poor stars: they lose less of their mass in winds before they collapse.' },
  { id: 'gw150914', kind: 'bh', name: 'GW150914', sub: 'the first heard in gravitational waves', m: 62, a: 0.67,
    measured: [['Mass', 'about 62 Suns, from 36 and 29'], ['Spin', 'about 0.67 of the maximum'], ['Energy given off', 'about 3 Suns, as gravitational waves'], ['Distance', 'about 1.3 billion light-years']],
    text: 'Two black holes that spiraled together and merged. The ripples in space they gave off reached LIGO on 14 September 2015: the first gravitational waves ever detected. The black hole they made is shown here.' },
];

// ---------- the text ----------

/** The heading line, what the object is in a sentence, what holds it up, and the honesty note, for the current remnant. */
export function describe(o) {
  if (o.kind === 'wd') {
    const typeName = { he: 'Helium white dwarf', co: 'Carbon–oxygen white dwarf', one: 'Oxygen–neon white dwarf' }[o.type];
    const near = o.m > 1.3;
    const why = near
      ? 'Held up by electrons, and only just. The squeeze has pushed the electrons to nearly the speed of light, and they cannot push back much harder. At 1.44 Suns, the Chandrasekhar limit, there is no size at which they win: add a little more and the star collapses.'
      : o.type === 'he'
        ? 'Held up by electrons. Packed this tightly, no two electrons can be in the same state, so most are forced to move fast whatever the temperature, and that motion pushes back: electron degeneracy pressure. Helium white dwarfs this light come only from stars stripped by a partner: no star on its own has lived long enough to leave one.'
        : 'Held up by electrons. Packed this tightly, no two electrons can be in the same state, so most are forced to move fast whatever the temperature, and that motion pushes back: electron degeneracy pressure. More mass squeezes harder, and the electrons push back only by being packed tighter, so a heavier white dwarf is smaller.';
    const what = {
      he: 'The helium core of a star whose outer layers were stripped away by a partner before it could fuse its helium, now cooling in space.',
      co: 'The bare core of a star like the Sun, left behind when its fusion stops and its outer layers drift away: about a Sun’s worth of carbon and oxygen in a ball the size of Earth.',
      one: 'The bare core of one of the heaviest stars that still end this way. It went one step further than the Sun will, fusing its carbon into oxygen and neon, and stopped there.',
    }[o.type];
    let phase = typeName;
    if (o.crystal > 0.8) phase += ', mostly frozen solid';
    else if (o.crystal > 0) phase += ', freezing from the center';
    if (o.T < 4500 && o.crystal > 0.95) phase = `${typeName}, fading toward a black dwarf`;
    return {
      phase, what, why,
      honest: 'The white dwarf and Earth are drawn to one scale. The helium and hydrogen layers are drawn far thicker than they are (about a hundredth and a ten-thousandth of the mass). The colors inside are a temperature scale tinted by layer, not what an eye would see; the glow around it is not to scale. Sizes are for cold white dwarfs; real ones are a few percent wider, and the lightest up to a quarter. Cooling follows published models; below 0.6 Suns it uses the 0.6-Sun track, and real helium white dwarfs probably cool more slowly. Below 4,000 K the temperatures are extrapolated.',
    };
  }
  if (o.kind === 'ns') {
    const near = o.m > 2.1;
    const why = near
      ? 'Close to the limit. No one knows exactly how much neutron-star matter can hold up, because no one knows what it becomes at several times the density of an atomic nucleus. Most estimates put the limit between 2.2 and 2.5 Suns. A few pulsars weigh about 2.1, so it is at least that.'
      : o.m < 1.3
        ? 'Lighter than the heaviest white dwarfs, and still a neutron star: which one is left depends on how it was made, not only on its mass. A collapsing iron core crushes its electrons into the protons, making neutrons, and once that has happened there is no way back.'
        : 'Too heavy for electrons. In the collapse they were crushed into the protons, turning them into neutrons. Neutrons are also degenerate, packed so that they cannot share states, and at these densities the strong nuclear force, which repels at very short range, does most of the work of holding the star up.';
    const flavorPhase = {
      pulsar: o.beams ? 'Pulsar: its beams sweep past us' : 'Quiet neutron star: spun down, its beams off',
      magnetar: o.bursting ? 'Magnetar: its field is tearing at its crust' : 'Former magnetar, its field decayed',
      recycled: 'Millisecond pulsar, spun up by a partner',
    }[o.flavor];
    return {
      phase: flavorPhase, why,
      what: 'The collapsed core of a massive star, left behind by a supernova: more mass than the Sun, crushed into a ball of neutrons about 24 km across.',
      honest: 'The neutron star is drawn to scale with its ruler; the glow, the beams and the field lines are not, and the spin is shown slowed down. The crust is drawn at its real depth, the pasta and the atmosphere thicker than they are, and the size of the unknown inner core is a guess. The colors inside are tints to tell the layers apart. Its width depends on what its matter is, which is not known: the curve is a representative one, within about a kilometer of the measured stars. The layers follow the standard picture. Spin-down uses the simplest rule (a spinning magnet in empty space); real pulsars stray from it by a factor of a few. Old neutron stars are often warmer than cooling alone allows, so temperatures past about a million years are uncertain.',
    };
  }
  const spin = o.a < 0.01 ? 'not spinning' : o.a > 0.99 ? 'spinning almost as fast as a black hole can' : `spinning at ${Math.round(o.a * 100)}% of the most it can`;
  return {
    phase: spin[0].toUpperCase() + spin.slice(1),
    what: 'What is left when the core of a very massive star collapses and nothing stops it: a region of space that nothing, not even light, can leave.',
    why: 'Nothing can hold it up. Any pressure that pushes back is a form of energy, and in Einstein’s gravity energy weighs something: pushing harder only adds to the pull it is fighting. Past the neutron-star limit the collapse cannot stop, and the star falls inside its own event horizon, the surface from which not even light can get back out.',
    honest: 'The horizon, the ergosphere, the photon orbit and the innermost stable orbit are drawn at the radii general relativity gives them for this spin (in the usual coordinates; in curved space, distances measured with a ruler would differ). A black hole’s shape depends only on its spin; mass only sets the scale, so the picture stays the same and the ruler changes. With the light unbent this is a model, not a view; between off and full the slider is a blend of the two, to show one turning into the other, not something a camera could record. The bending, and the dimming of the disk’s inner edge by gravity, are worked out for a hole with no spin and from close by: a spinning hole’s shadow is nearly the same size, a little flattened on one side, and its disk would show closer in. The stars behind are not bent, and the ruler holds only with the light unbent. The disk’s colors and streaks are a drawing, slowed down a great deal, and it is drawn for every black hole, though many have none.',
  };
}

/** Text for each part of the black hole, from the outside in: [name, sub, color in the list, text when picked]. The layers of white dwarfs and neutron stars are in ../data/remnantLayers.js. */
export const LAYERS = {
  bh: {
    disk: ['Accretion disk', 'gas heated to millions of degrees as it spirals in', '#ffa860',
      'Gas spiraling in, heated by friction to millions of degrees and hottest at its inner edge. With the light bent, the far side of the disk shows over the top of the hole and under it: its light is pulled around on the way to you. The side turning toward you looks brighter.'],
    isco: ['Innermost stable orbit', 'the disk’s inner edge: closer in, gas plunges', '#ffc65c',
      'The closest anything can circle without falling in. Inside it no orbit is stable, so gas plunges from here: this is the disk’s inner edge. The faster the hole spins, the closer in it lies.'],
    photon: ['Photon orbit', 'light can circle here, but not stay', '#efe8d8',
      'Here gravity bends light into a circle. The orbit is unstable: the slightest nudge sends the light in or out. Light that skims it on the way to you makes the thin bright ring at the edge of the shadow.'],
    ergo: ['Ergosphere', 'here nothing can stand still: space itself is dragged around', '#be9fff',
      'Space itself is dragged around with the spin, faster than light could move against it, so nothing here can stand still. Unlike the horizon, things can still leave, and can carry off some of the hole’s spin energy. It is widest at the equator and meets the horizon at the poles.'],
    horizon: ['Event horizon', 'nothing inside can get out', '#000',
      'The surface of no return. With the light bent you never see it: light aimed anywhere near it is swallowed, so what shows is a dark shadow about two and a half times wider.'],
  },
};

/** “Worth knowing” for each kind. */
export const FACTS = {
  wd: [
    'About <b>97% of all stars</b>, the Sun included, will end as white dwarfs. Most weigh about <b>0.6 Suns</b>.',
    'Subrahmanyan Chandrasekhar worked out in 1930, aged 19, on the voyage from India to England, that white dwarfs have a <b>greatest possible mass</b>; later refinements put it at 1.44 Suns. Arthur Eddington publicly scorned the idea. Chandrasekhar shared the 1983 Nobel Prize.',
    'A white dwarf shines only by its stored heat. It has no fuel left, so it can only cool: fast at first, then ever more slowly.',
    '<b>Freezing</b>: as it cools, its carbon and oxygen lock into a crystal from the center out. The Gaia spacecraft found the sign in 2019: a pile-up of white dwarfs at the temperatures where freezing gives off heat and slows their cooling.',
    'No white dwarf has cooled to a dark <b>black dwarf</b> yet. The universe is not old enough: the coolest known are still a few thousand degrees.',
    'One fed past its limit by a partner does not collapse: it explodes as a <a href="typeia">Type Ia supernova</a>.',
  ],
  ns: [
    'Jocelyn Bell Burnell found the first pulsar in <b>1967</b> as a regular “bit of scruff” on a chart recorder: a pulse every 1.34 seconds. The team half-jokingly labeled it LGM-1, for little green men.',
    'The fastest known spins <b>716 times a second</b>: PSR J1748−2446ad, in the globular cluster Terzan 5. Its equator moves at about a fifth of the speed of light.',
    'A neutron star’s gravity bends light so much that you could see more than half of its surface at once.',
    '<b>Magnetars</b> have fields a hundred to a thousand times stronger than ordinary pulsars. About 30 are known. Their fields fade within tens of thousands of years.',
    'Over <b>3,000 pulsars</b> are known in the Milky Way; most of the galaxy’s hundreds of millions of neutron stars no longer pulse, or never pointed their beams at us.',
    'In 2017 two neutron stars were seen merging, in gravitational waves and in light: a <b>kilonova</b> that made gold, platinum and other heavy elements.',
  ],
  bh: [
    'In 2019, <b>GW190814</b> included an object of 2.6 Suns: either the heaviest neutron star or the lightest black hole known. Few remnants have been found between 2.5 and 5 Suns, the so-called <b>mass gap</b>; whether it is real is argued over.',
    'A black hole is described by only its <b>mass, spin and electric charge</b>, and the charge is always close to zero. Everything else about the star that made it is gone.',
    'The Milky Way probably holds about <b>100 million</b> stellar black holes. A few dozen have been found, nearly all because they pull gas from a partner star.',
    'Gravitational-wave detectors have heard about <b>300</b> mergers of black holes and neutron stars since 2015.',
    'Hawking radiation should slowly evaporate a black hole, but for one of a few Suns it would take more than <b>10<sup>67</sup> years</b>, and it would be colder than the sky around it.',
    'The black hole at the center of the galaxy, <a href="galaxy?part=center">Sagittarius A*</a>, is 4 million Suns: not a stellar remnant, though it is the same kind of object.',
  ],
};

export const LINKS = {
  wd: [['death?m=1', 'How a white dwarf is made'], ['star?star=siriusb', 'Inside Sirius B'], ['typeia', 'Pushed past the limit: Type Ia supernovae'], ['nebula?kind=planetary', 'The gas it throws off: planetary nebulae']],
  ns: [['death?m=18', 'How a neutron star is made'], ['star?star=crab', 'Inside the Crab Pulsar'], ['binary?pair=psr', 'Two neutron stars in orbit']],
  bh: [['death?m=60', 'How a black hole is made'], ['binary?pair=cygx1', 'A black hole feeding on a partner'], ['life?m=60', 'The lives that end this way'], ['active', 'Giant ones being fed: active galaxies']],
};
