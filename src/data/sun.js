// Approximate life story of the Sun, from the zero-age main sequence to a
// cooling white dwarf. Global numbers (age, luminosity, radius, surface
// temperature, mass) follow Schröder & Smith (2008), "Distant future of the
// Sun and Earth revisited". Interior boundaries and temperatures are rounded
// textbook values, meant to teach the structure rather than to be a stellar
// model. Everything between keyframes is interpolated.

export const R_SUN_KM = 695700;
export const NOW_AGE = 4.57; // billion years
export const MS_END_AGE = 10.0; // core hydrogen exhausted
export const RGB_START_AGE = 11.58; // base of the red giant branch

// Layer slots, from the centre outward. A slot that a keyframe leaves out has
// zero thickness at that moment.
export const SLOTS = ['a', 'b', 'c', 'rad', 'conv', 'photo'];

// Each layer entry: [display outer radius (0..1 of the star),
//                    true outer radius in solar radii,
//                    temperature at its outer edge in K,
//                    fusion intensity 0..1]
// "u" is the position on the timeline slider. The slider is not linear in
// time, because the late phases are far shorter than the main sequence.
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

export const NOW_U = 0.22;

export const PHASES = {
  ms: {
    name: 'Main sequence',
    set: 'ms',
    blurb: 'Hydrogen fuses into helium in the core. The Sun slowly brightens as helium ash builds up at the centre.',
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
export const TIMELINE_GROUPS = [
  ['Main sequence', 0, 0.5],
  ['Subgiant', 0.5, 0.6],
  ['Red giant', 0.6, 0.73],
  ['Helium burning', 0.73, 0.84],
  ['Second giant', 0.84, 0.92],
  ['White dwarf', 0.92, 1],
];

const ENVELOPE = [['Hydrogen', 0.7346], ['Helium', 0.2485], ['Oxygen', 0.0077], ['Carbon', 0.0029], ['Iron', 0.0016], ['Neon', 0.0012], ['Nitrogen', 0.0009], ['Silicon', 0.0007], ['Magnesium', 0.0005], ['Sulfur', 0.0004]];
const MIXED = [['Hydrogen', 0.735], ['Helium', 0.249], ['Heavier elements', 0.016]];
const DREDGED = [['Hydrogen', 0.7], ['Helium', 0.28], ['Heavier elements', 0.02]];
const PRIMORDIAL = [['Hydrogen', 0.71], ['Helium', 0.27], ['Heavier elements', 0.02]];
const HE_CORE = [['Helium', 0.98], ['Heavier elements', 0.02]];
const CO_CORE = [['Oxygen', 0.6], ['Carbon', 0.38], ['Neon and others', 0.02]];
const H_SHELL = [['Hydrogen', 0.35], ['Helium', 0.63], ['Heavier elements', 0.02]];

const photo = (text) => ({
  name: 'Photosphere', transport: 'Light escapes to space', comp: () => ENVELOPE, text,
});
const conv = (text, comp = MIXED) => ({
  name: 'Convective zone', transport: 'Convection', comp: () => comp, text,
});
const rad = (text) => ({
  name: 'Radiative zone', transport: 'Radiation', comp: () => PRIMORDIAL, text,
});

// What each slot is during each phase.
export const LAYER_SETS = {
  ms: {
    b: {
      name: 'Core', fuel: 'H', transport: 'Radiation',
      comp: (s) => [['Hydrogen', s.Xc], ['Helium', 0.98 - s.Xc], ['Heavier elements', 0.02]],
      compNote: 'At the very centre. Hydrogen here drops as it is fused.',
      text: 'Where the Sun’s power is made. Protons fuse into helium through the proton–proton chain, turning about 4 million tonnes of mass into energy every second. The gas is around 150 times denser than water.',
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
      text: 'Fusion has moved off-centre into a shell wrapped around the helium core. As the core contracts the shell gets hotter and burns faster, so the Sun grows brighter even though its core is spent.',
    },
    rad: rad('Still carries the shell’s energy outward as light, but it is thinning as convection reaches deeper into the star.'),
    conv: conv('As the surface cools the convective zone deepens, eating into the radiative zone below it.'),
    photo: photo('The surface is expanding and cooling, shifting the Sun’s colour from yellow-white toward orange.'),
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
      text: 'Nearly all of the white dwarf. Matter here is about a million times denser than water and held up by electron degeneracy pressure. Over billions of years it will slowly crystallise.',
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

// Phases where the inner layers are far too small to draw at true scale.
const NOT_TO_SCALE = new Set(['rgb', 'flash', 'hb', 'agb', 'pn']);

const lerp = (a, b, t) => a + (b - a) * t;
const llerp = (a, b, t) => Math.exp(lerp(Math.log(Math.max(a, 1e-5)), Math.log(Math.max(b, 1e-5)), t));

function resolveLayers(k) {
  let prev = [0, 0, k.Tc, 0];
  const out = {};
  for (const slot of SLOTS) {
    const l = k.layers[slot];
    const cur = l ? l : [prev[0], prev[1], prev[2], 0];
    out[slot] = cur;
    prev = cur;
  }
  return out;
}
const RESOLVED = K.map(resolveLayers);

/** State of the Sun at timeline position u (0..1). */
export function stateAt(u) {
  u = Math.min(1, Math.max(0, u));
  let i = K.length - 2;
  for (let j = 0; j < K.length - 1; j++) {
    if (u < K[j + 1].u) { i = j; break; }
  }
  const a = K[i], b = K[i + 1];
  const t = (u - a.u) / (b.u - a.u);
  const phaseId = u >= 1 ? b.phase : a.phase;
  const phase = PHASES[phaseId];
  const set = LAYER_SETS[phase.set];

  const s = {
    u,
    age: lerp(a.age, b.age, t),
    phaseId,
    phase,
    L: llerp(a.L, b.L, t),
    R: llerp(a.R, b.R, t),
    Teff: llerp(a.Teff, b.Teff, t),
    M: lerp(a.M, b.M, t),
    Tc: llerp(a.Tc, b.Tc, t),
    Xc: lerp(a.Xc, b.Xc, t),
    notToScale: NOT_TO_SCALE.has(phaseId),
    layers: [],
  };

  let dIn = 0, rIn = 0, tIn = s.Tc;
  for (const slot of SLOTS) {
    const la = RESOLVED[i][slot], lb = RESOLVED[i + 1][slot];
    const d = lerp(la[0], lb[0], t);
    const r = llerp(la[1], lb[1], t);
    const tOut = llerp(la[2], lb[2], t);
    const burn = lerp(la[3], lb[3], t);
    const info = set[slot];
    if (info && d - dIn > 0.004) {
      s.layers.push({ slot, info, dIn, dOut: d, rIn, rOut: Math.max(r, rIn), tIn, tOut, burn: info.fuel ? burn : 0 });
    }
    dIn = d; rIn = Math.max(r, rIn); tIn = tOut;
  }
  // The outermost layer ends at the surface.
  const top = s.layers[s.layers.length - 1];
  top.dOut = 1; top.rOut = s.R; top.tOut = s.Teff;
  return s;
}

/** Temperature and true radius at fraction t (0 inner edge, 1 outer edge) of a layer. */
export function probe(layer, t) {
  return {
    T: llerp(layer.tIn, layer.tOut, t),
    r: lerp(layer.rIn, layer.rOut, t),
  };
}
