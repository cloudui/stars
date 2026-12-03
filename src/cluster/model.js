// A star cluster: many stars born together, the same age and composition,
// differing only in mass. This file makes the stars, moves each one along an
// approximate life, and holds the two kinds of cluster, the real examples and
// the text.
//
// WHAT WAS CHECKED AGAINST SOURCES (web search, December 2026)
//
// Lifetimes
// - Hydrogen- and helium-burning lifetimes by mass are read from Ekström et al.
//   (2012), "Grids of stellar models with rotation I", Table 2, non-rotating
//   models at the Sun's composition (Z = 0.014), exactly as printed. They are
//   used here instead of the M^-2.5 rule in ../death/fates.js, because that rule
//   runs up to 1.8 times long between 1.5 and 5 Suns and would put the Hyades
//   turnoff among B stars. Ekström's Sun exhausts its core hydrogen at 8.5
//   billion years; it goes on looking like a main-sequence star until about 10
//   (Schröder & Smith 2008), which the subgiant stage here covers.
// - Turnoff masses the table gives, against published ones: Hyades at 625
//   million years 2.4 Suns (2.3: Perryman et al. 1998 and later work); M67 at
//   3.7 billion years 1.3 Suns (1.25 to 1.3); the Pleiades at 120 million years
//   4.4 Suns (older work quotes 5.3 for an assumed age of 70 million years).
// - Metal-poor stars: a turnoff near 0.8 Suns at 10 to 12 billion years for
//   [Fe/H] = -1.5 to -2 (Baraffe et al. 1997; BaSTI isochrones as used for NGC
//   2808). That is 0.56 of Ekström's solar lifetime at 0.8 Suns, so low-mass
//   lifetimes are multiplied by 1 - 0.44 z, where z runs from 0 (the Sun's
//   metals) to 1 ([Fe/H] = -1.5). A fit to one number, not a model. The factor
//   fades to 1 by 3 Suns, because heavy stars live about as long whatever
//   their metals.
//
// Real clusters
// - Pleiades: 135 to 136 pc (Gaia; 444 light-years as on the nebulae page);
//   about 1,300 members within its tidal radius of 11.3 to 11.6 pc (Gaia EDR3
//   and DR3 studies); age 100 to 130 million years depending on method.
// - Hyades: 47.0 to 47.5 pc; 625 ± 50 million years; tidal radius about 10 pc,
//   core radius 2.7 pc (Perryman et al. 1998); 385 members inside the tidal
//   radius and 710 within 30 pc (Lodieu et al. 2019); two tidal tails (Meingast
//   & Alves 2019; Röser et al. 2019).
// - M67: about 860 pc; 3.5 to 4 billion years; about 1,500 members in Gaia
//   (1,520 in a 1-degree field); members traced to 50 pc (Carrera et al. 2019);
//   metals within a few percent of the Sun's.
// - M13 and 47 Tucanae: distance, mass, core and half-light radius from
//   Baumgardt's catalog of globular cluster parameters (M13: 7.42 kpc, 4.84e5
//   Suns, half-light radius 3.47 pc; 47 Tuc: 4.52 kpc, 8.53e5 Suns, 4.03 pc;
//   Omega Centauri: 5.43 kpc, 3.94e6 Suns). Ages: M13 11.65 to 12.6 billion
//   years, 47 Tuc 11 to 13. [Fe/H]: M13 -1.53 to -1.58, 47 Tuc -0.72 to -0.78.
// - Orion Nebula Cluster: about 3,500 stars within 2.5 pc of the middle
//   (Hillenbrand & Hartmann 1998); most stars under 2 million years old.
// - 157 globular clusters in Harris's catalog (2010 edition); 7,167 clusters in
//   Hunt & Reffert (2023, Gaia DR3), of which about 5,600 look bound, and their
//   estimate that this is a few percent of the galaxy's total.
// - Open clusters typically survive a few hundred million years; the oldest
//   known, NGC 6791 and Berkeley 17, are 8 to 10 billion years old.
// - Text: Sandage found the first blue stragglers in Messier 3 in 1953 (AJ 58,
//   61); Shapley's 1918 map of the globulars put the galaxy's center far off in
//   Sagittarius; the Sun probably formed in a cluster of about a thousand stars
//   (Portegies Zwart 2009 and later work: model-based, hence "probably").
// - Globular clusters' metals run from [Fe/H] about -0.4 (NGC 6304, NGC 6441)
//   to about -2.3 or -2.5: "a third to less than a hundredth" of the Sun's.
//   Ages: 11 to 13.5 billion years in recent absolute-age work (Ying et al.
//   2025); the page says nearly all are 10 to 13. A few are younger: Whiting 1
//   is about 6 billion years old (Carraro et al. 2007), and Palomar 1, Palomar
//   12 and Terzan 7 are under 10; they came in with dwarf galaxies.
// - Red giant tip: models give 2,000 to 2,500 Suns (the page uses 2,200).
//   Horizontal branch: RR Lyrae stars have absolute visual magnitude about
//   +0.6, which is about 50 Suns in visible light.
//
// REPRESENTATIVE, NOT VERIFIED LINE BY LINE
// - Zero-age brightness by mass (ZAMS_L) is a table of rounded textbook values,
//   anchored on the Sun at 0.70 (Schröder & Smith 2008). Temperatures reuse the
//   table in ../birth/model.js.
// - How a star brightens on the main sequence is fitted to the Sun's path in
//   Schröder & Smith (0.70 at birth, 1.00 today, 1.26 at 7.1 billion years) and
//   applied to every mass.
// - How long a low-mass star spends as a subgiant and red giant (F_SUB, F_RGB)
//   is set so that the Sun reaches the tip of the giant branch at 12.0 billion
//   years (12.17 in Schröder & Smith) and so that a globular has about 1.3
//   horizontal-branch stars for each red giant brighter than them, as counted
//   in real ones (the R parameter: Salaris et al. 2004). The climb follows
//   fuel use: time left before the tip goes as brightness^-0.86.
// - Everything after the main sequence is a drawn path with rounded landmarks:
//   red giant tip near 2,200 Suns, helium burning near 50 Suns for low-mass
//   stars (the red clump and horizontal branch), giant temperatures, blue
//   loops. The shapes are right; the numbers are not a stellar model.
// - Metal-poor stars are drawn 20% hotter and 1.8 times brighter at the same
//   mass when z = 1, which puts their main sequence about one magnitude under
//   the Sun-like one at the same temperature, as measured for subdwarfs.
// - White dwarfs cool by Mestel's law, L = (t / 8.8 million years × M^5/7)^-7/5.
//   It reproduces Sirius B (1.02 Suns, 126 million years: 0.025 Suns). Real
//   white dwarfs cool faster once they have crystallized through, and heavy
//   ones do that early, so the law is divided by 1 + (t / t_D)^2 with t_D =
//   12 billion years × (0.6 / M)^3. That is a stand-in, not a cooling model:
//   it keeps the faint end of an old cluster's sequence near 3e-5 Suns (as in
//   M4 and NGC 6397) and sends the heavy white dwarfs below it.
// - Neutron stars and black holes are all kept. Real clusters lose most
//   neutron stars to the kick of the supernova, and the page says so.
// - Stars are drawn from Kroupa's (2001) mass function. Between 0.08 and 120
//   Suns it gives 76% red dwarfs and 20% from 0.5 to 2 Suns, the same shares as
//   the birth page, and more heavy stars than that page's count of stars alive
//   today (3% from 2 to 8 Suns, 0.65% above 8), because in a newborn cluster
//   none of them has died yet.
// - Where the stars sit is a smooth profile with a core radius, not a
//   simulation: nothing moves, and no star escapes.

import { fateOf, outcome } from '../death/fates.js';
import { zamsT, spectralClass, outcome as birthOutcome } from '../birth/model.js';

export const AGE_LO = 1e6, AGE_HI = 13.5e9;
export const M_MAX = 120;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const llerp = (a, b, t) => a * Math.pow(b / a, t);

/** Interpolate a table of [x, y] pairs in log-log space, extending the end slopes. */
function table(tab, x) {
  let i = 0;
  while (i < tab.length - 2 && x > tab[i + 1][0]) i++;
  const [x0, y0] = tab[i], [x1, y1] = tab[i + 1];
  return y0 * Math.pow(y1 / y0, Math.log(x / x0) / Math.log(x1 / x0));
}

// Ekström et al. (2012), Table 2, non-rotating: [mass in Suns, core hydrogen burning in million years].
const T_H = [[0.8, 21552.7], [0.9, 13461.1], [1, 8540.3], [1.1, 5464.7], [1.25, 4352.9], [1.35, 3221.6], [1.5, 2241.8], [1.7, 1633.8], [2, 1008.8], [2.5, 537.9], [3, 320.6], [4, 152.1], [5, 88.19], [7, 41.72], [9, 26.26], [12, 15.33], [15, 11.02], [20, 7.74], [25, 6.31], [32, 5.207], [40, 4.439], [60, 3.53], [85, 3.024], [120, 2.672]];
// The same table's core helium burning, in million years. Below 2 Suns helium ignites in a flash and then
// burns for about 100 million years whatever the mass (the horizontal branch and red clump).
const T_HE = [[0.5, 110], [2, 110], [2.5, 236.8], [3, 117.1], [4, 37.75], [5, 19.38], [7, 6.919], [9, 3.492], [12, 2.124], [15, 1.315], [20, 0.874], [25, 0.692], [32, 0.543], [40, 0.478], [60, 0.397], [85, 0.348], [120, 0.308]];
// Share of the main-sequence lifetime spent crossing to the giant branch, and climbing it.
const F_SUB = [[0.8, 0.3], [1, 0.3], [1.25, 0.15], [1.5, 0.1], [2, 0.04], [2.5, 0.02], [8, 0.015], [120, 0.01]];
const F_RGB = [[0.8, 0.09], [1, 0.1], [1.5, 0.1], [2, 0.06], [2.5, 0.02], [5, 0.01], [8, 0.004], [120, 0.001]];
// Brightness on arriving at the main sequence, Sun today = 1. Rounded textbook values.
const ZAMS_L = [[0.08, 0.0003], [0.1, 0.0009], [0.2, 0.0055], [0.3, 0.011], [0.4, 0.02], [0.5, 0.038], [0.6, 0.072], [0.7, 0.14], [0.8, 0.25], [0.9, 0.42], [1, 0.7], [1.1, 1.1], [1.25, 2.1], [1.5, 4.8], [1.7, 8.3], [2, 16], [2.5, 39], [3, 79], [4, 235], [5, 540], [7, 1800], [9, 4000], [12, 9800], [15, 19000], [20, 43000], [25, 76000], [32, 130000], [40, 210000], [60, 500000], [85, 890000], [120, 1700000]];

/** How far a cluster's metal content is from the Sun's: 0 for the Sun's, 1 for [Fe/H] = -1.5. */
export const metalZ = (feh) => clamp(-feh / 1.5, 0, 1.1);
// Fitted at 0.8 Suns only. Heavy stars live about as long whatever their metals (the Geneva grids at a seventh of
// the Sun's metals are within about 10% from 9 to 60 Suns), so the factor fades to 1 by 3 Suns.
const lifeFactor = (z, m) => 1 - 0.44 * z * (1 - smooth(Math.log(m), Math.log(1.2), Math.log(3)));

/** Years of hydrogen burning in the core: the main-sequence lifetime. */
export const msLife = (m, z = 0) => table(T_H, m) * 1e6 * lifeFactor(z, m);

/** The mass that is just leaving the main sequence at this age, or null if none has yet. */
export function turnoffMass(age, z = 0) {
  if (age < msLife(M_MAX, z)) return null;
  let lo = 0.05, hi = M_MAX;
  for (let i = 0; i < 40; i++) { const mid = Math.sqrt(lo * hi); if (msLife(mid, z) > age) lo = mid; else hi = mid; }
  return Math.sqrt(lo * hi);
}

// How a star changes while on the main sequence, by the fraction f of that life used up.
// Brightness is fitted to the Sun's path in Schröder & Smith (2008).
// Metal-poor stars brighten more: a globular's turnoff is about twice the Sun's brightness at 0.8 Suns.
const msGain = (f, z = 0) => 1 + (0.65 * f + 0.5 * f * f * f) * (1 + 0.9 * z);
// Light stars warm a little as they age. Heavier ones swell and cool: by about a tenth at 1.5 Suns and a fifth
// from 2.4 Suns up (`drop`), so that the turnoff always gets cooler as a cluster ages.
const msWarm = (f, heavy, drop) => lerp(1 + 0.084 * f - 0.049 * f * f, 1 - drop * Math.pow(f, 1.5), heavy);

/** Where a star of mass m joins the main sequence: [temperature, brightness]. */
export const zams = (m, z = 0) => [zamsT(m) * (1 + 0.2 * z), table(ZAMS_L, m) * (1 + 0.8 * z)];

/** The star at the turnoff: mass, temperature, brightness and spectral class. */
export function turnoff(age, z = 0) {
  const m = turnoffMass(age, z);
  if (!m) return null;
  const s = makeStar(m, z, 0.5, 0.5, 0.5);
  return { m, T: s.Tt, L: s.Lt, cls: spectralClass(s.Tt) };
}

function whiteDwarfRadius(m) {
  return 0.0126 * Math.pow(m, -1 / 3) * Math.sqrt(Math.max(0.02, 1 - Math.pow(m / 1.44, 4 / 3)));
}

/**
 * Everything about one star that does not change with age: when each stage starts and ends (years), and the
 * landmarks of its path. z is the cluster's metal content (0 or more), u a random number that spreads
 * otherwise identical stars along the horizontal branch, j1 and j2 a little scatter.
 */
export function makeStar(m, z, u, j1, j2) {
  const lm = Math.log(m);
  // 1 where the helium core is degenerate (a long giant branch and a helium flash), 0 above about 2.3 Suns.
  const low = 1 - smooth(lm, Math.log(1.8), Math.log(2.3));
  // 1 for stars heavy enough to become supergiants, and for those too heavy ever to turn red.
  const big = smooth(m, 7.5, 10), huge = smooth(m, 32, 45);
  const heavy = smooth(lm, Math.log(1.1), Math.log(1.6)), drop = lerp(0.07, 0.2, smooth(lm, Math.log(1.45), Math.log(2.4)));
  const hot = 1 + 0.2 * z, cool = 1 + 0.07 * z, coolTip = 1 + 0.21 * z;

  const tMs = msLife(m, z);
  const tArr = Math.min(birthOutcome(m).time, tMs * 0.5);
  // Metal-poor low-mass stars cross to the giant branch in about half the share of their lives.
  const t1 = tMs * (1 + table(F_SUB, m) * (1 - 0.5 * Math.min(z, 1) * low));
  const t2 = t1 + tMs * table(F_RGB, m) * (1 - big);
  const dHe = table(T_HE, m) * 1e6;
  const t3 = t2 + dHe;
  const t4 = t3 + dHe * 0.12 * (1 - big);

  const Lz = table(ZAMS_L, m) * (1 + 0.8 * z), Tz = zamsT(m) * hot;
  const Lt = Lz * msGain(1, z), Tt = Tz * msWarm(1, heavy, drop);
  // The foot of the giant branch, or for a heavy star the supergiant it becomes.
  const Tb = llerp(llerp(4950 * cool, 3700 * cool * lerp(0.95, 1.05, u), big), Tt * 0.75, huge);
  const Lb = Lt * lerp(lerp(0.8, 1.75, low), 1.35, big);
  const Ltip = Math.exp(lerp(Math.log(Lb * 1.8), Math.log(2200), low));
  const Ttip = Math.min(Tb * 0.97, lerp(4300 * cool, 3300 * coolTip, low));
  // Core helium burning. Low-mass stars: about 50 Suns, red if rich in metals (the red clump), spread toward
  // the blue if poor (the horizontal branch). Middle masses: a loop out to the blue and back.
  const poor = clamp((z - 0.3) / 0.7) ** 2;
  const TheLow = 4800 * (1 + poor * (0.55 + 2 * Math.pow(u, 1.5))), LheLow = 50 * (1 - 0.35 * poor * u);
  const Tred = 4900 * cool, Tblue = Tred * (1 + smooth(m, 3, 9));
  const LheMid = Lt * lerp(1, 1.9, smooth(m, 2.3, 5));
  const Lsg = Math.min(Lt * 1.4, 6e5 * lerp(1, 2.5, huge));
  const Lagb = Math.max(3500 * Math.pow(m, 0.9), LheLow * 4);
  const Tagb = 3100 * coolTip;

  const fate = fateOf(m), end = outcome(m);
  const rem = fate.zone; // wd, ns or bh
  const remR = rem === 'wd' ? whiteDwarfRadius(end.remMass) : 0;
  return {
    m, z, u, low, big, huge, heavy, drop, tArr, tMs, t1, t2, t3, t4,
    Lz, Tz, Lt, Tt, Lb, Tb, Ltip, Ttip, TheLow, LheLow, Tred, Tblue, LheMid, Lsg, Lagb, Tagb,
    hayashi: clamp(4100 * Math.pow(m, 0.12), 2900, 4700) * cool,
    fate: fate.id, rem, remMass: end.remMass, remR, cool0: 8.8e6 * Math.pow(end.remMass, 5 / 7), debye: 1.2e10 * Math.pow(0.6 / end.remMass, 3),
    jT: Math.pow(10, (j1 - 0.5) * 0.014), jL: Math.pow(10, (j2 - 0.5) * 0.09),
  };
}

// Stages, in order. The first six are plotted; neutron stars and black holes give off too little light.
export const PHASES = {
  pre: 'still settling on to the main sequence',
  ms: 'main-sequence star',
  sub: 'subgiant (out of core hydrogen, starting to swell)',
  rgb: 'red giant',
  he: 'helium-burning giant',
  agb: 'red giant for the second time',
  wd: 'white dwarf',
  ns: 'neutron star',
  bh: 'black hole',
};

/** What a star is called at a stage, which depends on its mass and the cluster's metals. */
export function phaseName(s, phase, T) {
  if (phase === 'sub' && s.big > 0.5) return s.huge > 0.5 ? 'blue supergiant' : 'supergiant, swelling';
  if (phase === 'sub' && s.low < 0.5) return 'star out of core hydrogen, swelling fast into a giant';
  if (phase === 'he') {
    if (s.huge > 0.5) return T > 30000 ? 'Wolf–Rayet star' : 'luminous blue variable';
    if (s.big > 0.5) return 'red supergiant';
    if (s.low > 0.5) return T > 5600 ? 'horizontal-branch star' : s.z > 0.3 ? 'red horizontal-branch star' : 'red clump giant';
    return T > 5400 ? 'yellow giant, fusing helium' : 'helium-burning giant';
  }
  if (phase === 'rgb' && s.big > 0.5) return 'red supergiant';
  if (phase === 'agb') return s.m >= 8 ? 'red giant for the second time, the heaviest kind that still ends as a white dwarf' : 'red giant for the second time (on the asymptotic giant branch)';
  if (phase === 'wd') return s.fate === 'edge' ? 'oxygen–neon white dwarf' : 'white dwarf';
  return PHASES[phase];
}

/**
 * Where a star is at an age in years. Fills and returns `out`: phase, L (Suns), T (kelvin).
 * Neutron stars and black holes get L = 0.
 */
export function evolve(s, age, out) {
  let L, T, phase;
  if (age < s.tArr) {
    // Before the main sequence: shrinking and fading down the Hayashi track, then heating up along the Henyey
    // track if it is heavy enough to have one. See the birth page.
    const x = age / s.tArr;
    phase = 'pre';
    L = s.Lz * Math.min(300, Math.pow(x, -0.67));
    const turn = smooth(x, 0.25, 1);
    // The smallest stars never leave the Hayashi track, and start a little warmer than they end (about 2,900 K).
    T = s.Tz <= s.hayashi * 1.06 ? llerp(Math.max(s.Tz, Math.min(s.hayashi, 2950)), s.Tz, x) : llerp(s.hayashi, s.Tz, turn);
  } else if (age < s.tMs) {
    const f = age / s.tMs;
    phase = 'ms'; L = s.Lz * msGain(f, s.z); T = s.Tz * msWarm(f, s.heavy, s.drop);
  } else if (age < s.t1) {
    const x = (age - s.tMs) / (s.t1 - s.tMs);
    phase = 'sub';
    L = llerp(s.Lt, s.Lb, x);
    // A light star keeps its temperature for most of this stage; a heavier one crosses quickly.
    T = llerp(s.Tt, s.Tb, Math.pow(x, lerp(1, 3, s.low)));
  } else if (age < s.t2) {
    // A low-mass star climbs the giant branch faster the brighter it gets, because a brighter star burns through
    // the same fuel sooner: the time left before the tip goes as brightness^-0.86. So few stars are caught near
    // the top.
    const x = (age - s.t1) / (s.t2 - s.t1), a = Math.pow(s.Lb, -0.86), b = Math.pow(s.Ltip, -0.86);
    const fuel = Math.log(Math.pow(a - x * (a - b), -1 / 0.86) / s.Lb) / Math.log(s.Ltip / s.Lb);
    const k = lerp(Math.pow(x, 1.5), fuel, s.low);
    phase = 'rgb';
    L = llerp(s.Lb, s.Ltip, k); T = llerp(s.Tb, s.Ttip, k);
  } else if (age < s.t3) {
    const x = (age - s.t2) / (s.t3 - s.t2), loop = Math.sin(Math.PI * x) ** 2;
    phase = 'he';
    const Tmid = llerp(s.Tred, s.Tblue, loop), Lmid = s.LheMid * (1 + 0.3 * x);
    // A supergiant stays red; the very heaviest never turn red, and end stripped and very hot.
    const Tsg = llerp(s.Tb, llerp(s.Tb, s.Tb * 0.6, smooth(x, 0, 0.5)) * llerp(1, 5, smooth(x, 0.55, 1)), s.huge);
    T = llerp(llerp(Tmid, s.TheLow, s.low), Tsg, s.big);
    L = llerp(llerp(Lmid, s.LheLow, s.low), s.Lsg, s.big);
  } else if (age < s.t4) {
    const x = (age - s.t3) / (s.t4 - s.t3), k = Math.pow(x, 1.5);
    phase = 'agb';
    const L0 = lerp(s.LheMid * 1.3, s.LheLow, s.low), T0 = llerp(s.Tred, Math.min(s.TheLow, 5200), s.low);
    L = llerp(L0, s.Lagb, k); T = llerp(T0, s.Tagb, Math.pow(x, 0.6));
  } else if (s.rem === 'wd') {
    // A white dwarf has no fuel: it only cools. Mestel's law, and then faster once it has crystallized through,
    // which a heavy one does early: after 12 billion years the heavy ones are the faintest and coolest of all.
    phase = 'wd';
    const dt = age - s.t4 + 1e4;
    L = Math.min(100, Math.pow(dt / s.cool0, -1.4)) / (1 + (dt / s.debye) ** 2);
    T = 5772 * Math.pow(L / (s.remR * s.remR), 0.25);
    out.phase = phase; out.L = L; out.T = T;
    return out;
  } else {
    out.phase = s.rem; out.L = 0; out.T = 0;
    return out;
  }
  out.phase = phase; out.L = L * s.jL; out.T = T * s.jT;
  return out;
}

// ---------- the stars of a cluster ----------

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Kroupa's (2001) mass function between lo and M_MAX: returns the mass at a given fraction of the stars. */
function kroupa(lo) {
  // dN/dm goes as m^-1.3 below half a Sun and m^-2.3 above, joined at 0.5.
  const below = (a, b) => (Math.pow(a, -0.3) - Math.pow(b, -0.3)) / 0.3;
  const above = (a, b) => 0.5 * (Math.pow(a, -1.3) - Math.pow(b, -1.3)) / 1.3;
  const n1 = lo < 0.5 ? below(lo, 0.5) : 0, n2 = above(Math.max(lo, 0.5), M_MAX), total = n1 + n2;
  return {
    total, n1, n2,
    at(q) {
      const n = q * total;
      if (n < n1) return Math.pow(Math.pow(lo, -0.3) - 0.3 * n, -1 / 0.3);
      return Math.pow(Math.pow(Math.max(lo, 0.5), -1.3) - (1.3 * (n - n1)) / 0.5, -1 / 1.3);
    },
  };
}
/** The share of all stars from 0.08 Suns up that are born heavier than m. */
export function shareAbove(m) {
  const all = kroupa(0.08), part = kroupa(Math.max(m, 0.08));
  return part.total / all.total;
}

export const KINDS = {
  open: {
    name: 'Open cluster', short: 'Open cluster',
    feh: 0, n: 1500, lo: 0.08,
    // The picture: a loose clump. Core radius and the edge of the drawing, in light-years.
    core: 10, edge: 38, slope: 2, frame: 27, dot: 1.2, glow: 1,
    text: 'Tens to a few thousand stars born together from one cloud, loosely held by their own gravity. Open clusters live in the disk of the galaxy, most are young, and their stars have about the Sun’s mix of elements. Because every star in one is the same age, the only thing that differs is mass, and mass sets how fast a star burns out.',
    drawn: 'Drawn: 1,500 stars, every one down to the smallest red dwarf. That is about the size of the Pleiades.',
    links: [['birth', 'How a cloud breaks into a cluster of stars'], ['binary', 'Stars in pairs']],
  },
  globular: {
    name: 'Globular cluster', short: 'Globular cluster',
    feh: -1.5, n: 6000, lo: 0.5,
    core: 6, edge: 130, slope: 1.5, frame: 48, dot: 0.68, glow: 0.8,
    text: 'Hundreds of thousands of stars packed into a ball, tightly bound and far more crowded at the middle than anywhere near the Sun. Most globular clusters orbit in the halo around the galaxy, and they are among the oldest things in it: nearly all are 10 to 13 billion years old. Their stars formed when there was much less besides hydrogen and helium, so they hold from about a third to under a hundredth of the Sun’s share of heavier elements.',
    drawn: 'Drawn: 6,000 stars, the ones born heavier than half a Sun out of about 25,000. The red dwarfs are left out, as they are too faint to pick out in a real globular. Real ones hold ten to a hundred times more.',
    links: [['death?m=0.9', 'How these stars end'], ['star?star=siriusb', 'A white dwarf up close']],
  },
};

const made = {};
/** The stars of a cluster of one kind and metal content. Made once and kept. */
export function cluster(kind, feh, core = KINDS[kind].core) {
  const key = `${kind}|${feh}|${core}`;
  if (made[key]) return made[key];
  const k = KINDS[kind], z = metalZ(feh), imf = kroupa(k.lo), r = rng(kind === 'open' ? 11 : 29);
  const stars = [];
  for (let i = 0; i < k.n; i++) {
    // One star from each equal slice of the mass function, so the draw is even and the same every time.
    const m = Math.min(M_MAX * 0.999, imf.at((i + r()) / k.n));
    const s = makeStar(m, z, r(), r(), r());
    // Where it sits: a core with a thinning halo, heavier stars a little closer in.
    const q = r(), th = r() * Math.PI * 2, lim = Math.pow(1 + (k.edge / core) ** 2, 1 - k.slope);
    const rad = core * Math.sqrt(Math.pow(1 - q * (1 - lim), 1 / (1 - k.slope)) - 1) * clamp(Math.pow(m / 0.6, -0.14), 0.62, 1.25);
    s.x = Math.cos(th) * rad; s.y = Math.sin(th) * rad;
    s.seed = r();
    stars.push(s);
  }
  if (kind === 'open') {
    // An open cluster is not round: stretch it a little and pull it out of shape.
    for (const s of stars) {
      const bend = 0.16 * Math.sin(s.y / 9 + 1.3) * k.core, x = s.x * 1.14 + bend, y = s.y * 0.86 + 0.1 * Math.sin(s.x / 7) * k.core;
      s.x = x * 0.94 - y * 0.34; s.y = x * 0.34 + y * 0.94;
    }
  }
  made[key] = { kind, feh, z, stars, k, whole: Math.round(k.n * kroupa(0.08).total / imf.total) };
  return made[key];
}

/** The path a star takes over its whole life, as [T, L, age] points, for drawing on the diagram. */
export function path(s) {
  const pts = [], out = {}, end = Math.min(s.rem === 'wd' ? AGE_HI * 2 : s.t4, AGE_HI * 2);
  const stops = [1e5, s.tArr, s.tMs, s.t1, s.t2, s.t3, s.t4, end].filter((t, i, a) => t <= end && (i === 0 || t > a[i - 1]));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1], n = 26;
    for (let k = 0; k < n; k++) {
      // Ages bunched toward the end of each stage, where the changes are fastest.
      const f = k / n, age = b > s.t4 ? a * Math.pow(b / a, f) : a + (b - a) * (1 - (1 - f) ** 1.6);
      evolve(s, Math.min(age, b * (1 - 1e-9)), out);
      if (out.L > 0) pts.push([out.T / s.jT, out.L / s.jL, age]);
    }
    // Between giant and white dwarf the bare core crosses to the hot side at the same brightness, in a few
    // thousand years: the planetary nebula stage. Too brief to catch a star in, but it belongs on the path.
    if (b === s.t4 && s.rem === 'wd') pts.push([2e5, s.Lagb, s.t4], [2e5, 100, s.t4]);
  }
  return pts;
}

// ---------- real clusters ----------

export const REAL = [
  { id: 'orion', short: 'Orion', name: 'The Orion Nebula Cluster', kind: 'open', feh: 0, age: 2e6,
    sub: '1,300 light-years · about 3,500 stars within 8 light-years of the middle · still inside the nebula it was born from',
    when: '2 million years' },
  { id: 'pleiades', short: 'Pleiades', name: 'The Pleiades', kind: 'open', feh: 0, age: 1.2e8,
    sub: 'Taurus, 444 light-years · about 1,300 stars across 75 light-years · its brightest are blue B-type stars',
    when: '120 million years' },
  { id: 'hyades', short: 'Hyades', name: 'The Hyades', kind: 'open', feh: 0, age: 6.25e8,
    sub: 'Taurus, 153 light-years: the nearest · about 400 stars across 65 light-years, and more drifting away in two tails',
    when: '625 million years' },
  { id: 'm67', short: 'M67', name: 'Messier 67', kind: 'open', feh: 0, age: 3.7e9,
    sub: 'Cancer, 2,800 light-years · about 1,500 stars, traced out to 160 light-years · nearly the Sun’s age and makeup',
    when: '3.7 billion years' },
  { id: '47tuc', short: '47 Tuc', name: '47 Tucanae', kind: 'globular', feh: -0.72, age: 1.2e10, core: 3,
    sub: 'Southern sky, 14,700 light-years · 850,000 Suns of stars, half its light from the inner 13 light-years · a fifth of the Sun’s metals',
    when: '12 billion years' },
  { id: 'm13', short: 'M13', name: 'Messier 13', kind: 'globular', feh: -1.53, age: 1.25e10,
    sub: 'Hercules, 24,000 light-years · 480,000 Suns of stars, half its light from the inner 11 light-years · a thirtieth of the Sun’s metals',
    when: '12.5 billion years' },
];

export const FACTS = [
  '<b>Same age, same distance, same ingredients.</b> A cluster’s stars formed together from one cloud, so the only thing that differs between them is mass. That makes a cluster the cleanest test there is of how stars change with age.',
  '<b>The turnoff is a clock.</b> The main sequence is the band where stars fuse hydrogen in their cores. The heaviest star still on it has a known lifetime, and that lifetime is the age of the whole cluster.',
  '<b>Open clusters:</b> tens to a few thousand stars, in the disk of the galaxy. More than 7,000 clusters are cataloged from the Gaia spacecraft’s measurements, about 5,600 of them firmly held together, probably a few percent of all there are.',
  '<b>Globular clusters:</b> tens of thousands to millions of stars, most of them in the halo around the galaxy. About 160 are known around the Milky Way. The largest, Omega Centauri, holds about 4 million Suns of stars.',
  '<b>Metals,</b> to an astronomer, are all elements heavier than helium. Globular stars have from about a third to less than a hundredth of the Sun’s share. With fewer metals a star’s gas is more transparent, so it is smaller, hotter and bluer for its mass, and its main sequence sits to the left of the Sun-like one.',
  '<b>The horizontal branch.</b> After the red giant stage a low-mass star burns helium in its core at roughly 50 times the Sun’s brightness, nearly whatever its color. In a globular these stars form a nearly level line across the diagram. In a cluster rich in metals they bunch at its red end: the red clump.',
  '<b>Most open clusters fall apart</b> within a few hundred million years, pulled at by the galaxy and by passing gas clouds. The Hyades is shedding stars in two long tails now. The Sun was probably born in a cluster that scattered long ago.',
  '<b>Blue stragglers</b> are stars found on the main sequence above the turnoff, where nothing should be left. They are thought to be two stars that merged, or one that took gas from a partner. Allan Sandage found the first, in the globular Messier 3, in 1953.',
  '<b>Where the galaxy’s middle is.</b> In 1918 Harlow Shapley mapped the globular clusters and found them gathered around a point far off in Sagittarius, not around the Sun: the first sign that we are nowhere near the center of the Milky Way.',
  '<b>White dwarfs are a second clock.</b> They only cool, so the faint end of a cluster’s white dwarf sequence shows how long its oldest ones have been cooling. That gives the cluster’s age without using the turnoff.',
];
