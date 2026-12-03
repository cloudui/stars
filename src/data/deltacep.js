// Delta Cephei: the star that Cepheid variables are named after. Present-day
// values follow Mérand et al. (2015) and Anderson et al. (2015): mean radius
// 43.0 Suns (Mérand et al., Table 3; it was 44.5 here until the check of
// 2026-12-02), mean temperature about 5,900 K (5,500 to 6,800 over a pulse, a
// commonly quoted range not checked against a paper), period 5.3663 days, mass
// about 4.5 to 5.25 Suns (Anderson et al. give 5.0 to 5.25 from Geneva models). Its past and future are rounded from
// 5 solar-mass evolution tracks with a blue loop.

import { makeStar, photo, rad, conv, reword, DREDGED, PRIMORDIAL } from './model.js';
import { SETS as SIRIUS } from './sirius.js';
import { LAYER_SETS as SUN } from './sun.js';

const NOW = 0.095;
const WD_AGE = 0.108;

const K = [
  { u: 0, age: 0, phase: 'ms', L: 450, R: 2.5, Teff: 16800, M: 4.8, Tc: 26e6, Xc: 0.7,
    layers: { b: [0.24, 0.48, 19e6, 1], rad: [0.985, 2.49, 25000], photo: [1, 2.5, 16800] } },
  { u: 0.3, age: 0.09, phase: 'sg', L: 905, R: 5.5, Teff: 13500, M: 4.8, Tc: 40e6, Xc: 0,
    layers: { a: [0.1, 0.15, 36e6], b: [0.18, 0.3, 18e6, 1], rad: [0.985, 5.48, 20000], photo: [1, 5.5, 13500] } },
  { u: 0.37, age: 0.0915, phase: 'rgb', L: 590, R: 40, Teff: 4500, M: 4.78, Tc: 70e6,
    layers: { a: [0.1, 0.1, 60e6], b: [0.14, 0.13, 25e6, 1], rad: [0.3, 2, 2e6], conv: [0.985, 39.9, 7000], photo: [1, 40, 4500] } },
  { u: 0.43, age: 0.0925, phase: 'rgb', L: 2300, R: 100, Teff: 4000, M: 4.75, Tc: 105e6,
    layers: { a: [0.1, 0.08, 95e6], b: [0.14, 0.1, 30e6, 1], rad: [0.22, 2, 2e6], conv: [0.985, 99.9, 6000], photo: [1, 100, 4000] } },
  { u: 0.47, age: 0.0938, phase: 'cep', L: 2100, R: 55, Teff: 5300, M: 4.7, Tc: 125e6,
    layers: { a: [0.1, 0.08, 105e6, 1], b: [0.15, 0.1, 45e6], c: [0.18, 0.12, 22e6, 0.6], rad: [0.86, 47, 60000], conv: [0.965, 53, 12000], photo: [1, 55, 5300] } },
  { u: 0.5, age: NOW, phase: 'cep', L: 2020, R: 43, Teff: 5900, M: 4.6, Tc: 130e6,
    layers: { a: [0.1, 0.08, 110e6, 1], b: [0.15, 0.1, 45e6], c: [0.18, 0.12, 22e6, 0.6], rad: [0.88, 37.7, 60000], conv: [0.965, 41.5, 12000], photo: [1, 43, 5900] } },
  { u: 0.58, age: 0.098, phase: 'hb', L: 1780, R: 25, Teff: 7500, M: 4.6, Tc: 140e6,
    layers: { a: [0.1, 0.08, 120e6, 1], b: [0.15, 0.1, 45e6], c: [0.18, 0.12, 22e6, 0.6], rad: [0.985, 24.9, 12000], photo: [1, 25, 7500] } },
  { u: 0.66, age: 0.104, phase: 'agb', L: 4230, R: 150, Teff: 3800, M: 4.4, Tc: 200e6,
    layers: { a: [0.09, 0.012, 180e6], b: [0.13, 0.016, 95e6, 1], c: [0.16, 0.02, 25e6, 0.5], rad: [0.2, 1, 2e6], conv: [0.985, 149.9, 5500], photo: [1, 150, 3800] } },
  { u: 0.76, age: WD_AGE, phase: 'pn', L: 15100, R: 400, Teff: 3200, M: 2, Tc: 250e6,
    layers: { a: [0.09, 0.011, 220e6], b: [0.12, 0.014, 100e6, 0.8], c: [0.145, 0.016, 30e6, 0.8], rad: [0.17, 0.6, 2e6], conv: [0.985, 399.8, 4500], photo: [1, 400, 3200] } },
  { u: 0.8, age: WD_AGE + 1e-5, phase: 'wd', L: 43.5, R: 0.013, Teff: 130000, M: 0.87, Tc: 110e6,
    layers: { a: [0.9, 0.0129, 100e6], b: [0.96, 0.01296, 5e6], c: [1, 0.013, 130000] } },
  { u: 1, age: 5, phase: 'wd', L: 0.000105, R: 0.0095, Teff: 6000, M: 0.87, Tc: 2e6,
    layers: { a: [0.9, 0.00947, 1.8e6], b: [0.96, 0.009495, 1e5], c: [1, 0.0095, 6000] } },
];

const old = Object.fromEntries(Object.entries(SIRIUS).map(([k, set]) => [k, reword(set, 'Sirius', 'Delta Cephei')]));
const wd = reword(SUN.wd, 'the Sun', 'the star');

export default makeStar({
  id: 'deltacep',
  name: 'Delta Cephei',
  short: 'Delta Cephei',
  spectral: 'F5–G1 Ib',
  group: 'Late in life',
  kind: 'Cepheid variable',
  born: 'about 5 Suns', // mass at birth
  tagline: 'A yellow supergiant 890 light-years away in Cepheus that visibly brightens and fades every 5.4 days.',
  // Distance from the HST parallax of Benedict et al. (2002), 3.66 mas or 273 pc
  // (Anderson et al. 2015 re-reduce Hipparcos to 4.09 mas, about 244 pc). V swings between 3.48 and 4.37; this is the middle.
  distLy: 887, vmag: 3.95,
  origin: 'Born about 95 million years ago as a blue star of nearly 5 Suns. It spent 90 million years on the main sequence, swelled into a red giant, ignited helium, and is now looping back across the HR diagram through the narrow band where stars pulse.',
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: Goodricke and Pigott (Hoskin; arXiv 1204.6241): Pigott found Eta Aquilae in September 1784, Goodricke began timing Delta Cephei on 19 October 1784; Leavitt 1912; Anderson et al. (2015) for the companion (about 2,200 days, e = 0.65, 0.2 to 1.2 Suns); member of Cepheus OB6.
  notable: [
    ['Timed in 1784', 'John Goodricke, a deaf 20-year-old in York, timed its changes in 1784, a month after his friend Edward Pigott found the same in Eta Aquilae. Delta Cephei gave the class its name.'],
    ['A ruler for the universe', 'In 1912 Henrietta Leavitt found that brighter Cepheids pulse more slowly. In the 1920s Edwin Hubble used Cepheids in Andromeda to show it is a separate galaxy.'],
    ['A hidden partner', 'In 2015 its light showed it is being tugged by a small companion on a stretched six-year orbit. A wider companion is visible in a small telescope.'],
  ],
  keyframes: K,
  phases: {
    ms: { name: 'Main sequence', set: 'ms',
      blurb: 'A blue-white class B star, several hundred times brighter than the Sun, with a convective core and a calm envelope.' },
    sg: { name: 'Subgiant', set: 'sg',
      blurb: 'Core hydrogen runs out after about 90 million years, and fusion moves into a shell around a helium core.' },
    rgb: { name: 'Red giant', set: 'rgb',
      blurb: 'The star swells and cools quickly, crossing the HR diagram in about a million years. On the way it passes through the pulsation band for the first time, too fast to catch.' },
    cep: { name: 'Cepheid variable', set: 'cep',
      blurb: 'With helium burning in its core the star shrinks and heats up again, a detour called a blue loop. That carries it into the instability strip, where it swells and shrinks by about a tenth of its width and doubles in brightness every 5.366 days.' },
    hb: { name: 'Helium burning', set: 'hb',
      blurb: 'At the hot end of its loop the star leaves the instability strip and the pulsing stops. It will cross the strip once more on its way back to the red.' },
    agb: { name: 'Second red giant', set: 'agb',
      blurb: 'The core is now carbon and oxygen. The star swells further than before and loses more than three-quarters of its mass.' },
    pn: { name: 'Planetary nebula', set: 'agb',
      blurb: 'The envelope drifts away and the hot core lights it up from inside.' },
    wd: { name: 'White dwarf', set: 'wd',
      blurb: 'A carbon–oxygen white dwarf of nearly 0.9 Suns, heavier and smaller than the one the Sun will leave.' },
  },
  sets: {
    ms: { ...old.ms, rad: rad('Outside the core, energy flows outward as light through calm, layered gas.', PRIMORDIAL), photo: photo('A blue-white surface near 17,000 K.') },
    sg: old.sg,
    rgb: old.rgb,
    cep: {
      ...old.hb,
      rad: rad('A deep, calm envelope that carries the core’s energy outward as light. It takes no part in driving the pulse; it rides on it.', DREDGED),
      conv: { ...conv('The engine of the pulse. In this thin layer helium is losing its second electron. When the star is squeezed, the layer soaks up heat and turns more opaque, trapping energy and pushing the surface outward. Once expanded it turns transparent, lets the heat go, and the star falls back. It works like a valve, and it repeats every 5.4 days.', DREDGED), name: 'Helium ionization zone' },
      photo: photo('A yellow-white surface that swings between about 5,500 K and 6,800 K. It is hottest and brightest not when the star is smallest but while it is expanding fastest.', DREDGED),
    },
    hb: { ...old.hb, rad: rad('Carries the energy of both fusion zones outward as light. The star is now too hot for the helium valve to work.', DREDGED), photo: photo('A white surface near 7,500 K, steady again.', DREDGED) },
    agb: old.agb,
    wd,
  },
  groups: [
    ['Main sequence', 0, 0.3],
    ['Subgiant', 0.3, 0.37],
    ['Red giant', 0.37, 0.46],
    ['Cepheid', 0.46, 0.55],
    ['Helium burning', 0.55, 0.66],
    ['Second giant', 0.66, 0.76],
    ['White dwarf', 0.76, 1],
  ],
  nowU: 0.5,
  shedU: 0.74,
  shedEndU: 0.84,
  pulseU: [0.46, 0.55],
  notToScale: ['rgb', 'cep', 'hb', 'agb', 'pn'],
  milestones: [
    { age: 0.0975, before: 'Stops pulsing in about', after: 'Stopped pulsing' },
    { age: WD_AGE, before: 'Becomes a white dwarf in', after: 'Became a white dwarf' },
  ],
});
