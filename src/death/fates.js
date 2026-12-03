// How a single star ends, by the mass it is born with. Boundaries are for
// stars with the Sun's composition and are approximate: published values for
// the white dwarf / supernova boundary run from about 7 to 11 solar masses,
// and the neutron star / black hole boundary from about 18 to 25, with
// evidence that the two outcomes interleave above that.
//
// Remnant masses: Kalirai et al. (2008) initial–final mass relation for white
// dwarfs. Neutron star and black hole masses are representative, not
// predictions.
//
// Lifetimes come from ../data/lifetimes.js (Ekström et al. 2012 and, for red
// dwarfs, Laughlin et al. 1997), shared with the life map and the clusters page.

import { hydrogenLife, lifeDigits } from '../data/lifetimes.js';
import { whiteDwarfRadiusKm, horizonKm } from '../data/remnants.js';

export const M_LO = 0.08;
export const M_HI = 120;

export const FATES = [
  {
    id: 'fade', lo: 0.08, hi: 0.5, color: '#e0603c',
    title: 'It fades out quietly',
    mapName: 'Fades to a helium white dwarf',
    remnant: 'Helium white dwarf', zone: 'wd',
    acts: [
      { name: 'Burning to the last drop', when: 'tens of billions to trillions of years',
        text: 'A red dwarf is stirred all the way through, so it can burn nearly all of its hydrogen. As helium builds up it grows hotter and bluer instead of swelling up.' },
      { name: 'Fusion stops', when: 'a slow contraction over billions of years',
        text: 'When the hydrogen is gone there is nothing left to light. The core never gets near the 100 million K needed to fuse helium, so the star simply shrinks.' },
      { name: 'Helium white dwarf', when: 'cooling forever',
        text: 'What is left is a ball of helium not much bigger than Earth, held up by electron degeneracy pressure: electrons refusing to be packed any closer. No explosion, no nebula.' },
    ],
    facts: [
      '<b>None has ever died.</b> These stars burn hydrogen for about 70 billion years at half the Sun’s mass and about 10 trillion at the smallest, and the universe is 13.8 billion years old.',
      'About <b>three in four stars</b> in the Milky Way are red dwarfs, so this is the commonest fate, even though it has not happened yet.',
      'Stars between about 0.25 and 0.5 Suns do swell into small red giants first, but still cannot ignite helium.',
      'The helium white dwarfs seen today were made a different way: a companion star stripped them before they could finish.',
    ],
    examples: [{ name: 'Proxima Centauri', star: 'proxima', u: 0.8 }],
  },
  {
    id: 'pn', lo: 0.5, hi: 8, color: '#f0a050',
    title: 'It sheds its outer layers and leaves a white dwarf',
    mapName: 'Planetary nebula, white dwarf',
    remnant: 'Carbon–oxygen white dwarf', zone: 'wd',
    acts: [
      { name: 'Red giant, twice', when: 'about a billion years for a star like the Sun',
        text: 'With the core out of hydrogen the star swells into a red giant, ignites helium, then swells a second time around a core of carbon and oxygen that it is not heavy enough to burn.' },
      { name: 'Planetary nebula', when: 'visible for only about 10,000 to 20,000 years',
        text: 'Pulses and a dense wind lift the outer layers away. The bare core, hotter than 100,000 K, floods the drifting gas with ultraviolet light and makes it glow.' },
      { name: 'Carbon–oxygen white dwarf', when: 'cooling for trillions of years',
        text: 'The core is left on its own: about the size of Earth, with no fusion, shining only because it is still hot. It will fade to a cold black dwarf. None exists yet.' },
    ],
    facts: [
      'About <b>97% of all stars</b>, including the Sun, will end as white dwarfs.',
      'The Sun’s core runs out of hydrogen when it is about <b>8.5 billion years</b> old. It then burns hydrogen in a shell around the core and changes little until about 10 billion, the figure usually given for its life.',
      '<b>Planetary nebulae</b> have nothing to do with planets. William Herschel named them in the 1780s because they looked like planets’ disks in his telescope.',
      'The colors are real: blue-green from oxygen, red from hydrogen and nitrogen.',
      'A teaspoon of white dwarf would weigh about 5 tons.',
      'No white dwarf can be heavier than 1.4 Suns, the <b>Chandrasekhar limit</b>. One pushed toward it by a companion star explodes as a <a href="typeia"><b>Type Ia supernova</b></a>, a different event from the supernovae further up this scale.',
    ],
    examples: [{ name: 'the Sun', star: 'sun', u: 0.9 }, { name: 'Sirius B', star: 'siriusb', u: 0.55 }],
  },
  {
    id: 'edge', lo: 8, hi: 10, color: '#ff8a5a',
    title: 'It ends on the borderline',
    mapName: 'Borderline',
    remnant: 'Oxygen–neon white dwarf', zone: 'wd',
    acts: [
      { name: 'A giant with a neon core', when: 'a few hundred thousand years',
        text: 'These stars are just heavy enough to fuse carbon into oxygen, neon and magnesium, and not heavy enough to go any further.' },
      { name: 'Planetary nebula, usually', when: 'a few thousand years',
        text: 'Most shed their envelopes as lighter stars do. In some, the core is squeezed until its electrons are forced into atomic nuclei. That removes its support and it collapses: an electron-capture supernova, leaving a neutron star.' },
      { name: 'Oxygen–neon white dwarf', when: 'cooling for trillions of years',
        text: 'The heaviest white dwarfs there are, close to the 1.4-Sun limit. They are also the smallest: the more massive a white dwarf, the tighter gravity squeezes it.' },
    ],
    facts: [
      'This is the least certain part of the scale. Estimates of where white dwarfs stop and supernovae start run from about <b>7 to 11 Suns</b>.',
      'The supernova of 1054 that made the Crab Nebula may have been an electron-capture supernova.',
      'A white dwarf of 1.3 Suns is under half the width of one of 0.6 Suns.',
    ],
    examples: [],
  },
  {
    id: 'sn', lo: 10, hi: 25, color: '#ff5d4a',
    title: 'It explodes and leaves a neutron star',
    mapName: 'Supernova, neutron star',
    remnant: 'Neutron star', zone: 'ns',
    acts: [
      { name: 'Red supergiant with an onion core', when: 'the last fuel, silicon, lasts about a day',
        text: 'The star fuses heavier and heavier elements in nested shells until the core is iron. Fusing iron uses up energy instead of releasing it, so nothing can hold the core up.' },
      { name: 'Core-collapse supernova', when: 'the core collapses in under a second',
        text: 'The iron core falls inward at a quarter of the speed of light and is crushed into neutrons. The layers above rebound, and a flood of neutrinos drives a shock wave that tears the star apart. For weeks it can rival its whole galaxy.' },
      { name: 'Neutron star', when: 'the remnant glows for tens of thousands of years',
        text: 'More mass than the Sun in a ball about 24 km across, often spinning many times a second and sweeping beams of radiation past us as a pulsar. Around it, a spreading cloud rich in oxygen, silicon and iron.' },
    ],
    facts: [
      'This is a <b>Type II supernova</b>: its spectrum shows hydrogen, because the star still had its envelope.',
      'About <b>99% of the energy</b> leaves as neutrinos, not light. Two dozen were caught from Supernova 1987A, hours before the light arrived.',
      'Most of the oxygen you breathe was made inside stars like this and thrown out by these explosions.',
      'A teaspoon of neutron star would weigh billions of tons. The Crab Pulsar spins 30 times a second.',
    ],
    examples: [{ name: 'Betelgeuse', star: 'betelgeuse', u: 0.9 }, { name: 'the Crab Pulsar', star: 'crab', u: 0.76 }],
  },
  {
    id: 'bh', lo: 25, hi: 120, color: '#8db4ff',
    title: 'It collapses into a black hole',
    mapName: 'Black hole',
    remnant: 'Black hole', zone: 'bh',
    acts: [
      { name: 'Brilliant and brief', when: 'a life of only a few million years',
        text: 'The heaviest stars burn hundreds of thousands of times brighter than the Sun and blow much of themselves away in fierce winds.',
        // t is how far up this mass range the star is; above about 40 Suns it never turns red.
        steps: (t) => (t > 0.3 ? [
          { until: 0.35, name: 'Blue supergiant',
            text: 'Out of core hydrogen after only a few million years, and hundreds of thousands of times brighter than the Sun. A star this heavy is too luminous to hold on to a cool, swollen envelope, so it never becomes a red supergiant.' },
          { until: 0.75, name: 'Luminous blue variable',
            text: 'The star is so bright that its own light nearly blows it apart. It throws off whole shells of gas in eruptions that can be mistaken for supernovae. Eta Carinae is in this stage now.' },
          { until: 2, name: 'Wolf–Rayet star',
            text: 'With its hydrogen envelope gone, what is left is the bare helium core: small, above 50,000 K, and losing mass in a wind of thousands of kilometers per second. A few hundred thousand years remain.' },
        ] : [
          { until: 0.55, name: 'Red supergiant',
            text: 'Like Betelgeuse, but heavier: helium burns in the core beneath a vast, cool envelope, which the star is losing in a dense wind.' },
          { until: 2, name: 'Wolf–Rayet star',
            text: 'The wind strips the envelope away entirely. What is left is the bare helium core: small, blue, above 50,000 K, and still shedding mass at thousands of kilometers per second.' },
        ]) },
      { name: 'Collapse', when: 'under a second',
        text: 'The iron core collapses as before, but it is too heavy for neutrons to hold up. Either a supernova begins and much of it falls back in, or the star collapses with barely a flash: a failed supernova.' },
      { name: 'Black hole', when: 'effectively forever',
        text: 'Gravity wins completely. Inside the event horizon, a few tens of kilometers across, nothing can get out, including light. It shows itself only through gas glowing as it falls in, or through gravitational waves when two of them merge.' },
    ],
    facts: [
      'A collapsed core heavier than about <b>2.2 to 2.5 Suns</b> cannot be a neutron star. The exact limit is not known, because no one knows what neutron-star matter becomes at its highest densities. See <a href="remnants?m=2.2&k=ns">what holds a remnant up</a>.',
      'The line between neutron stars and black holes is not clean. Models suggest the two outcomes are interleaved between about 18 and 25 Suns and beyond.',
      'Above about 40 Suns a star is too luminous ever to become a red supergiant: the <b>Humphreys–Davidson limit</b>. No red supergiant brighter than that has been found.',
      'Eta Carinae’s <b>Great Eruption</b> in the 1840s threw off more than ten Suns of gas and briefly made it the second-brightest star in the sky.',
      'Stars that have lost their hydrogen explode as <b>Type Ib or Ic</b> supernovae instead of Type II.',
      'In 2009 a red supergiant in the galaxy NGC 6946 faded from view with no supernova. It is one of the best candidates for a star collapsing directly, though infrared images from JWST in 2023 suggest it may instead have been two stars merging.',
      'The first gravitational waves detected, in 2015, came from two black holes of about 36 and 29 Suns merging.',
    ],
    examples: [{ name: 'Eta Carinae', star: 'eta', u: 0.5 }],
  },
];

export const fateOf = (m) => FATES.find((f) => m < f.hi) || FATES[FATES.length - 1];

const lerp = (a, b, t) => a + (b - a) * t;
const frac = (m, f) => Math.min(1, Math.max(0, Math.log(m / f.lo) / Math.log(f.hi / f.lo)));


export function outcome(m) {
  const fate = fateOf(m);
  const t = frac(m, fate);
  let remMass, widthKm;
  if (fate.id === 'fade') { remMass = m; widthKm = 2 * whiteDwarfRadiusKm(m); }
  else if (fate.id === 'pn') { remMass = 0.109 * m + 0.394; widthKm = 2 * whiteDwarfRadiusKm(remMass); }
  else if (fate.id === 'edge') { remMass = lerp(1.27, 1.37, t); widthKm = 2 * whiteDwarfRadiusKm(remMass); }
  else if (fate.id === 'sn') { remMass = lerp(1.4, 2.0, t); widthKm = 24; }
  else { remMass = lerp(5, 20, t); widthKm = 2 * horizonKm(remMass); }
  return {
    fate, t, remMass, widthKm,
    // Years of hydrogen burning, in the core (in a red dwarf, the whole star): see ../data/lifetimes.js.
    life: hydrogenLife(m),
    lifeDigits: lifeDigits(m),
    ejected: Math.max(0, m - remMass),
  };
}
