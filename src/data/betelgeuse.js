// Betelgeuse: a red supergiant of roughly 18 solar masses that will end as a
// supernova. Present-day values follow Joyce et al. (2020): present mass 16.5
// to 19 Suns, initial mass 18 to 21, radius 764 Suns (+116/-62), distance 168
// pc (+27/-15), surface 3,600 K, early core helium burning. Checked against the
// paper on 2026-12-02. Its past and
// future are rounded from 18–20 solar-mass models (Woosley, Heger & Weaver
// 2002). Its true age and time to collapse are uncertain; "about 100,000
// years" is a representative figure.

import { makeStar, photo, rad, DREDGED, HE_CORE } from './model.js';

const RSG_START = 0.00803; // billion years
const TC = 0.009; // core collapse
const YEAR = 1e-9;

const HOT = [['Hydrogen', 0.7], ['Helium', 0.28], ['Heavier elements', 0.02]];
const ENV = { conv: [0.985, 859, 5000], photo: [1, 860, 3600] };
const late = { L: 112000, R: 860, Teff: 3600 };

const K = [
  { u: 0, age: 0, phase: 'ms', L: 34700, R: 5.7, Teff: 33000, M: 19, Tc: 34e6, Xc: 0.7,
    layers: { f: [0.3, 1.7, 25e6, 1], rad: [0.985, 5.69, 45000], photo: [1, 5.7, 33000] } },
  { u: 0.3, age: 0.008, phase: 'cross', L: 75000, R: 13.5, Teff: 26000, M: 18.5, Tc: 45e6, Xc: 0,
    layers: { e: [0.12, 0.6, 44e6], f: [0.2, 1, 30e6, 1], rad: [0.985, 13.48, 35000], photo: [1, 13.5, 26000] } },
  { u: 0.36, age: RSG_START, phase: 'rsg', L: 80000, R: 700, Teff: 3670, M: 18.3, Tc: 150e6,
    layers: { e: [0.1, 0.5, 100e6, 0.8], f: [0.15, 0.7, 30e6, 0.6], conv: [0.985, 699, 5000], photo: [1, 700, 3670] } },
  { u: 0.5, age: 0.0089, phase: 'rsg', L: 88300, R: 764, Teff: 3600, M: 17.5, Tc: 190e6,
    layers: { e: [0.1, 0.5, 120e6, 1], f: [0.15, 0.7, 30e6, 0.6], conv: [0.985, 763, 5000], photo: [1, 764, 3600] } },
  { u: 0.66, age: TC - 1000 * YEAR, phase: 'cburn', ...late, M: 15.5, Tc: 800e6,
    layers: { a: [0.08, 0.01, 6e8, 1], e: [0.14, 0.3, 1.2e8, 0.7], f: [0.19, 0.6, 3e7, 0.4], ...ENV } },
  { u: 0.76, age: TC - 2 * YEAR, phase: 'oburn', ...late, M: 15.4, Tc: 2e9,
    layers: { a: [0.07, 0.006, 1.6e9, 1], d: [0.12, 0.012, 8e8, 0.7], e: [0.17, 0.3, 1.5e8, 0.6], f: [0.22, 0.6, 3e7, 0.4], ...ENV } },
  { u: 0.84, age: TC - (5 / 365) * YEAR, phase: 'siburn', ...late, M: 15.4, Tc: 3.3e9,
    layers: { a: [0.04, 0.002, 3.2e9], b: [0.08, 0.004, 3e9, 1], c: [0.13, 0.008, 1.8e9, 0.7], d: [0.18, 0.012, 9e8, 0.6], e: [0.23, 0.3, 1.5e8, 0.6], f: [0.28, 0.6, 3e7, 0.4], ...ENV } },
  { u: 0.92, age: TC, phase: 'sn', ...late, M: 15.4, Tc: 8e9,
    layers: { a: [0.1, 0.004, 5e9], b: [0.15, 0.006, 3e9, 1], c: [0.2, 0.009, 2e9, 0.8], d: [0.25, 0.013, 1e9, 0.7], e: [0.3, 0.3, 1.5e8, 0.6], f: [0.35, 0.6, 3e7, 0.4], ...ENV } },
  { u: 0.935, age: TC + 0.1 * YEAR, phase: 'remnant', L: 0.26, R: 1.7e-5, Teff: 1e6, M: 1.5, Tc: 1e10,
    layers: { a: [1, 1.7e-5, 1e6] } },
  { u: 1, age: TC + 1000 * YEAR, phase: 'ns', L: 0.26, R: 1.7e-5, Teff: 1e6, M: 1.5, Tc: 5e8,
    layers: { a: [1, 1.7e-5, 1e6] } },
];

const envelope = {
  conv: {
    name: 'Convective envelope', transport: 'Convection', comp: () => DREDGED,
    text: 'Nearly all of the star’s volume and about half its mass: a thin, slowly boiling atmosphere of hydrogen and helium big enough to reach past the orbit of Mars, and by some measures Jupiter. A handful of giant convection cells cover the whole surface, which is why Betelgeuse flickers and dims.',
  },
  photo: photo('A cool, ragged red surface with no sharp edge. Gas and dust stream away from it in a heavy wind.', DREDGED),
};
export const heShell = {
  name: 'Helium-burning shell', fuel: 'He', transport: 'Radiation', comp: () => HE_CORE,
  text: 'Helium keeps fusing into carbon and oxygen in a shell around the heavier layers below.',
};
export const hShell = {
  name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => [['Hydrogen', 0.35], ['Helium', 0.63], ['Heavier elements', 0.02]],
  text: 'Hydrogen still fuses into helium at the base of the envelope.',
};
export const cShell = {
  name: 'Carbon-burning shell', fuel: 'C', transport: 'Convection', comp: () => [['Oxygen', 0.6], ['Neon', 0.25], ['Carbon', 0.1], ['Magnesium', 0.05]],
  text: 'Carbon nuclei fuse into neon, sodium and magnesium. From here inward almost all the energy escapes as neutrinos rather than light, which is why each stage burns out faster than the last.',
};
export const oShell = {
  name: 'Neon and oxygen-burning shell', fuel: 'O', transport: 'Convection', comp: () => [['Oxygen', 0.55], ['Silicon', 0.25], ['Sulfur', 0.1], ['Neon', 0.1]],
  text: 'Neon breaks apart and oxygen fuses into silicon and sulfur at around 2 billion K.',
};

export const onion = {
  a: {
    name: 'Iron core', transport: 'Conduction', comp: () => [['Iron', 0.85], ['Nickel', 0.1], ['Others', 0.05]],
    text: 'The end of the line. Fusing iron takes energy instead of releasing it, so nothing can hold this core up once it grows past about 1.4 solar masses. It is about the size of Earth and it collapses in under a second.',
  },
  b: {
    name: 'Silicon-burning shell', fuel: 'Si', transport: 'Convection', comp: () => [['Silicon', 0.5], ['Sulfur', 0.3], ['Iron', 0.15], ['Others', 0.05]],
    text: 'Silicon is rebuilt into iron and nickel at over 3 billion K. This stage lasts only days.',
  },
  c: oShell,
  d: cShell,
  e: heShell,
  f: hShell,
  ...envelope,
};

export default makeStar({
  id: 'betelgeuse',
  group: 'Late in life',
  kind: 'Red supergiant',
  born: 'about 19 Suns', // mass at birth
  origin: 'Born about 9 million years ago as a hot blue star of nearly 20 Suns. It used up its core hydrogen in 8 million years and swelled into a red supergiant less than a million years ago.',
  name: 'Betelgeuse',
  short: 'Betelgeuse',
  spectral: 'M1–2 Ia',
  tagline: 'The red shoulder of Orion, about 550 light-years away.',
  // Distance from Joyce et al. (2020), 168 pc. V wanders between about 0.0 and 1.6; 0.5 is typical.
  distLy: 548, vmag: 0.5,
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: the Great Dimming (Montargès et al. 2021, Nature 594, 365); Michelson & Pease (1921, ApJ 53, 249), measured December 1920; the companion (Howell et al. 2025, ApJL, “probable”; Hubble's detection of its wake, about 2,100-day orbit).
  notable: [
    ['The Great Dimming', 'Over the winter of 2019 to 2020 it lost about two-thirds of its light, and some wondered if it was about to explode. It had thrown off a burst of gas that cooled into a cloud of dust in front of it.', 'betelgeuse'],
    ['The first star measured', 'In December 1920, Albert Michelson and Francis Pease measured its width with a 20-foot interferometer on the Mount Wilson telescope: the first star other than the Sun whose size was measured.'],
    ['A probable companion', 'In 2025 a faint star was seen right beside it, on an orbit of about six years, and given the name Siwarha. The detection is called probable; the next good chance to confirm it is late 2027.'],
  ],
  keyframes: K,
  phases: {
    ms: {
      name: 'Main sequence', set: 'ms',
      blurb: 'Betelgeuse began as a hot blue star of nearly 20 solar masses, tens of thousands of times brighter than the Sun. It used up its core hydrogen in only 8 million years.',
    },
    cross: {
      name: 'Leaving the main sequence', set: 'cross',
      blurb: 'With the core out of hydrogen, the star swells from a dozen times the Sun’s width to several hundred in a few tens of thousands of years.',
    },
    rsg: {
      name: 'Red supergiant', set: 'rsg',
      blurb: 'Helium fuses in the core beneath an envelope wide enough to swallow the orbit of Mars. This is Betelgeuse as we see it now.',
    },
    cburn: {
      name: 'Carbon burning', set: 'cburn',
      blurb: 'The core runs out of helium, contracts and ignites carbon. From outside nothing appears to change: the envelope cannot react this fast.',
    },
    oburn: {
      name: 'Neon and oxygen burning', set: 'oburn',
      blurb: 'Each new fuel burns hotter and lasts a shorter time. Carbon lasted centuries. Neon and oxygen last a couple of years.',
    },
    siburn: {
      name: 'Silicon burning', set: 'onion',
      blurb: 'The last few days. Silicon turns to iron, and the star now has a layered, onion-like core with a different fuel burning in every shell.',
    },
    sn: {
      name: 'Supernova', set: 'collapse',
      blurb: 'The iron core gives way and falls in on itself at a quarter of the speed of light. In under a second it is a neutron star, and everything above it is about to be thrown off.',
    },
    remnant: {
      name: 'Supernova', set: 'ns',
      blurb: 'The iron core collapses into a neutron star in under a second, and the rebound blows the rest of the star apart. For months it would shine about as brightly as a half Moon, easily seen in daylight.',
    },
    ns: {
      name: 'Neutron star', set: 'ns',
      blurb: 'What remains: about one and a half solar masses squeezed into a ball roughly 24 km across, wrapped in an expanding cloud of freshly made elements.',
    },
  },
  sets: {
    ms: {
      f: {
        name: 'Convective core', fuel: 'H', transport: 'Convection',
        comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
        compNote: 'The core is stirred, so it is the same mix all the way through.',
        text: 'A huge, violently convecting core burning hydrogen through the CNO cycle. It holds about a third of the star’s mass and gets through its fuel a thousand times faster than the Sun does.',
      },
      rad: rad('Energy flows outward as light through a calm envelope. As in Sirius, this is the reverse of the Sun: convection inside, radiation outside.', HOT),
      photo: photo('A blue surface above 30,000 K, shining mostly in ultraviolet and blowing a fast wind.', HOT),
    },
    cross: {
      e: {
        name: 'Helium core', transport: 'Radiation', comp: () => HE_CORE,
        text: 'Out of hydrogen and contracting. In a star this heavy the core reaches helium-burning temperatures quickly, with no long wait.',
      },
      f: hShell,
      rad: rad('The envelope is expanding and cooling fast. Convection is about to take it over from the top down.', HOT),
      conv: envelope.conv,
      photo: photo('The surface cools from blue through white and yellow to red as the star swells.', HOT),
    },
    rsg: {
      e: {
        name: 'Helium-burning core', fuel: 'He', transport: 'Convection',
        comp: () => [['Helium', 0.4], ['Carbon', 0.3], ['Oxygen', 0.28], ['Heavier elements', 0.02]],
        text: 'Helium fuses into carbon and oxygen at well over 100 million K. The whole core is smaller than the Sun, buried inside a star hundreds of times wider.',
      },
      f: hShell,
      ...envelope,
    },
    cburn: {
      a: {
        name: 'Carbon-burning core', fuel: 'C', transport: 'Convection', comp: () => [['Oxygen', 0.55], ['Neon', 0.25], ['Carbon', 0.12], ['Magnesium', 0.08]],
        text: 'At about 800 million K carbon nuclei fuse into neon and magnesium. This fuel lasts only around a thousand years.',
      },
      e: heShell,
      f: hShell,
      ...envelope,
    },
    oburn: {
      a: {
        name: 'Neon and oxygen-burning core', fuel: 'O', transport: 'Convection', comp: () => [['Oxygen', 0.5], ['Silicon', 0.3], ['Sulfur', 0.12], ['Neon', 0.08]],
        text: 'Neon breaks apart and oxygen fuses into silicon and sulfur at around 2 billion K. The core is now losing energy as neutrinos far faster than the surface loses it as light.',
      },
      d: cShell,
      e: heShell,
      f: hShell,
      ...envelope,
    },
    onion,
    collapse: {
      ...onion,
      a: {
        name: 'Collapsing core', transport: 'Conduction', comp: () => [['Neutrons', 0.6], ['Iron', 0.3], ['Others', 0.1]],
        text: 'Too heavy to hold itself up, the iron core is crushed until its electrons and protons merge into neutrons. The collapse stops only when the core is as dense as an atomic nucleus, and the rebound sends a shock wave out through the star.',
      },
    },
    ns: {
      a: {
        name: 'Neutron star', transport: 'Conduction', comp: () => [['Neutrons', 0.9], ['Protons, electrons and others', 0.1]],
        text: 'Matter crushed until electrons and protons merge into neutrons. A teaspoon of it would weigh billions of tons. It is born at billions of degrees and cools to about a million within a few centuries.',
      },
    },
  },
  groups: [
    ['Main sequence', 0, 0.3],
    ['Red supergiant', 0.3, 0.66],
    ['Carbon', 0.66, 0.76],
    ['Oxygen', 0.76, 0.84],
    ['Silicon', 0.84, 0.92],
    ['Supernova', 0.92, 1],
  ],
  nowU: 0.5,
  shedU: 0.92,
  supernova: true,
  notToScale: ['rsg', 'cburn', 'oburn', 'siburn', 'sn', 'remnant', 'ns'],
  milestones: [
    { age: RSG_START, before: 'Becomes a red supergiant in', after: 'Became a red supergiant' },
    { age: TC, before: 'Core collapses in about', after: 'Exploded as a supernova' },
  ],
});
