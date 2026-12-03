// Proxima Centauri: a red dwarf of 0.12 solar masses, convective all the way
// through. Present-day values follow Boyajian et al. (2012) and Kervella et
// al. (2017). Kervella, Thévenin & Lovis (2017, Table 1) give 0.1221 ± 0.0022
// Suns and a radius of 0.1542 ± 0.0045 (from the Mann et al. 2015 relation;
// interferometry gave 0.141 ± 0.007), so the 0.15 used here is within the
// error. Boyajian et al. include Proxima (GJ 551) in their temperature fit,
// but its own value was not read in the check of 2026-12-02; 2,990 K is
// within about 100 K of published values. The far future is rounded from Laughlin, Bodenheimer & Adams
// (1997), "The end of the main sequence".

import { makeStar } from './model.js';

const BLUE = 3800; // billion years
const END = 4200;

const mixed = (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]];
const HE_RICH = [['Helium', 0.93], ['Hydrogen', 0.05], ['Heavier elements', 0.02]];
const HE = [['Helium', 0.98], ['Heavier elements', 0.02]];

const K = [
  { u: 0, age: 0, phase: 'ms', L: 0.0015, R: 0.148, Teff: 2960, M: 0.122, Tc: 4.6e6, Xc: 0.71,
    layers: { b: [0.3, 0.045, 3e6, 1], conv: [0.975, 0.1478, 4500], photo: [1, 0.148, 2960] } },
  { u: 0.1, age: 4.85, phase: 'ms', L: 0.0016, R: 0.15, Teff: 2990, M: 0.122, Tc: 4.7e6, Xc: 0.709,
    layers: { b: [0.3, 0.045, 3e6, 1], conv: [0.975, 0.1498, 4500], photo: [1, 0.15, 2990] } },
  { u: 0.5, age: 2000, phase: 'ms', L: 0.004, R: 0.15, Teff: 3750, M: 0.122, Tc: 6e6, Xc: 0.36,
    layers: { b: [0.3, 0.045, 4e6, 1], conv: [0.975, 0.1498, 5500], photo: [1, 0.15, 3750] } },
  { u: 0.75, age: BLUE, phase: 'bd', L: 0.012, R: 0.14, Teff: 5100, M: 0.122, Tc: 9e6, Xc: 0.05,
    layers: { a: [0.22, 0.03, 8e6], b: [0.4, 0.055, 5e6, 1], rad: [0.975, 0.1398, 8000], photo: [1, 0.14, 5100] } },
  { u: 0.87, age: 4100, phase: 'bd', L: 0.02, R: 0.135, Teff: 5900, M: 0.122, Tc: 12e6, Xc: 0,
    layers: { a: [0.4, 0.05, 11e6], b: [0.52, 0.065, 6e6, 1], rad: [0.975, 0.1348, 9000], photo: [1, 0.135, 5900] } },
  { u: 0.93, age: END, phase: 'wd', L: 0.001, R: 0.02, Teff: 7260, M: 0.122, Tc: 5e6, Xc: 0,
    layers: { a: [0.95, 0.0198, 1e5], c: [1, 0.02, 7260] } },
  { u: 1, age: 6000, phase: 'wd', L: 1e-5, R: 0.018, Teff: 2420, M: 0.122, Tc: 1e6, Xc: 0,
    layers: { a: [0.95, 0.0178, 3e4], c: [1, 0.018, 2420] } },
];

export default makeStar({
  id: 'proxima',
  group: 'In their prime',
  kind: 'Red dwarf',
  born: '0.12 Suns', // mass at birth
  origin: 'Formed about 4.85 billion years ago, probably together with Alpha Centauri A and B, which it still orbits. Red dwarfs change so slowly that it is, in effect, still newborn.',
  name: 'Proxima Centauri',
  short: 'Proxima',
  spectral: 'M5.5V',
  tagline: 'The nearest star to the Sun, 4.2 light-years away in Centaurus. Too faint to see without a telescope.',
  // Distance from the Gaia parallax (768.07 mas); V magnitude from SIMBAD.
  distLy: 4.2465, vmag: 11.13,
  // “Worth knowing”, shown beside the star. Checked 2026-12-03: Innes 1915; MacGregor et al. (2021, ApJL 911, L25) for the 2019 flare; Proxima b (Anglada-Escudé et al. 2016) and d (Faria et al. 2022); orbit from Kervella et al. (2017), about 550,000 years, now near its farthest at 13,000 au (Akeson et al. 2021 give 511,000).
  notable: [
    ['The nearest star', 'Robert Innes found it in 1915. It is the nearest star to the Sun, yet far too faint to see without a telescope: magnitude 11.', 'proxima'],
    ['A violent flare', 'In May 2019 it grew 14,000 times brighter in ultraviolet light within a few seconds, a flare about 100 times more powerful than similar ones on the Sun.'],
    ['At least two planets', 'Proxima b, found in 2016, has at least Earth’s mass and orbits where water could be liquid, though flares may strip its air. Proxima d, found in 2022, has at least a quarter of Earth’s mass.'],
    ['A slow orbit', 'It circles Alpha Centauri A and B about once every half million years. It is near the far end of that orbit now, about 13,000 times the Earth–Sun distance from them.'],
    ['The commonest kind of star', 'About three in four stars in the Milky Way are red dwarfs like it. None of them has lived long enough to run out of fuel.'],
  ],
  keyframes: K,
  phases: {
    ms: {
      name: 'Main sequence', set: 'ms',
      blurb: 'A red dwarf sips its hydrogen. Because the whole star is stirred, it can burn nearly all of it, and will keep shining for about 4 trillion years, hundreds of times the current age of the universe.',
    },
    bd: {
      name: 'Blue dwarf', set: 'bd',
      blurb: 'With most of its hydrogen turned to helium the star becomes more transparent, stops convecting and grows hotter and bluer instead of swelling. It never becomes a red giant.',
    },
    wd: {
      name: 'Helium white dwarf', set: 'wd',
      blurb: 'Fusion ends. What is left is a ball of helium that simply cools and fades. The universe is not yet old enough to contain one of these made this way.',
    },
  },
  sets: {
    ms: {
      b: {
        name: 'Core', fuel: 'H', transport: 'Convection', comp: mixed,
        compNote: 'The whole star is one mixing bowl, so every layer has the same recipe.',
        text: 'Hydrogen fuses slowly here at under 5 million K, about a third of the temperature at the Sun’s center. There is no boundary around it: the gas that fuses is carried away and replaced by fresh fuel from above.',
      },
      conv: {
        name: 'Convective zone', transport: 'Convection', comp: mixed,
        text: 'In a red dwarf the convective zone reaches from the surface all the way to the center. There is no radiative zone at all. Helium ash is spread through the whole star instead of piling up in the core.',
      },
      photo: {
        name: 'Photosphere', transport: 'Light escapes to space', comp: mixed,
        text: 'A dim red surface near 3,000 K, cool enough for molecules such as titanium oxide and water vapor to form. Strong magnetic fields here drive frequent, violent flares.',
      },
    },
    bd: {
      a: {
        name: 'Helium core', transport: 'Radiation', comp: () => HE,
        text: 'The first part of the star to run out of hydrogen. For the first time in trillions of years the center is no longer being stirred.',
      },
      b: {
        name: 'Hydrogen-burning shell', fuel: 'H', transport: 'Radiation', comp: () => [['Helium', 0.85], ['Hydrogen', 0.13], ['Heavier elements', 0.02]],
        text: 'The last of the hydrogen burns in a shell that works its way outward through the star.',
      },
      rad: {
        name: 'Radiative zone', transport: 'Radiation', comp: () => HE_RICH,
        text: 'Helium-rich gas lets light through more easily than hydrogen does, so energy now leaves as light rather than by convection.',
      },
      photo: {
        name: 'Photosphere', transport: 'Light escapes to space', comp: () => HE_RICH,
        text: 'A surface as hot as today’s Sun, but on a star a seventh of its width.',
      },
    },
    wd: {
      a: {
        name: 'Helium interior', transport: 'Conduction', comp: () => HE,
        text: 'A cooling ball of helium, held up by electron degeneracy pressure. The star was never massive enough to fuse it.',
      },
      c: {
        name: 'Atmosphere', transport: 'Light escapes to space', comp: () => HE_RICH,
        text: 'A thin skin of gas over the degenerate interior.',
      },
    },
  },
  groups: [
    ['Main sequence', 0, 0.75],
    ['Blue dwarf', 0.75, 0.93],
    ['White dwarf', 0.93, 1],
  ],
  nowU: 0.1,
  milestones: [
    { age: BLUE, before: 'Turns into a blue dwarf in', after: 'Turned into a blue dwarf' },
    { age: END, before: 'Fusion ends in', after: 'Fusion ended' },
  ],
});
