// Sirius A: a 2 solar-mass star. On the main sequence its structure is the
// reverse of the Sun's: a convective core and a radiative envelope.
// Present-day values follow Bond et al. (2017, ApJ 840, 70): mass 2.063 Suns,
// radius 1.714, luminosity 24.7, surface 9,845 K (the last three from the
// interferometry of Davis et al. 2011, which gives radius 1.713 and 9,845 K),
// and an age of about 237 to 247 million years. Checked against the papers on
// 2026-12-02. The past and future are rounded from 2 solar-mass evolution
// tracks.

import { makeStar, photo, conv, rad, DREDGED, HE_CORE } from './model.js';
import { LAYER_SETS as SUN } from './sun.js';

const MS_END = 1.05;
const RGB_START = 1.09;

const K = [
  { u: 0, age: 0, phase: 'ms', L: 17.6, R: 1.55, Teff: 9500, M: 2.06, Tc: 20e6, Xc: 0.7,
    layers: { b: [0.2, 0.2, 15e6, 1], rad: [0.985, 1.548, 12000], photo: [1, 1.55, 9500] } },
  { u: 0.15, age: 0.242, phase: 'ms', L: 24.7, R: 1.711, Teff: 9845, M: 2.06, Tc: 21e6, Xc: 0.56,
    layers: { b: [0.19, 0.21, 16e6, 1], rad: [0.985, 1.709, 12500], photo: [1, 1.711, 9845] } },
  { u: 0.5, age: MS_END, phase: 'sg', L: 31, R: 3.2, Teff: 7600, M: 2.06, Tc: 27e6, Xc: 0,
    layers: { a: [0.1, 0.1, 26e6], b: [0.17, 0.2, 14e6, 1], rad: [0.985, 3.19, 9000], photo: [1, 3.2, 7600] } },
  { u: 0.6, age: RGB_START, phase: 'rgb', L: 20, R: 6, Teff: 5000, M: 2.05, Tc: 35e6,
    layers: { a: [0.1, 0.05, 33e6], b: [0.14, 0.06, 15e6, 1], rad: [0.4, 1.5, 2e6], conv: [0.985, 5.99, 8000], photo: [1, 6, 5000] } },
  { u: 0.72, age: 1.16, phase: 'hb', L: 2084, R: 100, Teff: 3900, M: 1.95, Tc: 100e6,
    layers: { a: [0.1, 0.03, 85e6], b: [0.125, 0.035, 30e6, 1], rad: [0.16, 1, 2e6], conv: [0.985, 99.9, 5000], photo: [1, 100, 3900] } },
  { u: 0.75, age: 1.162, phase: 'hb', L: 56, R: 10, Teff: 5000, M: 1.95, Tc: 120e6,
    layers: { a: [0.1, 0.04, 90e6, 1], b: [0.15, 0.06, 40e6], c: [0.18, 0.07, 20e6, 0.6], rad: [0.4, 2, 2e6], conv: [0.985, 9.99, 7000], photo: [1, 10, 5000] } },
  { u: 0.85, age: 1.33, phase: 'agb', L: 108, R: 17.5, Teff: 4450, M: 1.93, Tc: 180e6,
    layers: { a: [0.09, 0.02, 170e6], b: [0.13, 0.026, 90e6, 1], c: [0.16, 0.03, 25e6, 0.5], rad: [0.2, 1, 2e6], conv: [0.985, 17.48, 6000], photo: [1, 17.5, 4450] } },
  { u: 0.92, age: 1.345, phase: 'pn', L: 8500, R: 300, Teff: 3200, M: 0.9, Tc: 220e6,
    layers: { a: [0.09, 0.018, 200e6], b: [0.12, 0.022, 100e6, 0.8], c: [0.145, 0.025, 30e6, 0.8], rad: [0.17, 0.6, 2e6], conv: [0.985, 299.8, 4500], photo: [1, 300, 3200] } },
  { u: 0.96, age: 1.3451, phase: 'wd', L: 3800, R: 0.17, Teff: 110000, M: 0.63, Tc: 100e6,
    layers: { a: [0.8, 0.14, 90e6], b: [0.93, 0.16, 30e6, 0.15], c: [1, 0.17, 110000, 0.1] } },
  { u: 1, age: 1.6, phase: 'wd', L: 0.021, R: 0.011, Teff: 21000, M: 0.63, Tc: 15e6,
    layers: { a: [0.9, 0.0108, 14e6], b: [0.97, 0.01095, 1e6], c: [1, 0.011, 21000] } },
];

const PHASES = {
  ms: {
    name: 'Main sequence', set: 'ms',
    blurb: 'Twice the Sun’s mass makes Sirius 25 times brighter. It burns hydrogen so fast that it will finish in about a billion years, a tenth of the Sun’s lifetime.',
  },
  sg: {
    name: 'Subgiant', set: 'sg',
    blurb: 'The core is out of hydrogen. Fusion moves into a shell around a helium core, and Sirius swells and cools from blue-white toward yellow.',
  },
  rgb: {
    name: 'Red giant', set: 'rgb',
    blurb: 'The surface cools enough for a deep convective envelope to form, something Sirius never had before. The star climbs to a hundred times the Sun’s width.',
  },
  hb: {
    name: 'Helium burning', set: 'hb',
    blurb: 'The helium core ignites and the star shrinks back, then spends about 170 million years fusing helium into carbon and oxygen.',
  },
  agb: {
    name: 'Second red giant', set: 'agb',
    blurb: 'With a carbon–oxygen core and two burning shells, Sirius swells again and sheds more than half of its mass.',
  },
  pn: {
    name: 'Planetary nebula', set: 'agb',
    blurb: 'The envelope drifts away and the hot core lights it up from inside.',
  },
  wd: {
    name: 'White dwarf', set: 'wd',
    blurb: 'A carbon–oxygen white dwarf of about 0.6 solar masses. Its companion, Sirius B, was the heavier star of the pair and reached this stage about 120 million years ago.',
  },
};

// Reuse the Sun's descriptions where they hold for any low-mass star.
const swap = (text) => text
  .replaceAll('today’s Sun', '\u0000')
  .replaceAll('the Sun’s', 'Sirius’s').replaceAll('The Sun', 'Sirius').replaceAll('the Sun', 'Sirius')
  .replaceAll('\u0000', 'today’s Sun');
const adapt = (set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, { ...v, text: swap(v.text) }]));

export const SETS = {
  ms: {
    b: {
      name: 'Convective core', fuel: 'H', transport: 'Convection',
      comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
      compNote: 'The core is stirred, so it is the same mix all the way through.',
      text: 'Sirius fuses hydrogen through the CNO cycle, which uses carbon, nitrogen and oxygen as catalysts and is extremely sensitive to temperature. So much energy is released in such a small region that light alone cannot carry it away, and the core boils.',
    },
    rad: rad('Outside the core, energy flows outward as light through calm, layered gas. This is the reverse of the Sun, where the calm zone is inside and the churning zone is outside.'),
    photo: photo('A blue-white surface near 10,000 K, with no deep convection beneath it. Because the outer layers are so still, some elements sink and others are pushed up by light, which gives Sirius its odd surface chemistry.'),
  },
  sg: {
    ...adapt(SUN.sg),
    rad: rad('Still carries the shell’s energy outward as light. A convective zone begins to form above it as the surface cools.'),
  },
  rgb: {
    ...adapt(SUN.rgb),
    a: {
      name: 'Helium core', transport: 'Conduction', comp: () => HE_CORE,
      text: 'A dense ball of helium a few times the size of Earth, growing as the shell drops helium onto it. In a star this heavy it is only mildly degenerate, so helium will ignite more gently than it will in the Sun.',
    },
    conv: conv('A deep convective envelope now fills most of the star and dredges fusion products up to the surface.', DREDGED),
    photo: photo('A cool orange-red surface, a hundred times wider than the Sun.'),
  },
  hb: adapt(SUN.hb),
  agb: adapt(SUN.agb),
  wd: SUN.wd,
};

export default makeStar({
  id: 'sirius',
  group: 'In their prime',
  kind: 'White main-sequence star',
  born: '2 Suns', // mass at birth
  origin: 'Formed about 240 million years ago as the smaller star of a pair. Its companion, Sirius B, has already lived and died. Sirius A is about a quarter of the way through its own main sequence.',
  name: 'Sirius A',
  short: 'Sirius',
  spectral: 'A1V',
  tagline: 'The brightest star in the night sky, 8.6 light-years away in Canis Major.',
  // Distance from the parallax adopted by Bond et al. (2017), 378.9 mas (8.61 ly);
  // V magnitude from SIMBAD (Bond et al. give -1.47).
  distLy: 8.6, vmag: -1.46,
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: V −1.46 against Canopus −0.74; the heliacal rising and the Nile; Sirius A is a metallic-line (Am) star, surface iron about three times the Sun's.
  notable: [
    ['Brightest in the night sky', 'At magnitude −1.46 it is twice as bright as the next star, Canopus. Not because it is especially powerful, but because it is close: 8.6 light-years.', 'sirius'],
    ['The Nile star', 'In ancient Egypt its first appearance before dawn each summer came around the yearly flood of the Nile, and marked the start of the year.'],
    ['Dog days', 'It is the brightest star of Canis Major, the Great Dog. The Greeks and Romans blamed it for the summer heat, which is where “dog days” comes from.'],
    ['A metal-rich skin', 'Its surface shows about three times the Sun’s iron, but probably only on the surface: in its calm outer layers, light pushes some elements up while others sink.'],
  ],
  keyframes: K,
  phases: PHASES,
  sets: SETS,
  groups: [
    ['Main sequence', 0, 0.5],
    ['Subgiant', 0.5, 0.6],
    ['Red giant', 0.6, 0.72],
    ['Helium burning', 0.72, 0.85],
    ['Second giant', 0.85, 0.92],
    ['White dwarf', 0.92, 1],
  ],
  nowU: 0.15,
  shedU: 0.915,
  notToScale: ['rgb', 'hb', 'agb', 'pn'],
  milestones: [
    { age: MS_END, before: 'Core hydrogen runs out in', after: 'Core hydrogen ran out' },
    { age: RGB_START, before: 'Becomes a red giant in', after: 'Became a red giant' },
  ],
});
