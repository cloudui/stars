// Approximate life story of the Sun, from the zero-age main sequence to a
// cooling white dwarf. Global numbers (age, luminosity, radius, surface
// temperature, mass) follow Schröder & Smith (2008), "Distant future of the
// Sun and Earth revisited", Table 1. Checked on 2026-12-02: the ZAMS, end of
// main sequence, tip of the red giant branch, start of helium burning and
// tip of the AGB match the table (it gives the present age as 4.58, against
// 4.57 here from meteorites). The base of the red giant branch (11.58) is not
// in the table and is rounded. Interior boundaries and temperatures are rounded
// textbook values, meant to teach the structure rather than to be a stellar
// model. Everything between keyframes is interpolated.

import {
  makeStar, photo, conv, rad, MIXED, DREDGED, HE_CORE, CO_CORE, H_SHELL,
} from './model.js';

const NOW_AGE = 4.57; // billion years
const MS_END_AGE = 10.0; // core hydrogen exhausted
const RGB_START_AGE = 11.58; // base of the red giant branch

const K = [
  { u: 0.0, age: 0, phase: 'ms', L: 0.7, R: 0.89, Teff: 5596, M: 1, Tc: 13.5e6, Xc: 0.71,
    layers: { b: [0.25, 0.22, 7.5e6, 1], rad: [0.73, 0.65, 2.2e6, 0], conv: [0.985, 0.889, 9000, 0], photo: [1, 0.89, 5596, 0] } },
  { u: 0.22, age: NOW_AGE, phase: 'ms', L: 1, R: 1, Teff: 5772, M: 1, Tc: 15.7e6, Xc: 0.34,
    layers: { b: [0.25, 0.25, 7e6, 1], rad: [0.713, 0.713, 2e6, 0], conv: [0.985, 0.9993, 9000, 0], photo: [1, 1, 5772, 0] } },
  { u: 0.4, age: 8.0, phase: 'ms', L: 1.33, R: 1.14, Teff: 5810, M: 1, Tc: 17.5e6, Xc: 0.09,
    layers: { b: [0.24, 0.27, 7.5e6, 1], rad: [0.71, 0.81, 2e6, 0], conv: [0.985, 1.139, 9000, 0], photo: [1, 1.14, 5810, 0] } },
  { u: 0.5, age: MS_END_AGE, phase: 'sg', L: 1.84, R: 1.37, Teff: 5751, M: 0.9995, Tc: 19e6, Xc: 0,
    layers: { a: [0.07, 0.04, 18.5e6, 0], b: [0.22, 0.2, 9e6, 1], rad: [0.68, 0.93, 2e6, 0], conv: [0.985, 1.369, 9000, 0], photo: [1, 1.37, 5751, 0] } },
  { u: 0.6, age: RGB_START_AGE, phase: 'rgb', L: 2.67, R: 2.3, Teff: 4902, M: 0.998, Tc: 25e6, Xc: 0,
    layers: { a: [0.1, 0.035, 24e6, 0], b: [0.14, 0.045, 12e6, 1], rad: [0.34, 0.6, 2e6, 0], conv: [0.985, 2.298, 8000, 0], photo: [1, 2.3, 4902, 0] } },
  { u: 0.67, age: 12.05, phase: 'rgb', L: 49, R: 12, Teff: 4400, M: 0.98, Tc: 40e6, Xc: 0,
    layers: { a: [0.1, 0.03, 38e6, 0], b: [0.13, 0.035, 15e6, 1], rad: [0.2, 0.7, 2e6, 0], conv: [0.985, 11.99, 7000, 0], photo: [1, 12, 4400, 0] } },
  { u: 0.72, age: 12.17, phase: 'flash', L: 2730, R: 256, Teff: 2602, M: 0.668, Tc: 100e6, Xc: 0,
    layers: { a: [0.1, 0.025, 80e6, 0], b: [0.125, 0.03, 30e6, 1], rad: [0.16, 0.8, 2e6, 0], conv: [0.985, 255.8, 5000, 0], photo: [1, 256, 2602, 0] } },
  { u: 0.74, age: 12.172, phase: 'hb', L: 53.7, R: 11.2, Teff: 4667, M: 0.668, Tc: 120e6, Xc: 0,
    layers: { a: [0.1, 0.03, 90e6, 1], b: [0.15, 0.045, 40e6, 0], c: [0.18, 0.05, 20e6, 0.6], rad: [0.4, 2, 2e6, 0], conv: [0.985, 11.19, 7000, 0], photo: [1, 11.2, 4667, 0] } },
  { u: 0.84, age: 12.27, phase: 'agb', L: 90, R: 16, Teff: 4450, M: 0.66, Tc: 160e6, Xc: 0,
    layers: { a: [0.09, 0.02, 150e6, 0], b: [0.13, 0.026, 90e6, 1], c: [0.16, 0.03, 25e6, 0.5], rad: [0.2, 1, 2e6, 0], conv: [0.985, 15.98, 6000, 0], photo: [1, 16, 4450, 0] } },
  { u: 0.92, age: 12.3, phase: 'pn', L: 4170, R: 179, Teff: 3467, M: 0.544, Tc: 200e6, Xc: 0,
    layers: { a: [0.09, 0.018, 180e6, 0], b: [0.12, 0.022, 100e6, 0.8], c: [0.145, 0.025, 30e6, 0.8], rad: [0.17, 0.6, 2e6, 0], conv: [0.985, 178.9, 4500, 0], photo: [1, 179, 3467, 0] } },
  { u: 0.96, age: 12.3003, phase: 'wd', L: 3000, R: 0.15, Teff: 110000, M: 0.541, Tc: 100e6, Xc: 0,
    layers: { a: [0.8, 0.12, 90e6, 0], b: [0.93, 0.14, 30e6, 0.15], c: [1, 0.15, 110000, 0.1] } },
  { u: 1.0, age: 12.5, phase: 'wd', L: 0.02, R: 0.012, Teff: 20000, M: 0.541, Tc: 15e6, Xc: 0,
    layers: { a: [0.9, 0.0118, 14e6, 0], b: [0.97, 0.01195, 1e6, 0], c: [1, 0.012, 20000, 0] } },
];


export const PHASES = {
  ms: {
    name: 'Main sequence',
    set: 'ms',
    blurb: 'Hydrogen fuses into helium in the core. The Sun slowly brightens as helium ash builds up at the center.',
  },
  sg: {
    name: 'Subgiant',
    set: 'sg',
    blurb: 'The core has run out of hydrogen. Fusion moves outward into a shell around a helium core, and the Sun begins to swell and cool.',
  },
  rgb: {
    name: 'Red giant',
    set: 'rgb',
    blurb: 'A thin hydrogen shell burns around a shrinking helium core, and the outer layers balloon. Mercury and Venus are swallowed near the peak.',
  },
  flash: {
    name: 'Helium flash',
    set: 'flash',
    blurb: 'At about 100 million K the helium core ignites almost all at once. The star shrinks back to a tenth of its peak size within a few million years.',
  },
  hb: {
    name: 'Helium burning',
    set: 'hb',
    blurb: 'A quieter stretch of about 100 million years. Helium fuses into carbon and oxygen in the core while hydrogen still burns in a shell above it.',
  },
  agb: {
    name: 'Second red giant',
    set: 'agb',
    blurb: 'The core is now carbon and oxygen. Helium and hydrogen burn in two shells, the Sun swells again, and thermal pulses blow its outer layers away.',
  },
  pn: {
    name: 'Planetary nebula',
    set: 'agb',
    blurb: 'The envelope drifts off into space and the hot core is laid bare. Its ultraviolet light makes the cast-off gas glow for a few tens of thousands of years.',
  },
  wd: {
    name: 'White dwarf',
    set: 'wd',
    blurb: 'About half the Sun’s mass, packed into a ball the size of Earth. No fusion is left. It shines only by cooling, for trillions of years.',
  },
};

// Groups shown under the timeline. [label, start u, end u]

const TIMELINE_GROUPS = [
  ['Main sequence', 0, 0.5],
  ['Subgiant', 0.5, 0.6],
  ['Red giant', 0.6, 0.73],
  ['Helium burning', 0.73, 0.84],
  ['Second giant', 0.84, 0.92],
  ['White dwarf', 0.92, 1],
];


export const LAYER_SETS = {
  ms: {
    b: {
      name: 'Core', fuel: 'H', transport: 'Radiation',
      comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
      compNote: 'At the very center. Hydrogen here drops as it is fused.',
      text: 'Where the Sun’s power is made. Protons fuse into helium through the proton–proton chain, turning about 4 million tons of mass into energy every second. The gas is around 150 times denser than water.',
    },
    rad: rad('Energy travels outward as light, but the gas is so dense that each photon is absorbed and re-emitted countless times. The trip through this zone takes on the order of 100,000 years.'),
    conv: conv('Here the gas is cool enough to trap light, so heat is carried by motion instead. Hot gas rises, cools at the surface and sinks again, like a pot at a rolling boil.'),
    photo: photo('The visible surface, only about 500 km deep. Below it the Sun is opaque. The tops of the convection cells show here as granules the size of Texas.'),
  },
  sg: {
    a: {
      name: 'Helium core', transport: 'Conduction and radiation', comp: () => HE_CORE,
      text: 'Helium ash with no hydrogen left to burn and not yet hot enough to fuse itself. With no energy source it contracts under its own weight and heats up.',
    },
    b: {
      name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => H_SHELL,
      text: 'Fusion has moved off-center into a shell wrapped around the helium core. As the core contracts the shell gets hotter and burns faster, so the Sun grows brighter even though its core is spent.',
    },
    rad: rad('Still carries the shell’s energy outward as light, but it is thinning as convection reaches deeper into the star.'),
    conv: conv('As the surface cools the convective zone deepens, eating into the radiative zone below it.'),
    photo: photo('The surface is expanding and cooling, shifting the Sun’s color from yellow-white toward orange.'),
  },
  rgb: {
    a: {
      name: 'Degenerate helium core', transport: 'Conduction', comp: () => HE_CORE,
      text: 'A ball of helium only a few times the size of Earth, yet holding a quarter to nearly half the Sun’s mass. It is held up by electron degeneracy pressure rather than heat, and it keeps growing as the shell drops helium onto it.',
    },
    b: {
      name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => H_SHELL,
      text: 'A very thin shell burning through the CNO cycle. This sliver produces all of the red giant’s light, up to a few thousand times today’s Sun.',
    },
    rad: rad('A small radiative buffer between the burning shell and the huge convective envelope above.'),
    conv: conv('Almost the entire volume of the star is now one deep, slowly churning convective envelope. It dredges fusion products up to the surface, and it is so loosely held that the Sun loses about a third of its mass as wind.', DREDGED),
    photo: photo('A cool, bloated surface below 3,000 K at its peak. The red giant Sun is more than 250 times wider than today.'),
  },
  hb: {
    a: {
      name: 'Helium-burning core', fuel: 'He', transport: 'Convection',
      comp: () => [['Helium', 0.5], ['Carbon', 0.3], ['Oxygen', 0.18], ['Heavier elements', 0.02]],
      compNote: 'Roughly midway through this phase.',
      text: 'Three helium nuclei fuse into carbon (the triple-alpha process), and some carbon captures another to make oxygen. The burning is so sensitive to temperature that the core churns convectively.',
    },
    b: {
      name: 'Helium layer', transport: 'Radiation', comp: () => HE_CORE,
      text: 'Helium that is not hot enough to burn, sitting between the two fusion zones.',
    },
    c: {
      name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => H_SHELL,
      text: 'Hydrogen fusion continues in a shell, now supplying only part of the star’s light.',
    },
    rad: rad('Carries the energy of both fusion zones outward as light.'),
    conv: conv('A convective envelope much smaller than at the red giant peak, around ten times the size of today’s Sun.', DREDGED),
    photo: photo('An orange surface. From far away the Sun is now a red clump star.'),
  },
  agb: {
    a: {
      name: 'Carbon–oxygen core', transport: 'Conduction', comp: () => CO_CORE,
      text: 'The ash of helium burning. The Sun is not massive enough to ever ignite carbon, so this core is the future white dwarf.',
    },
    b: {
      name: 'Helium-burning shell', fuel: 'He', transport: 'Radiation', comp: () => HE_CORE,
      text: 'Helium burns in a shell around the core. It switches on in bursts called thermal pulses, roughly every 100,000 years.',
    },
    c: {
      name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => H_SHELL,
      text: 'Between pulses this shell provides most of the light, laying down fresh helium for the next pulse.',
    },
    rad: rad('A thin radiative layer above the two burning shells.'),
    conv: conv('A vast, loosely bound envelope. Each thermal pulse pushes more of it into space, and it is leaving the star for good.', DREDGED),
    photo: photo('A cool red surface, pulsing and shedding gas and dust in a dense wind.'),
  },
  wd: {
    a: {
      name: 'Carbon–oxygen interior', transport: 'Conduction', comp: () => CO_CORE,
      text: 'Nearly all of the white dwarf. Matter here is about a million times denser than water and held up by electron degeneracy pressure. Over billions of years it will slowly crystallize.',
    },
    b: {
      name: 'Helium layer', transport: 'Radiation', comp: () => [['Helium', 0.99], ['Others', 0.01]],
      text: 'A thin blanket of leftover helium, perhaps a hundredth of the star’s mass.',
    },
    c: {
      name: 'Hydrogen atmosphere', transport: 'Light escapes to space', comp: () => [['Hydrogen', 0.999], ['Others', 0.001]],
      text: 'A skin of nearly pure hydrogen. Gravity is so strong that heavier elements sink out of sight.',
    },
  },
};
LAYER_SETS.flash = {
  ...LAYER_SETS.rgb,
  a: {
    name: 'Helium core, igniting', fuel: 'He', transport: 'Conduction', comp: () => HE_CORE,
    text: 'Because the core is degenerate it cannot expand to cool itself, so helium fusion runs away. For a few seconds the core releases as much power as a whole galaxy, all of it absorbed inside the star.',
  },
};


export default makeStar({
  id: 'sun',
  group: 'In their prime',
  kind: 'Yellow dwarf',
  born: '1 Sun', // mass at birth
  origin: 'Formed 4.57 billion years ago from a collapsing cloud of gas and dust, along with the planets. It has used about half the hydrogen in its core and has changed very little since.',
  name: 'The Sun',
  short: 'the Sun',
  spectral: 'G2V',
  tagline: 'A yellow dwarf, 8 light-minutes away.',
  // Distance and apparent visual magnitude, for the compare page.
  distLy: 1.5813e-5, vmag: -26.74, // 1 AU; IAU nominal value
  isSun: true,
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: mass share (IAU/NASA), corona 1–3 MK, rotation about 25 days at the equator and 35 near the poles, solar neutrino flux 6.5e10 per cm² per second (Borexino 2014: 6.6 ± 0.7); the 2012 transit of Venus and the next in 2117 (NASA). A note may name a photograph (src/data/photos.js) as a third element.
  notable: [
    ['Venus in front of it', 'On 6 June 2012 Venus crossed the face of the Sun as a dark dot about a thirtieth of its width. Crossings come in pairs eight years apart, with more than a century between pairs: the next is in 2117.', 'sun'],
    ['Nearly all the mass', 'The Sun holds 99.86% of the Solar System’s mass. Jupiter has most of what is left.'],
    ['A hotter crown', 'The surface is 5,772 K, but the thin outer atmosphere, the corona, is 1 to 3 million K. Why it is so much hotter than the surface below it is still not fully explained.'],
    ['It does not turn as one', 'The equator spins once in about 25 days, the regions near the poles in about 34. The twisting winds up its magnetic field, which flips about every 11 years: the sunspot cycle.'],
    ['Ghost particles', 'Fusion in the core also makes neutrinos, which fly straight out. About 65 billion pass through every square centimeter of you each second, at night too, and almost none of them stop.'],
  ],
  keyframes: K,
  phases: PHASES,
  sets: LAYER_SETS,
  groups: TIMELINE_GROUPS,
  nowU: 0.22,
  shedU: 0.915,
  // Phases where the inner layers are far too small to draw at true scale.
  notToScale: ['rgb', 'flash', 'hb', 'agb', 'pn'],
  milestones: [
    { age: MS_END_AGE, before: 'Core hydrogen runs out in', after: 'Core hydrogen ran out' },
    { age: RGB_START_AGE, before: 'Becomes a red giant in', after: 'Became a red giant' },
  ],
});
