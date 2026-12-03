// Eta Carinae A: a luminous blue variable of roughly 100 solar masses, the
// larger star of a binary. Present-day values follow Hillier et al. (2001)
// and Smith (2006); its true size and temperature are hidden inside its own
// wind, so the "surface" here is where that wind turns opaque. Its past and
// future are rounded from 120 to 150 solar-mass models, and how it will end
// (a brilliant supernova, or a collapse with barely a flash) is not known.

import { makeStar, photo, rad, HE_CORE } from './model.js';
import { onion, heShell, hShell, cShell } from './betelgeuse.js';

const TC = 0.003; // core collapse, billion years
const YEAR = 1e-9;
const HOT = [['Hydrogen', 0.7], ['Helium', 0.28], ['Heavier elements', 0.02]];
const STRIPPED = [['Helium', 0.9], ['Carbon', 0.05], ['Nitrogen', 0.02], ['Others', 0.03]];
const wr = { L: 1.44e6, R: 4, Teff: 100000 };
const wind = (text, comp = HOT) => ({ ...photo(text, comp), name: 'Opaque wind' });

const K = [
  { u: 0, age: 0, phase: 'ms', L: 1.63e6, R: 17, Teff: 50000, M: 150, Tc: 45e6, Xc: 0.7,
    layers: { f: [0.55, 9, 30e6, 1], rad: [0.985, 16.9, 70000], photo: [1, 17, 50000] } },
  { u: 0.28, age: 0.0022, phase: 'bsg', L: 3.3e6, R: 90, Teff: 26000, M: 125, Tc: 70e6, Xc: 0,
    layers: { e: [0.2, 5, 60e6], f: [0.28, 8, 35e6, 1], rad: [0.985, 89.8, 40000], photo: [1, 90, 26000] } },
  { u: 0.42, age: 0.00255, phase: 'lbv', L: 4.26e6, R: 110, Teff: 25000, M: 112, Tc: 190e6,
    layers: { e: [0.2, 4, 150e6, 1], f: [0.27, 7, 40e6, 0.7], rad: [0.97, 108, 40000], photo: [1, 110, 25000] } },
  // The star itself is about 60 Suns wide; the wind turns opaque at about 800.
  { u: 0.5, age: 0.0026, phase: 'lbv', L: 4.5e6, R: 800, Teff: 9400, M: 100, Tc: 200e6,
    layers: { e: [0.2, 4, 160e6, 1], f: [0.27, 7, 40e6, 0.6], rad: [0.85, 60, 35000], photo: [1, 800, 9400] } },
  { u: 0.6, age: 0.0028, phase: 'wr', L: 1e6, R: 5.2, Teff: 80000, M: 45, Tc: 250e6,
    layers: { e: [0.5, 1.2, 180e6, 1], rad: [0.92, 2.5, 150000], photo: [1, 5.2, 80000] } },
  { u: 0.72, age: TC - 3000 * YEAR, phase: 'cburn', ...wr, M: 30, Tc: 900e6,
    layers: { d: [0.3, 0.05, 7e8, 1], e: [0.52, 1, 2e8, 0.7], rad: [0.92, 2, 150000], photo: [1, 4, 100000] } },
  { u: 0.8, age: TC - (3 / 365) * YEAR, phase: 'final', ...wr, M: 30, Tc: 3.5e9,
    layers: { a: [0.1, 0.004, 3.3e9], b: [0.2, 0.008, 3e9, 1], c: [0.3, 0.02, 1.8e9, 0.7], d: [0.4, 0.05, 9e8, 0.6], e: [0.55, 1, 2e8, 0.6], rad: [0.92, 2, 150000], photo: [1, 4, 100000] } },
  { u: 0.86, age: TC, phase: 'collapse', ...wr, M: 30, Tc: 9e9,
    layers: { a: [0.18, 0.006, 6e9], b: [0.26, 0.01, 3e9, 1], c: [0.34, 0.02, 2e9, 0.8], d: [0.42, 0.05, 1e9, 0.7], e: [0.56, 1, 2e8, 0.6], rad: [0.92, 2, 150000], photo: [1, 4, 100000] } },
  { u: 0.89, age: TC + 0.1 * YEAR, phase: 'bh', L: 0.001, R: 1.06e-4, Teff: 2000, M: 25, Tc: 1e9,
    layers: { a: [1, 1.06e-4, 2000] } },
  { u: 1, age: TC + 1e6 * YEAR, phase: 'bh', L: 0.001, R: 1.06e-4, Teff: 2000, M: 25, Tc: 1e9,
    layers: { a: [1, 1.06e-4, 2000] } },
];

const heEnvelope = {
  name: 'Helium envelope', transport: 'Radiation', comp: () => STRIPPED,
  text: 'All that remains above the core: helium, with the carbon and nitrogen made earlier now exposed. The hydrogen is gone, blown into space.',
};
const wrWind = wind('What we see of a Wolf–Rayet star is not a surface but a wind so dense it is opaque, leaving at over a thousand kilometers a second and carrying off a Sun’s worth of gas every hundred thousand years.', STRIPPED);

export default makeStar({
  id: 'eta',
  name: 'Eta Carinae',
  short: 'Eta Carinae',
  spectral: 'LBV',
  group: 'Late in life',
  kind: 'Luminous blue variable',
  born: 'about 150 Suns', // mass at birth
  tagline: 'One of the most massive stars known, 7,500 light-years away in Carina, wrapped in the gas it has thrown off.',
  // Distance about 2.3 kpc (Smith 2006 gives 2,350 ± 50 pc). V was 4.2 in 2018 and is
  // now about 3.9, still brightening as its dust thins; approximate.
  distLy: 7500, vmag: 4.0,
  origin: 'Born about 2.6 million years ago with perhaps 150 times the Sun’s mass, it burned through its core hydrogen in barely 2 million years and has already blown a third of itself away.',
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: March 1843 peak near magnitude −0.8, second only to Sirius (Frew 2004; Smith & Frew 2011); orbit 5.54 years; declination −59.7°.
  notable: [
    ['Second only to Sirius', 'In March 1843, during the Great Eruption, it reached magnitude −0.8, the second brightest star in the sky. Then the dust it threw off hid it, and for decades it could not be seen without a telescope.', 'etacar'],
    ['Two stars, colliding winds', 'A hidden companion, itself a few tens of Suns, circles it every 5.54 years. Where their winds collide the gas is hot enough to shine in X-rays, which fade sharply each time the two pass closest.'],
    ['Southern sky only', 'It never rises for anyone north of about 30 degrees latitude, which leaves out most of the United States and all of Europe.'],
    ['Not a typical heavy star', 'It is one of the most massive stars known. Most black holes probably come from much lighter stars, a few tens of Suns, and whether those explode or quietly collapse is still an open question.'],
  ],
  keyframes: K,
  phases: {
    ms: { name: 'Main sequence', set: 'ms',
      blurb: 'A blue star millions of times brighter than the Sun, fusing hydrogen so fast that its whole main-sequence life lasts about 2 million years.' },
    bsg: { name: 'Blue supergiant', set: 'bsg',
      blurb: 'The core is out of hydrogen. The star swells, but it is too luminous to hold on to a cool, bloated envelope, so it stays blue. No star this heavy becomes a red supergiant.' },
    lbv: { name: 'Luminous blue variable', set: 'lbv',
      blurb: 'The star shines so hard that its own light almost overcomes its gravity. It sheds gas in outbursts: in the 1840s it threw off more than ten Suns’ worth, which now forms the two lobes of the Homunculus Nebula around it.' },
    wr: { name: 'Wolf–Rayet star', set: 'wr',
      blurb: 'The hydrogen envelope is gone. What is left is the bare helium-burning core: small, intensely hot, and still losing mass in a furious wind.' },
    cburn: { name: 'Carbon burning', set: 'cburn',
      blurb: 'Helium runs out in the core and carbon ignites. From here each fuel lasts a shorter time than the one before: centuries, then years, then days.' },
    final: { name: 'Last fuels', set: 'final',
      blurb: 'Neon, oxygen and silicon burn in turn, building an onion of shells around a growing iron core.' },
    collapse: { name: 'Core collapse', set: 'collapse',
      blurb: 'The iron core gives way. It is far too heavy to stop at a neutron star. Whether the rest of the star explodes brilliantly or mostly falls in is not known; a faint explosion is shown here.' },
    bh: { name: 'Black hole', set: 'bh',
      blurb: 'About 25 Suns of matter inside a horizon roughly 150 km across. The glow is leftover gas heating up as it spirals in. Cutting it open shows nothing, because nothing comes out.' },
  },
  sets: {
    ms: {
      f: { name: 'Convective core', fuel: 'H', transport: 'Convection',
        comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
        compNote: 'The core is stirred, so it is the same mix all the way through.',
        text: 'More than half the star by mass is one enormous, boiling core burning hydrogen through the CNO cycle. The pressure of light itself, not of gas, is most of what holds this star up.' },
      rad: rad('A thin radiative envelope. It is being stripped from the top by a wind millions of times stronger than the Sun’s.', HOT),
      photo: photo('A surface at 50,000 K, shining mostly in ultraviolet.', HOT),
    },
    bsg: {
      e: { name: 'Helium core', transport: 'Radiation', comp: () => HE_CORE,
        text: 'Out of hydrogen and contracting. In a star this heavy it reaches helium-burning temperature almost at once.' },
      f: hShell,
      rad: rad('The envelope swells to several times its old size and is only loosely held.', HOT),
      photo: photo('Still blue-white at around 26,000 K.', HOT),
    },
    lbv: {
      e: { name: 'Helium-burning core', fuel: 'He', transport: 'Convection',
        comp: () => [['Helium', 0.5], ['Carbon', 0.25], ['Oxygen', 0.23], ['Heavier elements', 0.02]],
        text: 'Helium fuses into carbon and oxygen at close to 200 million K. This stage lasts a few hundred thousand years.' },
      f: hShell,
      rad: { ...rad('The envelope sits right at the Eddington limit, where the outward push of light equals the inward pull of gravity. A small disturbance is enough to lift layers of it off into space.', HOT), name: 'Unstable envelope' },
      photo: wind('We cannot see the star’s true surface. Its wind is so thick that light escapes only far out, where the gas has cooled to under 10,000 K. During an eruption this false surface swells and cools further.'),
    },
    wr: {
      e: { name: 'Helium-burning core', fuel: 'He', transport: 'Convection',
        comp: () => [['Helium', 0.3], ['Carbon', 0.35], ['Oxygen', 0.33], ['Heavier elements', 0.02]],
        text: 'The core carries on fusing helium, now with almost nothing above it.' },
      rad: heEnvelope,
      photo: wrWind,
    },
    cburn: {
      d: { ...cShell, name: 'Carbon-burning core', text: 'Carbon nuclei fuse into neon and magnesium at nearly a billion K. From here on, almost all the energy leaves as neutrinos, not light.' },
      e: heShell,
      rad: heEnvelope,
      photo: wrWind,
    },
    final: { a: onion.a, b: onion.b, c: onion.c, d: onion.d, e: onion.e, rad: heEnvelope, photo: wrWind },
    collapse: {
      a: { name: 'Collapsing core', transport: 'Conduction', comp: () => [['Neutrons', 0.6], ['Iron', 0.3], ['Others', 0.1]],
        text: 'The core falls in on itself in under a second. Neutrons cannot hold up this much mass, so the collapse does not stop.' },
      b: onion.b, c: onion.c, d: onion.d, e: onion.e, rad: heEnvelope, photo: wrWind,
    },
    bh: {
      a: { name: 'Event horizon', transport: 'Nothing gets out', comp: () => [['Unknowable from outside', 1]],
        text: 'Not a surface but a boundary: inside it, every path leads inward, for light as much as for matter. A black hole has only three properties that can be measured from outside: mass, spin and electric charge.' },
    },
  },
  groups: [
    ['Main sequence', 0, 0.28],
    ['Blue supergiant', 0.28, 0.42],
    ['Luminous blue variable', 0.42, 0.6],
    ['Wolf–Rayet', 0.6, 0.72],
    ['Last fuels', 0.72, 0.86],
    ['Black hole', 0.86, 1],
  ],
  nowU: 0.5,
  shedU: 0.86,
  supernova: 0.18,
  holeU: 0.89,
  lobesU: [0.46, 0.68],
  notToScale: ['lbv', 'wr', 'cburn', 'final', 'collapse', 'bh'],
  milestones: [
    { age: 0.0028, before: 'Loses its last hydrogen in about', after: 'Lost its last hydrogen' },
    { age: TC, before: 'Core collapses in about', after: 'Collapsed into a black hole' },
  ],
});
