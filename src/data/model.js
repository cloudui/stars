// Shared machinery for star definitions. A star is a list of keyframes along
// its life, plus a description of what each layer is during each phase.
// Everything between keyframes is interpolated.

export const R_SUN_KM = 695700;

// Layer slots, from the center outward. A slot that a keyframe leaves out has
// zero thickness at that moment. What a slot *is* depends on the phase.
export const SLOTS = ['a', 'b', 'c', 'd', 'e', 'f', 'rad', 'conv', 'photo'];

export const FUELS = {
  H: { color: '#7fe3ff', label: 'Hydrogen fusion', makes: 'Hydrogen into helium' },
  He: { color: '#c9a2ff', label: 'Helium fusion', makes: 'Helium into carbon and oxygen' },
  C: { color: '#8dffb0', label: 'Carbon fusion', makes: 'Carbon into neon and magnesium' },
  O: { color: '#ff9ad8', label: 'Neon and oxygen fusion', makes: 'Neon and oxygen into silicon and sulfur' },
  Si: { color: '#9fa8ff', label: 'Silicon fusion', makes: 'Silicon into iron and nickel' },
};

// Compositions by mass.
export const ENVELOPE = [['Hydrogen', 0.7346], ['Helium', 0.2485], ['Oxygen', 0.0077], ['Carbon', 0.0029], ['Iron', 0.0016], ['Neon', 0.0012], ['Nitrogen', 0.0009], ['Silicon', 0.0007], ['Magnesium', 0.0005], ['Sulfur', 0.0004]];
export const MIXED = [['Hydrogen', 0.735], ['Helium', 0.249], ['Heavier elements', 0.016]];
export const DREDGED = [['Hydrogen', 0.7], ['Helium', 0.28], ['Heavier elements', 0.02]];
export const PRIMORDIAL = [['Hydrogen', 0.71], ['Helium', 0.27], ['Heavier elements', 0.02]];
export const HE_CORE = [['Helium', 0.98], ['Heavier elements', 0.02]];
export const CO_CORE = [['Oxygen', 0.6], ['Carbon', 0.38], ['Neon and others', 0.02]];
export const H_SHELL = [['Hydrogen', 0.35], ['Helium', 0.63], ['Heavier elements', 0.02]];

export const photo = (text, comp = ENVELOPE) => ({
  name: 'Photosphere', transport: 'Light escapes to space', comp: () => comp, text,
});
export const conv = (text, comp = MIXED) => ({
  name: 'Convective zone', transport: 'Convection', comp: () => comp, text,
});
export const rad = (text, comp = PRIMORDIAL) => ({
  name: 'Radiative zone', transport: 'Radiation', comp: () => comp, text,
});

/** Copy a set of layers, swapping one name for another in its text. */
export const reword = (set, from, to) =>
  Object.fromEntries(Object.entries(set).map(([k, v]) => [k, { ...v, text: v.text.replaceAll(from, to) }]));

const lerp = (a, b, t) => a + (b - a) * t;
const llerp = (a, b, t) => Math.exp(lerp(Math.log(Math.max(a, 1e-7)), Math.log(Math.max(b, 1e-7)), t));
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function resolveLayers(k) {
  let prev = [0, 0, k.Tc, 0];
  const out = {};
  for (const slot of SLOTS) {
    const l = k.layers[slot];
    const cur = l ? [l[0], l[1], l[2], l[3] || 0] : [prev[0], prev[1], prev[2], 0];
    out[slot] = cur;
    prev = cur;
  }
  return out;
}

/**
 * def: { id, name, short, spectral, tagline, isSun, keyframes, phases, sets,
 *        groups, nowU, milestones, notToScale, shedU, shedEndU, supernova,
 *        pulseU, lobesU, beamsU (each [from, to] on the slider), holeU,
 *        group, kind, born, origin (for the star picker) }
 * Each keyframe: { u, age (billion years), phase, L, R, Teff, M (solar units),
 *                  Tc (K), Xc, layers }
 * Each layer entry: [display outer radius (0..1 of the star),
 *                    true outer radius in solar radii,
 *                    temperature at its outer edge in K,
 *                    fusion intensity 0..1]
 * "u" is the position on the timeline slider, which is not linear in time.
 */
/** 0 outside [a, b], 1 inside, with soft edges. */
function span(u, range, soft = 0.025) {
  if (!range) return 0;
  const [a, b] = range;
  return clamp01((u - a) / soft) * clamp01((b - u) / soft);
}

export function makeStar(def) {
  const K = def.keyframes;
  const resolved = K.map(resolveLayers);
  const notToScale = new Set(def.notToScale || []);
  let shedR = 1;

  function stateAt(u) {
    u = clamp01(u);
    let i = K.length - 2;
    for (let j = 0; j < K.length - 1; j++) {
      if (u < K[j + 1].u) { i = j; break; }
    }
    const a = K[i], b = K[i + 1];
    const t = (u - a.u) / (b.u - a.u);
    const phaseId = u >= 1 ? b.phase : a.phase;
    const phase = def.phases[phaseId];
    const set = def.sets[phase.set];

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
      Xc: lerp(a.Xc || 0, b.Xc || 0, t),
      notToScale: notToScale.has(phaseId),
      // 0..1 once the star starts throwing off its outer layers.
      shed: def.shedU == null ? 0 : clamp01((u - def.shedU) / (1 - def.shedU)),
      // Radius of the star at the moment it starts shedding, and whether it explodes.
      // 1 until the cast-off gas has dispersed (shedEndU), then fading to 0.
      shedFade: def.shedEndU == null ? 1 : clamp01((def.shedEndU + 0.06 - u) / 0.06),
      shedR,
      // Strength of the explosion, 0 for none. Some collapses barely flash.
      supernova: def.supernova === true ? 1 : def.supernova || 0,
      // Optional effects, each 0..1 over a stretch of the timeline.
      pulse: span(u, def.pulseU),
      lobes: span(u, def.lobesU),
      beams: span(u, def.beamsU),
      hole: def.holeU != null && u >= def.holeU,
      layers: [],
    };

    let dIn = 0, rIn = 0, tIn = s.Tc;
    for (const slot of SLOTS) {
      const la = resolved[i][slot], lb = resolved[i + 1][slot];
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

  const fuels = [];
  for (const set of Object.values(def.sets)) {
    for (const info of Object.values(set)) {
      if (info.fuel && !fuels.includes(info.fuel)) fuels.push(info.fuel);
    }
  }
  fuels.sort((x, y) => Object.keys(FUELS).indexOf(x) - Object.keys(FUELS).indexOf(y));

  if (def.shedU != null) shedR = stateAt(def.shedU).R;

  const star = { ...def, stateAt, fuels };
  star.today = stateAt(def.nowU);
  // A black hole has no place on the HR diagram, so the path stops where the star does.
  let lastPoint = null;
  star.track = Array.from({ length: 401 }, (_, i) => {
    const s = stateAt(i / 400);
    if (!s.hole && !(def.holeU != null && i / 400 > (def.shedU ?? 1))) lastPoint = [s.Teff, s.L];
    return lastPoint;
  });
  return star;
}

/** Temperature and true radius at fraction t (0 inner edge, 1 outer edge) of a layer. */
export function probe(layer, t) {
  return {
    T: llerp(layer.tIn, layer.tOut, t),
    r: lerp(layer.rIn, layer.rOut, t),
  };
}
