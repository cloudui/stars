// Arcturus (Alpha Boötis): an ordinary red giant, the stage the Sun will reach,
// and the brightest star in the northern half of the sky. Present-day values
// follow Ramírez & Allende Prieto (2011, ApJ 743, 135): mass 1.08 ± 0.06 Suns,
// radius 25.4 Suns, surface 4,286 K, iron about a third of the Sun's
// ([Fe/H] = −0.52), age 7.1 (+1.5, −1.2) billion years, composition typical of
// the thick disk. Luminosity 170 Suns is the commonly quoted value (the radius
// and temperature above give about 195; the two agree within their errors).
// Distance from the Hipparcos parallax, 88.8 mas: 36.7 light-years. V = −0.05.
//
// Whether it is still climbing the red giant branch or has already ignited
// helium is not settled; most studies place it on the red giant branch, and so
// does this timeline. Its past and future are rounded from the Sun's track
// (Schröder & Smith 2008) adjusted for a slightly heavier, metal-poor star,
// which runs hotter and faster: they are meant to show the pattern, not to be a
// model of this star. The dates of its main sequence and of the helium flash
// are interpolated and uncertain by hundreds of millions of years. The helium
// core's mass, about 0.3 Suns, is from the core-mass–luminosity relation for red
// giants at 170 Suns (computed, rounded).

import { makeStar, photo, conv, rad, reword, DREDGED, HE_CORE, H_SHELL } from './model.js';
import { LAYER_SETS as SUN } from './sun.js';

const MS_END = 5.9; // core hydrogen exhausted, billion years
const NOW = 7.1;
const FLASH = 7.16; // tip of the red giant branch
const WD = 7.3;

const K = [
  { u: 0.0, age: 0, phase: 'ms', L: 1.5, R: 1.05, Teff: 6250, M: 1.1, Tc: 14.5e6, Xc: 0.72,
    layers: { b: [0.26, 0.27, 8e6, 1], rad: [0.8, 0.84, 2e6, 0], conv: [0.985, 1.049, 9000, 0], photo: [1, 1.05, 6250, 0] } },
  { u: 0.25, age: 3.5, phase: 'ms', L: 2.0, R: 1.3, Teff: 6200, M: 1.1, Tc: 17e6, Xc: 0.3,
    layers: { b: [0.25, 0.32, 8e6, 1], rad: [0.78, 1.0, 2e6, 0], conv: [0.985, 1.299, 9000, 0], photo: [1, 1.3, 6200, 0] } },
  { u: 0.4, age: MS_END, phase: 'sg', L: 2.6, R: 1.65, Teff: 6000, M: 1.1, Tc: 19e6, Xc: 0,
    layers: { a: [0.07, 0.05, 18.5e6, 0], b: [0.22, 0.25, 9e6, 1], rad: [0.68, 1.1, 2e6, 0], conv: [0.985, 1.649, 9000, 0], photo: [1, 1.65, 6000, 0] } },
  { u: 0.5, age: 6.55, phase: 'rgb', L: 3.5, R: 2.6, Teff: 5050, M: 1.095, Tc: 25e6, Xc: 0,
    layers: { a: [0.1, 0.035, 24e6, 0], b: [0.14, 0.045, 12e6, 1], rad: [0.34, 0.65, 2e6, 0], conv: [0.985, 2.598, 8000, 0], photo: [1, 2.6, 5050, 0] } },
  { u: 0.62, age: NOW, phase: 'rgb', L: 170, R: 25.4, Teff: 4286, M: 1.08, Tc: 45e6, Xc: 0,
    layers: { a: [0.1, 0.03, 42e6, 0], b: [0.13, 0.035, 18e6, 1], rad: [0.2, 0.7, 2e6, 0], conv: [0.985, 25.38, 7000, 0], photo: [1, 25.4, 4286, 0] } },
  { u: 0.66, age: FLASH, phase: 'flash', L: 2500, R: 150, Teff: 3300, M: 0.82, Tc: 100e6, Xc: 0,
    layers: { a: [0.1, 0.025, 80e6, 0], b: [0.125, 0.03, 30e6, 1], rad: [0.16, 0.8, 2e6, 0], conv: [0.985, 149.8, 5000, 0], photo: [1, 150, 3300, 0] } },
  { u: 0.68, age: FLASH + 0.002, phase: 'hb', L: 50, R: 10, Teff: 4900, M: 0.82, Tc: 120e6, Xc: 0,
    layers: { a: [0.1, 0.03, 90e6, 1], b: [0.15, 0.045, 40e6, 0], c: [0.18, 0.05, 20e6, 0.6], rad: [0.4, 2, 2e6, 0], conv: [0.985, 9.99, 7000, 0], photo: [1, 10, 4900, 0] } },
  { u: 0.78, age: 7.27, phase: 'agb', L: 90, R: 15, Teff: 4550, M: 0.8, Tc: 160e6, Xc: 0,
    layers: { a: [0.09, 0.02, 150e6, 0], b: [0.13, 0.026, 90e6, 1], c: [0.16, 0.03, 25e6, 0.5], rad: [0.2, 1, 2e6, 0], conv: [0.985, 14.98, 6000, 0], photo: [1, 15, 4550, 0] } },
  { u: 0.86, age: WD, phase: 'pn', L: 4000, R: 200, Teff: 3300, M: 0.6, Tc: 200e6, Xc: 0,
    layers: { a: [0.09, 0.018, 180e6, 0], b: [0.12, 0.022, 100e6, 0.8], c: [0.145, 0.025, 30e6, 0.8], rad: [0.17, 0.6, 2e6, 0], conv: [0.985, 199.9, 4500, 0], photo: [1, 200, 3300, 0] } },
  { u: 0.9, age: WD + 3e-4, phase: 'wd', L: 3000, R: 0.15, Teff: 110000, M: 0.56, Tc: 100e6, Xc: 0,
    layers: { a: [0.8, 0.12, 90e6, 0], b: [0.93, 0.14, 30e6, 0.15], c: [1, 0.15, 110000, 0.1] } },
  { u: 1.0, age: 7.5, phase: 'wd', L: 0.02, R: 0.012, Teff: 20000, M: 0.56, Tc: 15e6, Xc: 0,
    layers: { a: [0.9, 0.0118, 14e6, 0], b: [0.97, 0.01195, 1e6, 0], c: [1, 0.012, 20000, 0] } },
];

// The Sun's layers, said of Arcturus. The red giant stage, where Arcturus is now, has its own text.
const sun = Object.fromEntries(Object.entries(SUN).map(([k, set]) => [k, reword(reword(set, 'the Sun', 'Arcturus'), 'The Sun', 'Arcturus')]));
const rgb = {
  a: {
    name: 'Degenerate helium core', transport: 'Conduction', comp: () => HE_CORE,
    text: 'Over a quarter of the star’s mass, squeezed into a ball only a few times wider than Earth: about a thousandth of the star’s width. It is held up by electron degeneracy pressure, not heat, so it can grow hotter without swelling. When it reaches about 100 million K, helium will ignite all at once.',
  },
  b: {
    name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => H_SHELL,
    text: 'A thin shell around the core, burning hydrogen through the CNO cycle. This sliver makes all of Arcturus’s light, about 170 times the Sun’s, and drops fresh helium onto the core below.',
  },
  rad: rad('A thin radiative layer between the burning shell and the envelope.'),
  conv: conv('Nearly the whole star by volume: a deep, slowly churning envelope of thin gas that holds most of the mass. It has already dredged up fusion products from the interior, and it is slowly blowing away as a wind.', DREDGED),
  photo: photo('An orange surface near 4,300 K, about 25 times wider than the Sun. Put Arcturus where the Sun is and its surface would reach almost a third of the way to Mercury.', DREDGED),
};

export default makeStar({
  id: 'arcturus',
  name: 'Arcturus',
  short: 'Arcturus',
  spectral: 'K1.5 III',
  group: 'Late in life',
  kind: 'Red giant',
  born: 'about 1.1 Suns', // mass at birth
  tagline: 'An orange giant 37 light-years away in Boötes, the brightest star in the northern half of the sky.',
  distLy: 36.7, vmag: -0.05,
  origin: 'Born about 7 billion years ago, with a little more mass than the Sun and a third of its iron. It ran out of hydrogen in its core over a billion years ago and is now a red giant, the stage the Sun will reach in about 7 billion years.',
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: brightest star north of the celestial equator, fourth in the night sky; 1933 Century of Progress (Chicago History Museum, Astronomy magazine); Morin 1635; space velocity about 120 km/s relative to the Sun and the Arcturus moving group (Williams et al. 2009, IAU Symp.; its origin as an accreted satellite is suggested, not settled).
  notable: [
    ['Arc to Arcturus', 'Follow the curve of the Big Dipper’s handle and it leads here. It is the brightest star north of the celestial equator and the fourth brightest in the night sky.'],
    ['It opened a world’s fair', 'In 1933 its light, caught by telescopes on photocells, switched on the lights of Chicago’s world’s fair. It was picked because the light was thought to have left during the 1893 fair (it left a few years later).'],
    ['Seen in daylight', 'In 1635 Jean-Baptiste Morin saw it through a telescope in broad daylight: the first star other than the Sun, and the odd supernova, seen by day.'],
    ['An old visitor', 'Older than the Sun, with a third of its iron, it is passing us at about 120 km/s. A few dozen stars move with it, perhaps the remains of a small galaxy the Milky Way swallowed.'],
    ['A typical red giant', 'About the Sun’s mass, it shows what the Sun will look like in about 7 billion years. Whether it is still swelling toward the helium flash or has already passed it is not settled.'],
  ],
  keyframes: K,
  phases: {
    ms: { name: 'Main sequence', set: 'ms',
      blurb: 'A yellow-white star a little hotter and brighter than the Sun, fusing hydrogen in its core. Born with fewer heavy elements, it ran through this stage faster than the Sun will.' },
    sg: { name: 'Subgiant', set: 'sg',
      blurb: 'The core has run out of hydrogen. Fusion moves into a shell around it, and the star begins to swell and cool.' },
    rgb: { name: 'Red giant', set: 'rgb',
      blurb: 'A thin hydrogen shell burns around a shrinking helium core, and the outer layers balloon. Arcturus is climbing toward the top of this stage, getting bigger and brighter. Some studies place it one stage later, already burning helium; most put it here.' },
    flash: { name: 'Helium flash', set: 'flash',
      blurb: 'At about 100 million K the degenerate core ignites helium almost all at once, and the star shrinks back to a fraction of its size.' },
    hb: { name: 'Helium burning', set: 'hb',
      blurb: 'About 100 million years of calm. Helium fuses into carbon and oxygen in the core while hydrogen burns in a shell above it.' },
    agb: { name: 'Second red giant', set: 'agb',
      blurb: 'The core is now carbon and oxygen. Two shells burn around it, the star swells again, and pulses blow its outer layers away.' },
    pn: { name: 'Planetary nebula', set: 'agb',
      blurb: 'The envelope drifts off into space and the hot core lights it up from inside.' },
    wd: { name: 'White dwarf', set: 'wd',
      blurb: 'A carbon–oxygen white dwarf of a little over half the Sun’s mass, the most common kind. It shines only by cooling.' },
  },
  sets: {
    ms: { ...sun.ms,
      b: { ...sun.ms.b, text: 'Where the star’s power was made. Protons fused into helium, mostly through the proton–proton chain, as in the Sun today, but a little faster: Arcturus was born somewhat heavier and shone up to twice as bright.' },
      photo: photo('A yellow-white surface near 6,200 K, a little hotter than the Sun’s.') },
    sg: sun.sg,
    rgb,
    flash: { ...rgb, a: { ...sun.flash.a } },
    hb: sun.hb,
    agb: sun.agb,
    wd: sun.wd,
  },
  groups: [
    ['Main sequence', 0, 0.4],
    ['Subgiant', 0.4, 0.5],
    ['Red giant', 0.5, 0.67],
    ['Helium burning', 0.67, 0.78],
    ['Second giant', 0.78, 0.86],
    ['White dwarf', 0.86, 1],
  ],
  nowU: 0.62,
  shedU: 0.855,
  notToScale: ['rgb', 'flash', 'hb', 'agb', 'pn'],
  milestones: [
    { age: FLASH, before: 'Helium ignites in about', after: 'Helium ignited' },
    { age: WD, before: 'Becomes a white dwarf in about', after: 'Became a white dwarf' },
  ],
});
