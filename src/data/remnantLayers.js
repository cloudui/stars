// What a white dwarf and a neutron star are made of, layer by layer, in one
// place for the two pages that cut them open: the star page (Sirius B, the
// Crab Pulsar) and the remnants page. Each layer is in the star page's format
// (name, transport, comp, text) plus:
//   sub   a short line for a list
//   tint  [color, share]: the layer's color on the cutaway, mixed into the
//         temperature scale by that share so layers at one temperature can
//         still be told apart
//   look  'crystal' draws a lattice
// A star's own file can replace a text with one about that star.
//
// The neutron-star layers follow the standard picture (see crab.js); their
// depths are typical values: a crust about 1.2 km deep, of which the outer 0.4
// km is a lattice of ordinary nuclei, with nuclear pasta in its last hundred
// meters or so. How much of the middle is something other than neutrons is
// not known, and neither is whether a light neutron star has any such core at
// all: its size here is an illustration.

import { CO_CORE, R_SUN_KM } from './model.js';
import { NS_MIN, NS_MAX } from './remnants.js';

const KM = 1 / R_SUN_KM;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---------- white dwarfs ----------

export const WD = {
  crystal: { name: 'Crystal core', sub: 'frozen solid: the nuclei lock into a crystal from the center out', tint: ['#cde4ff', 0.6], look: 'crystal',
    transport: 'Conduction', comp: () => [['Oxygen', 0.7], ['Carbon', 0.28], ['Neon and others', 0.02]],
    text: 'As the white dwarf cools, its carbon and oxygen nuclei lock into a lattice, starting at the center and growing outward: a diamond-like crystal the size of a planet. Freezing releases heat, which slows the cooling for about a billion years.' },
  core: {
    he: { name: 'Helium interior', sub: 'a fluid of helium nuclei in a sea of electrons', tint: ['#ffc478', 0.3],
      transport: 'Conduction',
      text: 'A fluid of helium nuclei in a sea of electrons. The electrons are packed so tightly that they resist further squeezing whatever the temperature: degeneracy pressure. It never became hot enough to fuse its helium.' },
    co: { name: 'Carbon–oxygen interior', sub: 'nuclei in a sea of electrons, about a million times denser than water',
      transport: 'Conduction', comp: () => CO_CORE,
      text: 'A hot, dense fluid of carbon and oxygen nuclei in a sea of electrons, about a million times denser than water. The electrons are packed so tightly that they resist further squeezing whatever the temperature: degeneracy pressure. It conducts heat like a metal, so the whole interior is nearly one temperature.' },
    one: { name: 'Oxygen–neon interior', sub: 'the ash of carbon burning, the densest white dwarf matter', tint: ['#c8aaff', 0.3],
      transport: 'Conduction',
      text: 'Oxygen and neon nuclei in a sea of electrons: the ash of carbon burning, and the densest white dwarf matter. Like every white dwarf it is held up by its electrons, packed so tightly that they resist further squeezing whatever the temperature.' },
  },
  helium: { name: 'Helium layer', sub: 'about a hundredth of the mass', tint: ['#ffe6aa', 0.55],
    transport: 'Radiation', comp: () => [['Helium', 0.99], ['Others', 0.01]],
    text: 'A thin blanket of leftover helium, about a hundredth of the star’s mass. It acts as insulation and sets how fast the interior can cool.' },
  hydrogen: { name: 'Hydrogen atmosphere', sub: 'about a ten-thousandth of the mass; heavier elements sink out of sight', tint: ['#96beff', 0.55],
    transport: 'Light escapes to space', comp: () => [['Hydrogen', 0.999], ['Others', 0.001]],
    text: 'A skin of nearly pure hydrogen, about a ten-thousandth of the star’s mass. Gravity at the surface is so strong that everything heavier has sunk out of sight.' },
  hydrogenThick: { name: 'Hydrogen layer', sub: 'thick for a white dwarf: a thousandth to a hundredth of the mass', tint: ['#96beff', 0.55],
    transport: 'Light escapes to space',
    text: 'A layer of hydrogen that is thick for a white dwarf: a thousandth to a hundredth of the star’s mass. A helium white dwarf has no separate helium layer under it: its whole interior is helium.' },
};

// How far out each layer is drawn, as a share of the radius. The outer two are far thicker than they are.
export const WD_CORE = 0.9, WD_HE = 0.96, WD_HE_CORE = 0.94;

/**
 * The layers of a white dwarf from the center out: [slot, layer, drawn outer radius (0 to 1)].
 * type is 'he', 'co' or 'one'; crystal is the share of the mass that has frozen (0 to 1),
 * drawn as the inner share of the radius that roughly holds it.
 */
export function whiteDwarfShells(type, crystal = 0) {
  if (type === 'he') return [['b', WD.core.he, WD_HE_CORE], ['d', WD.hydrogenThick, 1]];
  return [
    ['a', WD.crystal, WD_CORE * Math.sqrt(clamp01(crystal))],
    ['b', WD.core[type], WD_CORE],
    ['c', WD.helium, WD_HE],
    ['d', WD.hydrogen, 1],
  ];
}

// ---------- neutron stars ----------

export const NS = {
  innerCore: { name: 'Inner core: unknown', sub: 'exotic particles? free quarks? no one knows', tint: ['#4a2f78', 0.85],
    transport: 'Conduction', comp: () => [['Unknown', 1]],
    text: 'Nobody knows what is here. The density is several times that of an atomic nucleus, beyond anything a laboratory can make. It may be more neutrons, exotic particles, or a soup of free quarks. Measuring neutron star sizes is how physicists are trying to find out.' },
  outerCore: { name: 'Outer core', sub: 'a superfluid of neutrons, with a few protons and electrons',
    transport: 'Conduction', comp: () => [['Neutrons', 0.9], ['Protons', 0.05], ['Electrons', 0.05]],
    text: 'A fluid that is about nine-tenths neutrons. They form a superfluid, which flows with no friction at all, and the few protons form a superconductor. This is what holds the star up: neutron degeneracy pressure, helped by the nuclear force.' },
  pasta: { name: 'Nuclear pasta', sub: 'at the bottom of the crust, nuclei merge into sheets and tubes', tint: ['#dc8c6e', 0.7],
    transport: 'Conduction',
    text: 'At the bottom of the crust the nuclei are squeezed until they touch and merge into sheets and tubes, which physicists call nuclear pasta. It is thought to be the strongest material in the universe.' },
  innerCrust: { name: 'Inner crust', sub: 'nuclei swollen with neutrons, soaked in neutrons that have dripped out', tint: ['#7896d2', 0.65],
    transport: 'Conduction', comp: () => [['Free neutrons', 0.7], ['Neutron-rich nuclei', 0.25], ['Electrons', 0.05]],
    text: 'A lattice of bloated, neutron-heavy nuclei soaked in neutrons that have dripped out of them.' },
  outerCrust: { name: 'Outer crust', sub: 'a solid lattice of iron and heavier nuclei, a few hundred meters deep', tint: ['#aaaabe', 0.65],
    transport: 'Conduction', comp: () => [['Iron and heavier nuclei', 0.95], ['Electrons', 0.05]],
    text: 'A solid shell of iron nuclei a few hundred meters thick, ten billion times stronger than steel. When it cracks under the strain of the slowing spin, the pulsar’s rhythm jumps: a glitch.' },
  atmosphere: { name: 'Atmosphere', sub: 'a few centimeters of hot gas',
    transport: 'Light escapes to space', comp: () => [['Hydrogen and helium', 0.9], ['Heavier elements', 0.1]],
    text: 'A layer of hot gas a few centimeters deep, flattened by gravity a hundred billion times Earth’s or more.' },
};

/** How big the unknown inner core is drawn, as a share of the radius: larger in heavier stars. Illustration only. */
export const innerCore = (m) => 0.15 + 0.35 * clamp01((m - NS_MIN) / (NS_MAX - NS_MIN));

/**
 * The layers of a neutron star from the center out:
 * [slot, layer, drawn outer radius (0 to 1), true outer radius in km].
 * The crust is drawn at its real depth; the pasta and the atmosphere are drawn thicker than they are.
 */
export function neutronStarShells(radiusKm, m) {
  const R = radiusKm, inner = innerCore(m), crust = (R - 1.2) / R;
  return [
    ['a', NS.innerCore, inner, inner * R],
    ['b', NS.outerCore, crust - 0.025, R - 1.32],
    ['c', NS.pasta, crust, R - 1.2],
    ['d', NS.innerCrust, (R - 0.4) / R, R - 0.4],
    ['e', NS.outerCrust, 0.985, R - 0.01],
    ['f', NS.atmosphere, 1, R],
  ];
}

/** Temperatures at each layer's outer edge, for an interior at Tin and a surface at Ts. Only the surface is ever measured. */
export const neutronStarTemps = (Tin, Ts) => [Tin * 0.98, Tin * 0.9, Tin * 0.5, Tin * 0.3, Ts * 3, Ts];

/** The same layers as a star file's keyframe: { slot: [drawn radius, true radius in Suns, temperature] }. */
export function neutronStarKeyLayers(radiusKm, m, Tin, Ts) {
  const T = neutronStarTemps(Tin, Ts);
  return Object.fromEntries(neutronStarShells(radiusKm, m).map(([slot, , d, km], i) => [slot, [d, km * KM, T[i]]]));
}

/** The layers by slot, as a star file's set. */
export const neutronStarSet = () => Object.fromEntries(neutronStarShells(12, 1.4).map(([slot, info]) => [slot, info]));
export const whiteDwarfSet = (type = 'co') => Object.fromEntries(whiteDwarfShells(type, 1).map(([slot, info]) => [slot, info]));
