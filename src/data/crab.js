// The Crab Pulsar (PSR B0531+21): the neutron star left by the supernova of
// 1054. Spin period 33 ms; spin-down power about 4.6e38 erg/s (Lyne et al.
// 2015; their Table 2 gives a frequency derivative of -3.775e-10 Hz/s, so the
// period lengthens by about 36 ns a day, not the 38 often quoted). Surface
// magnetic field about 3.8e12 gauss from the usual spin-down formula, against
// roughly 0.5 gauss at Earth's surface. Its surface temperature is only an
// upper limit, of roughly 2 to 3 million K depending on the atmosphere assumed
// (Weisskopf et al. 2011, "Chandra phase-resolved X-ray spectroscopy of the
// Crab pulsar II"). The star that exploded is thought to
// have had 8 to 11 solar masses; its life here is rounded from 10 solar-mass
// models. The interior follows the standard textbook picture of a neutron
// star, and the inner core is genuinely unknown.

import { makeStar, photo, DREDGED, HE_CORE } from './model.js';
import { onion, hShell } from './betelgeuse.js';

const TC = 0.022; // billion years from birth to the supernova
const YEAR = 1e-9;
export const SINCE = 972; // years since 1054
const KM = 1 / 695700;
const HOT = [['Hydrogen', 0.7], ['Helium', 0.28], ['Heavier elements', 0.02]];
const giant = { L: 30600, R: 450, Teff: 3600 };
const ENV = { conv: [0.985, 449, 5000], photo: [1, 450, 3600] };
// Display radius, true outer radius in km, temperature at its outer edge.
const pulsar = (Tin, Ts) => ({
  a: [0.4, 5 * KM, Tin * 0.98], b: [0.8, 10.8 * KM, Tin * 0.9], c: [0.92, 11.6 * KM, Tin * 0.3], d: [0.985, 11.99 * KM, Ts * 3], e: [1, 12 * KM, Ts],
});

const K = [
  { u: 0, age: 0, phase: 'ms', L: 5350, R: 3.9, Teff: 25000, M: 10, Tc: 31e6, Xc: 0.7,
    layers: { f: [0.3, 1.1, 22e6, 1], rad: [0.985, 3.89, 35000], photo: [1, 3.9, 25000] } },
  { u: 0.25, age: 0.0195, phase: 'ms', L: 13500, R: 8, Teff: 22000, M: 9.9, Tc: 40e6, Xc: 0.02,
    layers: { f: [0.24, 1.3, 28e6, 1], rad: [0.985, 7.98, 32000], photo: [1, 8, 22000] } },
  { u: 0.32, age: 0.0197, phase: 'rsg', L: 20700, R: 350, Teff: 3700, M: 9.8, Tc: 150e6,
    layers: { e: [0.1, 0.4, 100e6, 0.8], f: [0.15, 0.6, 30e6, 0.6], conv: [0.985, 349, 5000], photo: [1, 350, 3700] } },
  { u: 0.5, age: 0.0215, phase: 'rsg', ...giant, M: 9.5, Tc: 200e6,
    layers: { e: [0.1, 0.4, 130e6, 1], f: [0.15, 0.6, 30e6, 0.6], ...ENV } },
  { u: 0.68, age: TC - (5 / 365) * YEAR, phase: 'final', ...giant, M: 9.3, Tc: 3.3e9,
    layers: { a: [0.04, 0.002, 3.2e9], b: [0.08, 0.004, 3e9, 1], c: [0.13, 0.008, 1.8e9, 0.7], d: [0.18, 0.012, 9e8, 0.6], e: [0.23, 0.3, 1.5e8, 0.6], f: [0.28, 0.5, 3e7, 0.4], ...ENV } },
  { u: 0.78, age: TC, phase: 'sn', ...giant, M: 9.3, Tc: 8e9,
    layers: { a: [0.1, 0.004, 5e9], b: [0.15, 0.006, 3e9, 1], c: [0.2, 0.009, 2e9, 0.8], d: [0.25, 0.013, 1e9, 0.7], e: [0.3, 0.3, 1.5e8, 0.6], f: [0.35, 0.5, 3e7, 0.4], ...ENV } },
  { u: 0.8, age: TC + 0.1 * YEAR, phase: 'young', L: 2300, R: 12 * KM, Teff: 1e7, M: 1.4, Tc: 1e10,
    layers: pulsar(1e10, 1e7) },
  { u: 0.86, age: TC + SINCE * YEAR, phase: 'psr', L: 1.5, R: 12 * KM, Teff: 1.6e6, M: 1.4, Tc: 3e8,
    layers: pulsar(3e8, 1.6e6) },
  { u: 0.94, age: TC + 1e5 * YEAR, phase: 'psr', L: 0.03, R: 12 * KM, Teff: 6e5, M: 1.4, Tc: 8e7,
    layers: pulsar(8e7, 6e5) },
  { u: 1, age: TC + 1e7 * YEAR, phase: 'old', L: 2.3e-5, R: 12 * KM, Teff: 1e5, M: 1.4, Tc: 1e6,
    layers: pulsar(1e6, 1e5) },
];

const envelope = {
  conv: { name: 'Convective envelope', transport: 'Convection', comp: () => DREDGED,
    text: 'Nearly all of the star’s volume: a thin, slowly boiling atmosphere of hydrogen and helium hundreds of times wider than the Sun.' },
  photo: photo('A cool red surface with no sharp edge, losing gas in a heavy wind.', DREDGED),
};
const neutronStar = {
  a: { name: 'Inner core', transport: 'Conduction', comp: () => [['Unknown', 1]],
    text: 'Nobody knows what is here. The density is several times that of an atomic nucleus, beyond anything a laboratory can make. It may be more neutrons, exotic particles, or a soup of free quarks. Measuring neutron star sizes is how physicists are trying to find out.' },
  b: { name: 'Outer core', transport: 'Conduction', comp: () => [['Neutrons', 0.9], ['Protons', 0.05], ['Electrons', 0.05]],
    text: 'A fluid that is about nine-tenths neutrons. They form a superfluid, which flows with no friction at all, and the few protons form a superconductor. This is what holds the star up: neutron degeneracy pressure, helped by the nuclear force.' },
  c: { name: 'Inner crust', transport: 'Conduction', comp: () => [['Free neutrons', 0.7], ['Neutron-rich nuclei', 0.25], ['Electrons', 0.05]],
    text: 'A lattice of bloated, neutron-heavy nuclei soaked in neutrons that have dripped out of them. At the bottom the nuclei merge into sheets and tubes that physicists call nuclear pasta, thought to be the strongest material in the universe.' },
  d: { name: 'Outer crust', transport: 'Conduction', comp: () => [['Iron and heavier nuclei', 0.95], ['Electrons', 0.05]],
    text: 'A solid shell of iron nuclei a few hundred meters thick, ten billion times stronger than steel. When it cracks under the strain of the slowing spin, the pulsar’s rhythm jumps: a glitch.' },
  e: { name: 'Atmosphere', transport: 'Light escapes to space', comp: () => [['Hydrogen and helium', 0.9], ['Heavier elements', 0.1]],
    text: 'A layer of hot gas a few centimeters deep, flattened by gravity 200 billion times Earth’s. The magnetic field here is about ten trillion times Earth’s, and it channels particles into the two beams that sweep past us 30 times a second.' },
};

export default makeStar({
  id: 'crab',
  name: 'The Crab Pulsar',
  short: 'the Crab Pulsar',
  spectral: 'pulsar',
  group: 'Remnants',
  kind: 'Neutron star',
  born: 'about 10 Suns', // mass at birth
  tagline: 'A neutron star spinning 30 times a second at the heart of the Crab Nebula, 6,500 light-years away in Taurus.',
  // Distance about 2 kpc, uncertain by a quarter (Gaia's parallax suggests nearer 1.9 kpc). V magnitude of the pulsar itself, about 16.5.
  distLy: 6500, vmag: 16.5,
  origin: 'A star of about 10 Suns lived for 22 million years, became a red supergiant and collapsed. Its light reached Earth on 4 July 1054, when Chinese astronomers recorded a “guest star” bright enough to see in daylight for 23 days. The Crab Nebula is the wreckage, still expanding at 1,500 km a second.',
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: Messier 1758 (M1); optical pulses found by Cocke, Disney & Taylor at Steward Observatory, January 1969 (Nature 221, 525); typical pulsar periods and ages from the ATNF catalog's spread.
  notable: [
    ['Messier’s first', 'Charles Messier noted the nebula in 1758 while hunting a comet. It became number 1 in his list of fuzzy things that are not comets: M1.', 'crab'],
    ['Seen flashing in 1969', 'It was the first pulsar seen flashing in visible light, 30 times a second, by astronomers at Steward Observatory in Arizona in January 1969. That settled that pulsars are spinning neutron stars.'],
    ['Young and fast', 'At under a thousand years old it is one of the youngest pulsars known. Most of the thousands known are millions of years old and spin about once a second.'],
  ],
  keyframes: K,
  phases: {
    ms: { name: 'Main sequence', set: 'ms',
      blurb: 'A blue class B star thousands of times brighter than the Sun, with about 20 million years of hydrogen to burn.' },
    rsg: { name: 'Red supergiant', set: 'rsg',
      blurb: 'Helium fuses in the core beneath an envelope hundreds of times the Sun’s width.' },
    final: { name: 'Last fuels', set: 'final',
      blurb: 'Carbon, neon, oxygen and silicon burn in quick succession, leaving an onion of shells around an iron core.' },
    sn: { name: 'Supernova of 1054', set: 'collapse',
      blurb: 'The iron core collapses into a ball of neutrons in under a second and the rest of the star is blown away.' },
    young: { name: 'Newborn neutron star', set: 'ns',
      blurb: 'Born at tens of billions of degrees and spinning perhaps 50 times a second: the core kept its spin as it shrank from thousands of kilometers across to about 24, like a skater pulling in their arms. It cools by pouring out neutrinos.' },
    psr: { name: 'Pulsar', set: 'ns',
      blurb: 'It is not shining by heat. Its power comes from its spin, which is slowing by about 36 billionths of a second every day. That lost energy, about 100,000 times the Sun’s output, is what keeps the whole Crab Nebula glowing.' },
    old: { name: 'Old neutron star', set: 'ns',
      blurb: 'After ten million years the spin has slowed to once every few seconds, the nebula has long since dispersed, and the star is fading from view. Within a few tens of millions of years it will be spinning too slowly to power its beams at all.' },
  },
  sets: {
    ms: {
      f: { name: 'Convective core', fuel: 'H', transport: 'Convection',
        comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
        compNote: 'The core is stirred, so it is the same mix all the way through.',
        text: 'A convecting core burning hydrogen through the CNO cycle.' },
      rad: { name: 'Radiative zone', transport: 'Radiation', comp: () => HOT, text: 'Energy flows outward as light through a calm envelope.' },
      photo: photo('A blue surface near 25,000 K.', HOT),
    },
    rsg: {
      e: { name: 'Helium-burning core', fuel: 'He', transport: 'Convection',
        comp: () => [['Helium', 0.4], ['Carbon', 0.3], ['Oxygen', 0.28], ['Heavier elements', 0.02]],
        text: 'Helium fuses into carbon and oxygen. The whole core is smaller than the Sun.' },
      f: hShell,
      ...envelope,
    },
    final: { ...onion, ...envelope },
    collapse: {
      ...onion, ...envelope,
      a: { name: 'Collapsing core', transport: 'Conduction', comp: () => [['Neutrons', 0.6], ['Iron', 0.3], ['Others', 0.1]],
        text: 'The iron core is crushed until its electrons and protons merge into neutrons. The collapse stops when it is as dense as an atomic nucleus, and the rebound sends a shock out through the star.' },
    },
    ns: neutronStar,
  },
  groups: [
    ['Main sequence', 0, 0.3],
    ['Red supergiant', 0.3, 0.66],
    ['Last fuels', 0.66, 0.78],
    ['Supernova', 0.78, 0.82],
    ['Pulsar', 0.82, 1],
  ],
  nowU: 0.86,
  shedU: 0.78,
  shedEndU: 0.92,
  supernova: true,
  beamsU: [0.81, 1.03], // still on at the end of the timeline, ten million years on
  notToScale: ['rsg', 'final', 'sn', 'young', 'psr', 'old'],
  milestones: [
    { age: TC, before: 'Explodes in about', after: 'Exploded as a supernova' },
    { age: TC + 2e7 * YEAR, before: 'Beams switch off in roughly', after: 'Beams switched off' },
  ],
});
