// Sirius B: the nearest white dwarf, and the faint companion of Sirius A.
// Present-day values follow Bond et al. (2017, ApJ 840, 70): mass 1.018 Suns,
// surface 25,369 K, radius 0.008098 Suns, luminosity 0.0245, a cooling age of
// about 126 million years and a progenitor of about 5.0 Suns (their Y2
// initial-final mass relation). Checked against the paper on 2026-12-02; the
// radius was 0.0084, an older value, until then. V magnitude 8.44 from Holberg
// et al. (1998), as quoted by Bond et al. It began as a star of about 5 solar masses; its earlier life is rounded from
// 5 solar-mass evolution tracks, and its future from white dwarf cooling
// models (crystallization timing after Tremblay et al. 2019).

import { makeStar, photo, rad, reword, CO_CORE, PRIMORDIAL } from './model.js';
import { SETS as SIRIUS } from './sirius.js';

export const NOW = 0.242; // age of the Sirius system, billion years
export const WD_AGE = 0.116; // when it became a white dwarf: 126 million years ago

const K = [
  { u: 0, age: 0, phase: 'ms', L: 510, R: 2.6, Teff: 17000, M: 5, Tc: 27e6, Xc: 0.7,
    layers: { b: [0.24, 0.5, 20e6, 1], rad: [0.985, 2.59, 25000], photo: [1, 2.6, 17000] } },
  { u: 0.2, age: 0.095, phase: 'sg', L: 930, R: 6, Teff: 13000, M: 5, Tc: 40e6, Xc: 0,
    layers: { a: [0.1, 0.15, 36e6], b: [0.18, 0.3, 18e6, 1], rad: [0.985, 5.98, 20000], photo: [1, 6, 13000] } },
  { u: 0.28, age: 0.1, phase: 'rgb', L: 620, R: 45, Teff: 4300, M: 4.98, Tc: 70e6,
    layers: { a: [0.1, 0.1, 60e6], b: [0.14, 0.13, 25e6, 1], rad: [0.3, 2, 2e6], conv: [0.985, 44.9, 7000], photo: [1, 45, 4300] } },
  { u: 0.36, age: 0.101, phase: 'hb', L: 2500, R: 110, Teff: 3900, M: 4.95, Tc: 110e6,
    layers: { a: [0.1, 0.08, 95e6, 1], b: [0.14, 0.1, 40e6], c: [0.17, 0.12, 22e6, 0.6], rad: [0.25, 2, 2e6], conv: [0.985, 109.9, 6000], photo: [1, 110, 3900] } },
  { u: 0.42, age: 0.106, phase: 'hb', L: 2060, R: 45, Teff: 5800, M: 4.9, Tc: 130e6,
    layers: { a: [0.1, 0.08, 110e6, 1], b: [0.15, 0.1, 45e6], c: [0.18, 0.12, 22e6, 0.6], rad: [0.7, 20, 1e5], conv: [0.985, 44.9, 9000], photo: [1, 45, 5800] } },
  { u: 0.5, age: 0.115, phase: 'agb', L: 3800, R: 150, Teff: 3700, M: 4.6, Tc: 200e6,
    layers: { a: [0.09, 0.012, 180e6], b: [0.13, 0.016, 95e6, 1], c: [0.16, 0.02, 25e6, 0.5], rad: [0.2, 1, 2e6], conv: [0.985, 149.9, 5500], photo: [1, 150, 3700] } },
  { u: 0.56, age: WD_AGE, phase: 'pn', L: 16800, R: 450, Teff: 3100, M: 2.5, Tc: 250e6,
    layers: { a: [0.09, 0.011, 220e6], b: [0.12, 0.014, 100e6, 0.8], c: [0.145, 0.016, 30e6, 0.8], rad: [0.17, 0.6, 2e6], conv: [0.985, 449.8, 4500], photo: [1, 450, 3100] } },
  { u: 0.6, age: WD_AGE + 1e-5, phase: 'wd', L: 66, R: 0.012, Teff: 150000, M: 1.03, Tc: 120e6,
    layers: { b: [0.9, 0.0119, 100e6], c: [0.96, 0.01196, 5e6], d: [1, 0.012, 150000] } },
  { u: 0.75, age: NOW, phase: 'wd', L: 0.0245, R: 0.0081, Teff: 25400, M: 1.018, Tc: 25e6,
    layers: { b: [0.9, 0.00807, 23e6], c: [0.96, 0.008095, 1e6], d: [1, 0.0081, 25400] } },
  { u: 0.83, age: 0.9, phase: 'xtal', L: 0.00223, R: 0.0081, Teff: 14000, M: 1.018, Tc: 8e6,
    layers: { a: [0.02, 0.0002, 8e6], b: [0.9, 0.00807, 7e6], c: [0.96, 0.008095, 4e5], d: [1, 0.0081, 14000] } },
  { u: 0.92, age: 3, phase: 'xtal', L: 0.000232, R: 0.0081, Teff: 8000, M: 1.018, Tc: 3e6,
    layers: { a: [0.7, 0.0063, 2.8e6], b: [0.9, 0.00807, 2.5e6], c: [0.96, 0.008095, 1.5e5], d: [1, 0.0081, 8000] } },
  { u: 1, age: 10, phase: 'xtal', L: 0.0000149, R: 0.0081, Teff: 4000, M: 1.018, Tc: 6e5,
    layers: { a: [0.88, 0.0079, 5.5e5], b: [0.9, 0.00807, 5e5], c: [0.96, 0.008095, 5e4], d: [1, 0.0081, 4000] } },
];

const old = Object.fromEntries(Object.entries(SIRIUS).map(([k, set]) => [k, reword(set, 'Sirius', 'Sirius B')]));
const whiteDwarf = {
  a: { name: 'Crystal core', transport: 'Conduction', comp: () => [['Oxygen', 0.7], ['Carbon', 0.28], ['Neon and others', 0.02]],
    text: 'As the white dwarf cools, its carbon and oxygen nuclei lock into a lattice, starting at the center and growing outward: a diamond-like crystal the size of a planet. Freezing releases heat, which slows the cooling for about a billion years.' },
  b: { name: 'Carbon–oxygen interior', transport: 'Conduction', comp: () => CO_CORE,
    text: 'A hot, dense fluid of carbon and oxygen nuclei in a sea of electrons, about a million times denser than water. The electrons are packed so tightly that they resist further squeezing whatever the temperature: degeneracy pressure. It conducts heat like a metal, so the whole interior is nearly one temperature.' },
  c: { name: 'Helium layer', transport: 'Radiation', comp: () => [['Helium', 0.99], ['Others', 0.01]],
    text: 'A thin blanket of leftover helium, about a hundredth of the star’s mass. It acts as insulation and sets how fast the interior can cool.' },
  d: { name: 'Hydrogen atmosphere', transport: 'Light escapes to space', comp: () => [['Hydrogen', 0.999], ['Others', 0.001]],
    text: 'A skin of pure hydrogen only a few hundred meters deep. Surface gravity is about 400,000 times Earth’s, so everything heavier has sunk out of sight. Its light is measurably reddened by climbing out of that gravity, one of the first tests of general relativity.' },
};

export default makeStar({
  id: 'siriusb',
  name: 'Sirius B',
  short: 'Sirius B',
  spectral: 'DA2',
  group: 'Remnants',
  kind: 'White dwarf',
  born: 'about 5 Suns', // mass at birth
  tagline: 'The nearest white dwarf, 8.6 light-years away, circling Sirius A every 50 years.',
  // Same distance as Sirius A; V magnitude from Holberg et al. (1998).
  distLy: 8.6, vmag: 8.44,
  origin: 'It was once the brighter of the pair: a blue star of about 5 Suns. It ran through its life in a little over 100 million years, swelled into a giant, shed four-fifths of its mass and became a white dwarf about 126 million years ago, while Sirius A is still in its prime.',
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: Bessel 1844, Clark 1862; Adams 1915; mean density 2.7 million g/cm³ from Bond et al. 2017 (computed: a 5 cm³ teaspoon is about 13 metric tons); Chandra X-ray image (CXC 2000); typical white dwarf mass about 0.6 Suns.
  notable: [
    ['Found by its pull', 'In 1844 Friedrich Bessel saw Sirius weaving across the sky and worked out that something unseen was pulling it. Alvan Graham Clark spotted that something in 1862, while testing a new telescope lens.', 'sirius'],
    ['Impossibly dense', 'In 1915 its spectrum showed a hot, white surface. To be that hot and still so faint it had to be tiny: a Sun’s worth of mass in a ball the size of Earth. A teaspoon of it would weigh over 10 tons.'],
    ['Brighter in X-rays', 'In visible light it is 10,000 times fainter than Sirius A. In X-rays it is the brighter of the two, because its surface is so much hotter.', 'siriusx'],
    ['A heavy one', 'It weighs about as much as the Sun. Most white dwarfs weigh about 0.6 Suns; Sirius B came from a star of about 5, and heavier stars leave heavier, smaller white dwarfs.'],
  ],
  keyframes: K,
  phases: {
    ms: { name: 'Main sequence', set: 'ms',
      blurb: 'A blue-white star of 5 Suns, hundreds of times brighter than the Sun and far outshining its smaller companion.' },
    sg: { name: 'Subgiant', set: 'sg',
      blurb: 'Core hydrogen runs out after less than 100 million years, and fusion moves into a shell around a helium core.' },
    rgb: { name: 'Red giant', set: 'rgb',
      blurb: 'The star crosses to the cool side of the HR diagram in under a million years and swells to a hundred times the Sun’s width.' },
    hb: { name: 'Helium burning', set: 'hb',
      blurb: 'Helium ignites gently in the core. For about 15 million years the star loops back toward yellow and returns.' },
    agb: { name: 'Second red giant', set: 'agb',
      blurb: 'With a carbon–oxygen core and two burning shells, it swells again and begins losing mass fast. Some of that gas lands on Sirius A.' },
    pn: { name: 'Planetary nebula', set: 'agb',
      blurb: 'The envelope leaves. Of the 5 Suns it was born with, only 1 remains.' },
    wd: { name: 'White dwarf', set: 'wd',
      blurb: 'One Sun of carbon and oxygen in a ball slightly smaller than Earth. No fusion: it shines by cooling. It is so faint beside Sirius A that it was not seen until 1862.' },
    xtal: { name: 'Crystallizing white dwarf', set: 'wd',
      blurb: 'Below about 14,000 K at the surface the interior begins to freeze from the center outward. Over billions of years it fades toward a cold, dark crystal: a black dwarf.' },
  },
  sets: {
    ms: { ...old.ms, photo: photo('A blue-white surface near 17,000 K: a class B star.') , rad: rad('Outside the core, energy flows outward as light through calm, layered gas.', PRIMORDIAL) },
    sg: old.sg, rgb: old.rgb, hb: old.hb, agb: old.agb,
    wd: whiteDwarf,
  },
  groups: [
    ['Main sequence', 0, 0.2],
    ['Giant phases', 0.2, 0.56],
    ['White dwarf', 0.56, 0.8],
    ['Crystallizing', 0.8, 1],
  ],
  nowU: 0.75,
  shedU: 0.54,
  shedEndU: 0.64,
  notToScale: ['rgb', 'hb', 'agb', 'pn', 'wd', 'xtal'],
  milestones: [
    { age: WD_AGE, before: 'Becomes a white dwarf in', after: 'Became a white dwarf' },
    { age: 0.9, before: 'Starts to crystallize in about', after: 'Started to crystallize' },
  ],
});
