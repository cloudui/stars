// The active Sun: the 11-year cycle and everything that follows from it. Pure: no DOM, no three.js, so it runs in
// Node for checking.
//
// What is computed here, and from what:
//  - The shape of a cycle (sunspot number against time) is Hathaway, Wilson & Reichmann's (1994, Solar Physics 151,
//    177) fit, x^3 / (exp(x^2) - 0.71), with stronger cycles rising faster (the Waldmeier effect). The rise time is
//    fitted by hand to the cycles in CYCLES: about 3.4 years for the strongest, 5.5 for the weakest.
//  - Where spots appear: the middle latitude falls as 28 degrees x exp(-t / 7.5 years) (Hathaway 2011, Solar
//    Physics 273, 221), the same for every cycle. This is Spörer's law.
//  - Which way round each pair is: Hale's law (Hale et al. 1919). The leading spot's polarity is opposite in the
//    two hemispheres and swaps every cycle. Joy's law: the leading spot sits nearer the equator, more so at higher
//    latitudes (drawn as 0.4 x the latitude; published fits run from about 0.25 to 0.5).
//  - A group's area follows a log-normal spread; its real life in days is about its area in millionths of the
//    hemisphere divided by 10 (Gnevyshev 1938, Waldmeier 1955). Groups are drawn living three times longer than
//    that, so they can be followed while the years go by, and the number alive is kept right instead.
//  - The polar field keeps the sign of the cycle's leading spots until about half a year after maximum, then
//    takes the sign of the following spots, whose field has drifted to the poles (Babcock 1961, Leighton 1969).
//  - Cycle dates and heights (CYCLES) are SILSO's 13-month smoothed sunspot numbers, version 2.0 (Royal
//    Observatory of Belgium, sidc.be/SILSO/cyclesminmax).
// Everything else (how many flares, how wide the polar holes, the corona's shape) is a rounded rule of thumb and
// the page says so.

export const R_KM = 695700; // the Sun's radius
export const EARTH_R = 6371 / R_KM; // Earth's, in solar radii
export const CYCLE = 11; // years; real ones run from 9.0 to 13.6
export const T_MAX = 22; // the slider: two cycles, one full magnetic cycle
export const P_LO = 0, P_HI = 300;
export const W_LO = 0.05, W_HI = 14; // width of the view, solar radii
export const MAX_REGIONS = 40, MAX_FILAMENTS = 10, MAX_HOLES = 3;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

/** A number in 0..1 from two whole numbers, the same every time. */
function hash(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- the cycle ----------

/** Years from a cycle's start to its peak, for a peak sunspot number P. */
export const riseYears = (P) => 1.08 * clamp(68 - 0.105 * P, 36, 70) / 12;
const SHAPE_PEAK = 1.08 ** 3 / (Math.exp(1.08 ** 2) - 0.71);
/** One cycle's sunspot number, tau years after its start. */
export function cycleShape(tau, P, rise = riseYears(P)) {
  if (tau <= 0 || P <= 0) return 0;
  const x = tau / (rise / 1.08);
  return P * x ** 3 / (Math.exp(x * x) - 0.71) / SHAPE_PEAK;
}
/** The sunspot number at time t (years): this cycle's, plus the tail of the one before and the start of the next. */
export function sunspotNumber(t, P) {
  let s = 0;
  for (let k = -2; k <= 2; k++) s += cycleShape(t - k * CYCLE, P);
  return s;
}
/** The middle latitude of new spots, degrees, tau years into their cycle. */
export const spotLatitude = (tau) => 28 * Math.exp(-tau / 7.5);
/** +1 or -1: the polarity of the leading spots in the northern hemisphere, in cycle k. */
export const leadSign = (k) => (((k % 2) + 2) % 2 === 0 ? 1 : -1);
/** The north pole's field, -1 to 1 (the south's is the opposite). */
export function polarField(t, P) {
  const k = Math.floor((t - riseYears(P) - 0.6 + CYCLE / 2) / CYCLE + 0.5) - 1;
  // Between one reversal and the next the sign is fixed; near a reversal it passes through zero.
  let p = 0;
  for (let j = k - 1; j <= k + 2; j++) {
    const rev = j * CYCLE + riseYears(P) + 0.6;
    p = t >= rev - CYCLE / 2 && t < rev + CYCLE / 2 ? -leadSign(j) * Math.tanh((t - rev) / 0.9) : p;
  }
  return p;
}

/** Every group of spots born in cycle k, for peak P: made once and kept. */
const made = new Map();
function groupsOf(k, P) {
  const key = `${k}:${Math.round(P)}`;
  if (made.has(key)) return made.get(key);
  const out = [], rise = riseYears(P), LIFE = 0.17; // mean drawn life, years
  let due = hash(k, 7), n = 0;
  for (let tau = 0.05; tau < 14; tau += 0.004) {
    // Alive on the whole Sun: about two groups for every 15 of sunspot number (the number counts the side we see,
    // as 10 for each group plus 1 for each spot).
    due += cycleShape(tau, P, rise) * 2 / 15 / LIFE * 0.004;
    while (due >= 1) {
      due -= 1; n++;
      const h = (j) => hash(k * 8191 + n, j);
      const gauss = (h(1) + h(2) + h(3) + h(4) - 2) * 1.73;
      const area = clamp(150 * Math.exp(1.05 * gauss + (h(5) > 0.97 ? 1.2 : 0)), 15, 3200); // millionths of the hemisphere
      const lat = clamp(spotLatitude(tau) + (3 + 4 * cycleShape(tau, P, rise) / P) * (h(6) + h(7) + h(8) - 1.5) * 2, 1.5, 42);
      const north = h(9) < 0.5;
      const days = clamp(area / 10, 4, 110), life = clamp(days * 3 / 365.25, 0.04, 0.55);
      out.push({
        id: `${k}.${n}`, k, born: k * CYCLE + tau, life, days, area,
        lat: north ? lat : -lat, lon: h(10) * 360,
        // Half the group's length, solar radii: a round patch of this area would be sqrt(2e-6 x area) in radius, and
        // groups are stretched along their length.
        r: 1.35 * Math.sqrt(2e-6 * area),
        lead: leadSign(k) * (north ? 1 : -1),
        tilt: 0.4 * lat * (north ? 1 : -1) * (0.5 + h(11)), // degrees: the leader toward the equator
        seed: h(12),
      });
    }
  }
  made.set(key, out);
  return out;
}

/** All groups born between two times, for the butterfly chart. */
export function groupsBetween(t0, t1, P) {
  const out = [];
  for (let k = Math.floor(t0 / CYCLE) - 2; k <= Math.floor(t1 / CYCLE); k++) {
    for (const g of groupsOf(k, P)) if (g.born >= t0 && g.born <= t1) out.push(g);
  }
  return out;
}

const cycleOf = (t) => Math.floor(t / CYCLE);

/** Everything about the Sun at time t for a cycle of peak P. */
export function sunAt(t, P) {
  const R = sunspotNumber(t, P), k = cycleOf(t), tau = t - k * CYCLE, rise = riseYears(P);
  const regions = [];
  for (let j = k - 1; j <= k + 1; j++) {
    for (const g of groupsOf(j, P)) {
      const age = (t - g.born) / g.life;
      if (age < 0 || age > 1) continue;
      // Quick to grow, slow to fade.
      regions.push({ ...g, age, env: smooth(0, 0.18, age) * (1 - smooth(0.45, 1, age)) });
    }
  }
  regions.sort((a, b) => b.r * b.env - a.r * a.env);
  regions.length = Math.min(regions.length, MAX_REGIONS);

  const pole = polarField(t, P), act = clamp(R / 130);
  // Filaments on the quiet Sun: a crown around each pole that climbs toward it as the cycle rises and is gone by
  // the reversal, and others at middle latitudes.
  const filaments = [];
  for (let i = 0; i < MAX_FILAMENTS; i++) {
    const period = 0.5 + 0.5 * hash(i, 31), phase = t / period + hash(i, 32), turn = Math.floor(phase), age = phase - turn;
    const h = (j) => hash(i * 131 + turn, j);
    const crown = i < 4, north = i % 2 === 0;
    const crownLat = lerp(52, 78, smooth(0, rise + 0.6, tau)) - 26 * smooth(rise + 0.6, rise + 1.2, tau);
    const lat = crown ? crownLat + 5 * (h(1) - 0.5) : 22 + 26 * h(1);
    const there = crown ? 0.45 + 0.55 * Math.abs(pole) : 0.35 + 0.65 * act;
    filaments.push({
      id: `f${i}.${turn}`, lat: north ? lat : -lat, lon: h(2) * 360, len: (0.12 + 0.22 * h(3)) * (crown ? 1.3 : 1),
      turn: (h(4) - 0.5) * (crown ? 30 : 80), // degrees off east-west
      height: 0.03 + 0.06 * h(5), env: smooth(0, 0.2, age) * (1 - smooth(0.7, 1, age)) * (h(6) < there ? 1 : 0), seed: h(7),
    });
  }
  // Coronal holes away from the poles: commonest while the cycle is falling.
  const holes = [];
  const falling = smooth(rise, rise + 1.5, tau) * (1 - smooth(8.5, 10.5, tau)) * clamp(P / 60);
  for (let i = 0; i < MAX_HOLES; i++) {
    const period = 0.9 + 0.5 * hash(i, 41), phase = t / period + hash(i, 42), turn = Math.floor(phase), age = phase - turn;
    const h = (j) => hash(i * 977 + turn, j);
    holes.push({
      lat: (8 + 30 * h(1)) * (h(2) < 0.5 ? 1 : -1), lon: h(3) * 360, r: 0.1 + 0.12 * h(4),
      env: smooth(0, 0.25, age) * (1 - smooth(0.7, 1, age)) * (h(5) < 0.25 + 0.75 * falling ? 1 : 0), seed: h(6),
    });
  }
  return {
    t, P, R, k, tau, rise, regions, filaments, holes, pole, act,
    // The edge of each polar hole, degrees from the pole: about 30 at minimum, nothing at the reversal.
    holeEdge: 6 + 26 * smooth(0.15, 0.9, Math.abs(pole)),
    // How far from the equator the streamers reach, degrees: a belt at minimum, all round at maximum.
    belt: lerp(18, 90, smooth(0.1, 0.85, act)),
    spotLat: spotLatitude(tau),
    visible: R / 15, // groups on the side we see
    cmePerDay: 0.4 + 4.6 * clamp(R / 180),
    xPerYear: 0.13 * Math.max(0, R - 12), // none in the years around minimum, as in 2007 to 2010 and 2018 to 2020
    brighter: 0.1 * clamp(R / 180), // percent brighter than at minimum
  };
}

/** Where on the unit ball a latitude and longitude are: y is north, longitude 0 faces +z. */
export function onBall(lat, lon) {
  const a = lat * DEG, b = lon * DEG;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}

// ---------- words ----------

const round1 = (x) => { if (x <= 0) return 0; const p = 10 ** Math.floor(Math.log10(x)); return Math.round(x / p) * p; };
export const fmt = (x) => Math.round(x).toLocaleString('en-US');
export function fmtKm(km) {
  if (km >= 1e6) return `${(km / 1e6).toFixed(km >= 1e7 ? 0 : 1)} million km`;
  if (km >= 1e4) return `${fmt(Math.round(km / 1000) * 1000)} km`;
  return `${fmt(Math.round(km / 100) * 100)} km`;
}

export function phaseName(s) {
  if (s.P < 12) return 'almost no spots at all';
  const f = s.R / s.P;
  if (f > 0.85) return 'near maximum';
  if (f < 0.12) return 'near minimum';
  return s.tau < s.rise ? 'rising' : 'falling';
}
export function status(s) {
  return `Year ${s.tau.toFixed(1)} of a cycle · ${phaseName(s)} · sunspot number about ${fmt(s.R)}`;
}
const poleWord = (p) => (Math.abs(p) < 0.25 ? 'reversing' : p > 0 ? 'outward' : 'inward');

export function vitals(s) {
  const x = s.xPerYear;
  return [
    ['Sunspot number', `about ${fmt(s.R)}`, `${s.visible < 0.5 ? 'often no groups' : `about ${Math.max(1, Math.round(s.visible))} group${Math.round(s.visible) > 1 ? 's' : ''}`} on the side we see`],
    ['New spots appear', s.R < 3 ? 'hardly anywhere' : `near ${Math.round(s.spotLat)}° north and south`, 'closer to the equator every year'],
    ['Field at the poles', `north ${poleWord(s.pole)}, south ${poleWord(-s.pole)}`, Math.abs(s.pole) < 0.25 ? 'swapping over now' : 'swaps near each maximum'],
    ['Big flares (X class)', x < 0.7 ? 'perhaps none this year' : `roughly ${round1(x)} a year`, 'a rough rule; real years vary widely'],
    ['Mass ejections', s.cmePerDay < 0.8 ? 'one every few days' : `about ${Math.round(s.cmePerDay)} a day`, 'most miss Earth'],
    ['Total light', s.brighter < 0.01 ? 'at its lowest' : `about ${s.brighter.toFixed(2)}% above minimum`, 'bright faculae outweigh dark spots'],
  ];
}

// The five ways of looking. `layer` is the part of the Sun that light comes from.
export const VIEWS = [
  {
    id: 'visible', name: 'Visible light', title: 'The surface, in ordinary light',
    lit: 'The photosphere · about 5,800 K · the layer where the Sun’s gas turns clear',
    text: 'This is the photosphere, a layer only about 500 km deep where the gas thins enough for light to escape straight into space. It is what looks like the Sun’s surface, though the Sun is gas all the way through. The Sun is drawn white because it is white: it looks yellow from the ground only because air scatters some of its blue light away. The edge looks dimmer and warmer because there you look into the gas at a slant and see only its higher, cooler part. Zoom in and the surface breaks into grains: the tops of rising columns of hot gas.',
  },
  {
    id: 'ha', name: 'Hydrogen red', title: 'The chromosphere, in the red light of hydrogen',
    lit: 'The chromosphere · about 4,000 to 20,000 K · a layer roughly 2,000 km deep above the surface',
    text: 'Hydrogen absorbs and gives out one shade of red (656.3 nanometers) so strongly that, in that color alone, you cannot see down to the surface. You see the thin layer above it instead: the chromosphere, named for the red flash it shows at the start and end of a total eclipse. Here magnetism starts to win over the gas, so everything is combed into fibers along the field. Bright patches (plage) lie over the magnetic regions; dark threads (filaments) are clouds of cooler gas held above them.',
  },
  {
    id: 'euv', name: 'Extreme ultraviolet', title: 'The corona, in extreme ultraviolet',
    lit: 'The lower corona · about a million K · the color is chosen, since no eye can see this light',
    text: 'The surface is far too cool to shine in this light (17.1 nanometers). It comes from iron atoms that have lost eight of their electrons, which happens only in gas near a million degrees: the corona. So the disk goes dark and the Sun’s thin, hot outer air shows up instead, brightest where magnetic loops trap gas and hold it dense. Where the field opens out into space, gas escapes, and those places are left dark: coronal holes. Space telescopes take these pictures because air blocks this light; gold is the color the Solar Dynamics Observatory team gave this wavelength.',
  },
  {
    id: 'mag', name: 'Magnetic map', title: 'The magnetic field at the surface',
    lit: 'White: field pointing out of the Sun · black: field pointing in · gray: weak field',
    text: 'Everything else on this page is caused by this. The Sun’s gas is electrically charged, so it drags magnetic field with it as it churns and as the equator turns faster than the poles. Field wound up below the surface rises in bundles and breaks through, each bundle leaving one patch where the field comes out and one where it goes back in. Those patches are what the white-and-black pairs show, and the dark spots, bright loops, flares and eruptions all sit over them. The map is measured from the way a magnetic field splits the colors of light; the lines drawn above it are an illustration of where the field goes.',
  },
  {
    id: 'corona', name: 'Eclipse', title: 'The corona, with the Sun covered',
    lit: 'The outer corona · 1 to 2 million K · about a million times fainter than the disk',
    text: 'Cover the disk (the Moon does it in a total eclipse, and a telescope with a disk inside can do it any day) and the corona appears: the Sun’s outer air, reaching several times the Sun’s width into space. Its pearly light is ordinary sunlight bounced off loose electrons. Its shape is the magnetic field made visible: gas is held in closed loops that narrow into long streamers, and thin straight rays mark field that opens out into space. Move the cycle and the shape changes with the field: a flat belt of streamers at minimum, spikes in every direction at maximum.',
  },
];

// The things to look at, from the surface outward. `view` is the light that shows each best, `w` the width of view
// to fly to (solar radii), `at` where to look: 'region' (the biggest group), 'limb' (the same, turned to the edge),
// 'filament', 'pole', 'hole', or 'whole'.
export const FEATURES = [
  {
    id: 'granules', name: 'Granulation', view: 'visible', w: 0.07, at: 'quiet', size: 'about 1,000 km each',
    what: 'The grain of the surface: the tops of columns of rising gas.',
    text: 'The outer third of the Sun carries its heat by boiling. Hot gas rises, spreads at the surface, radiates its heat away, cools and sinks at the edges. Each bright grain is the top of one rising column; the dark lanes between are the cooler gas going back down. That is why the middle of a grain is brighter: it is a few hundred degrees hotter than the lanes.',
    facts: [['Width', 'mostly about 1,000 km, up to about 2,500'], ['Each lasts', '8 to 20 minutes'], ['On the Sun at once', 'about 4 million'], ['Gas rises at', 'about a kilometer a second'], ['Larger cells', 'supergranules, about 30,000 km wide, lasting about a day']],
  },
  {
    id: 'spots', name: 'Sunspots', view: 'visible', w: 0.34, at: 'region', size: 'up to several Earths wide',
    what: 'Dark patches where a strong magnetic field breaks through the surface.',
    text: 'A sunspot is dark because it is cooler, and it is cooler because its magnetic field, thousands of times stronger than Earth’s, holds the gas still. The boiling that carries heat up everywhere else is choked off, so less heat reaches the surface there. Dark is relative: a spot on its own in the night sky would outshine the full Moon. Spots come in pairs or groups because each is one end of a loop of field that has risen through the surface: the field comes out at one spot and goes back in at the other. The dark middle is the umbra, where the field stands upright; the striped ring around it is the penumbra, where the field leans over.',
    facts: [['Middle of a spot', 'about 3,500 to 4,500 K, against 5,800 K around it'], ['Magnetic field', '2,000 to 4,000 gauss; Earth’s is about half a gauss'], ['Width', 'from under 10,000 km to over 100,000 for a big group'], ['A group lasts', 'days to a few months; the bigger, the longer'], ['Field found by', 'George Ellery Hale, 1908']],
  },
  {
    id: 'faculae', name: 'Faculae and plage', view: 'ha', w: 0.6, at: 'region', size: 'around every group',
    what: 'Bright patches around the spots, where the field is strong but in thin strands.',
    text: 'Around every group of spots, and in a faint net over the whole Sun, the field is bundled into strands too thin to make a spot. A thin strand cannot keep heat out: heat leaks in from its sides, and because the gas inside is thinner you see deeper, to hotter gas. So thin strands are bright where thick ones are dark. In ordinary light they show as faculae, mostly near the edge of the disk; in hydrogen light as the bright plage here. Taken together they outshine the spots, which is why the Sun is very slightly brighter at the peak of its cycle, when it has the most dark spots.',
    facts: [['Extra light at maximum', 'about 0.1%'], ['Faculae', 'Latin for little torches'], ['Plage', 'French for beach']],
  },
  {
    id: 'field', name: 'The magnetic cycle', view: 'mag', w: 3.2, at: 'whole', size: '22 years, there and back',
    what: 'Why spots come in pairs, why they follow rules, and why the whole pattern flips.',
    text: 'The equator turns once in about 25 days and the regions near the poles in about 34, so field that starts out running north to south is slowly wrapped around the Sun, like string on a spool, and strengthened. Wound-up field is buoyant; loops of it rise and break through as pairs of spots, in two belts, and always the same way round in one hemisphere and the opposite way in the other (Hale’s law). Each pair is slightly tilted, the leading spot nearer the equator (Joy’s law). As pairs decay, the leading spots’ field cancels across the equator and the following spots’ field drifts to the poles, where it cancels the old polar field and then replaces it with the opposite one. That reversed field is the seed of the next cycle, whose pairs come up the other way round. So the spots repeat every 11 years but the magnetism every 22. This is the leading picture, not a finished theory: where in the Sun the winding happens, and why some cycles are twice as strong as others, are still argued over.',
    facts: [['One turn at the equator', 'about 25 days'], ['Near the poles', 'about 34 days'], ['Polar field', 'a few gauss, reversing near each maximum'], ['Spots first appear', 'near 30° north and south'], ['Last spots of a cycle', 'within 10° of the equator']],
  },
  {
    photo: 's-prom',
    id: 'prominences', name: 'Prominences', view: 'ha', w: 0.9, at: 'filament', size: 'tens of thousands of km high',
    what: 'Clouds of cooler gas held up in the corona by the magnetic field.',
    text: 'A prominence is gas at about 10,000 K hanging in a corona a hundred times hotter and a hundred times thinner. It should fall, and it should boil away. It does neither because it sits in dips in the magnetic field, like water in a hammock, and the field also keeps the corona’s heat out. Seen at the edge of the Sun against black space it glows red: a prominence. Seen from above against the bright disk the same cloud blocks the light under it and looks like a dark thread: a filament. One thing, two names. They form along the lines that divide outward field from inward field, and can hang for weeks. When the field holding one loses its grip, it erupts, often as the core of a mass ejection.',
    facts: [['Temperature', 'about 7,500 to 10,000 K'], ['Compared with the corona around', 'about 100 times denser and cooler'], ['Length', 'tens to hundreds of thousands of km'], ['Quiet ones last', 'weeks to months']],
  },
  {
    photo: 's-loops',
    id: 'loops', name: 'Coronal loops', view: 'euv', w: 0.8, at: 'limb', size: 'thousands to 100,000s of km',
    what: 'Arches of hot gas tracing the magnetic field above a group of spots.',
    text: 'In the corona the gas is so thin and so thoroughly charged that it cannot cross magnetic field lines: it can only slide along them, like beads on a wire. So wherever hot gas is fed into a bundle of field lines it fills that bundle from end to end and nowhere else, and the arch of the field lights up. Each loop has one foot in outward field and one in inward field, which is why loops bridge the two halves of a group of spots. The loops you see are the ones that happen to be full of gas; the field is everywhere.',
    facts: [['Temperature', 'about a million K; 10 to 20 million after a flare'], ['Height', 'a few thousand km to more than 100,000'], ['Gas moves', 'along the loop, never across it']],
  },
  {
    id: 'flares', name: 'Flares', view: 'euv', w: 0.8, at: 'region', size: 'minutes to hours',
    what: 'A sudden flash when tangled magnetic field snaps into a simpler shape.',
    text: 'As the feet of the loops are shuffled around by the boiling surface, the field above them is twisted and stressed, and stores energy like a wound spring. A flare is the moment it lets go: field lines pointing opposite ways are pressed together, break and rejoin in a lower-energy arrangement (reconnection), and the difference comes out in minutes as heat, light across the whole spectrum from radio to gamma rays, and particles shot off at nearly the speed of light. Afterward a neat row of very hot loops marks where the field has re-formed. Flares are ranked by their X-rays measured near Earth: A, B, C, M and X, each ten times stronger than the last.',
    facts: [['Energy of the largest', 'about 10^25 joules, over a billion megatons of TNT'], ['Gas heated to', '10 to 20 million K, sometimes more'], ['Strongest measured', '4 November 2003: off the scale at X28, later judged about X40'], ['Light reaches Earth in', '8 minutes 20 seconds'], ['First one seen', 'Carrington and Hodgson, 1 September 1859']],
  },
  {
    photo: 's-cme2012',
    id: 'cmes', name: 'Mass ejections', view: 'corona', w: 11, at: 'limb', size: 'billions of tons',
    what: 'A piece of the corona, with its magnetic field, thrown off into space.',
    text: 'A coronal mass ejection is what happens when a twisted rope of field, often with a prominence lying in it, is no longer held down by the field arched over it. It rises, the field beneath it reconnects (often making a flare at the same moment), and the whole bubble is flung outward, gas and field together. Most miss Earth. One that hits takes one to three days to arrive, and if its field points opposite to Earth’s the two connect: the energy poured in drives auroras, and electric currents in the ground that can damage power grids. A flare is the flash; a mass ejection is the blast. Either can happen without the other.',
    facts: [['Mass', 'about a billion tons on average'], ['Speed', 'from under 100 to about 3,000 km a second; 400 to 500 is typical'], ['Time to Earth', 'usually 1 to 3 days; 17.6 hours in 1859'], ['How often', 'one every few days at minimum, several a day at maximum']],
  },
  {
    photo: 's-holes',
    id: 'holes', name: 'Coronal holes', view: 'euv', w: 2.6, at: 'pole', size: 'the source of the fast wind',
    what: 'Dark regions where the field opens into space and the corona drains away.',
    text: 'Over most of the Sun the field loops back down and holds the corona in. In a coronal hole it does not: the field lines reach out into space, and gas streams out along them as the fast solar wind. Losing gas all the time, a hole is thin, and thin gas glows faintly, so it looks dark. At the minimum of the cycle each pole has a large hole, one with outward field and one with inward. As the cycle rises they shrink and vanish, and smaller holes come and go at lower latitudes. A hole can last for months, and since the Sun turns once in about 27 days as seen from Earth, its stream of fast wind sweeps past Earth again and again at that interval.',
    facts: [['Fast wind, from holes', '500 to 800 km a second'], ['Slow wind, from the streamer belt', '300 to 500 km a second'], ['The Sun loses', 'over a million tons of gas a second this way'], ['Wind reaches Earth in', 'two to five days, the fast wind soonest']],
  },
  {
    id: 'corona', name: 'The corona', view: 'corona', w: 9, at: 'whole', size: 'millions of km',
    what: 'The Sun’s outer atmosphere: thin, vast, and far hotter than the surface below it.',
    text: 'The surface is about 5,800 K. The corona above it is 1 to 2 million. Heat does not flow from cold to hot, so something other than heat rising from below must be warming it, and after more than eighty years nobody has shown what. Energy carried up by the magnetic field is the only supply large enough; the argument is over how it gets turned into heat. One idea is a constant drizzle of flares too small to see singly (nanoflares); another is magnetic waves that shake the field and die away in the corona. Probably both happen. The corona has no outer edge: it thins into the solar wind, which blows past all the planets.',
    facts: [['Temperature', '1 to 2 million K; hotter over active regions'], ['Brightness', 'about a millionth of the disk’s, near the edge'], ['Its heat was found', 'around 1940, from light that only million-degree iron gives out'], ['Closest visit', 'Parker Solar Probe, about 6 million km above the surface, December 2024']],
  },
];

/** A sentence that changes with the cycle, for the chosen thing (or view). */
export function caption(id, s, view) {
  const R = s.R, ph = phaseName(s), few = R < 12;
  const lat = Math.round(s.spotLat);
  switch (id) {
    case 'granules': return 'The grain looks the same all through the cycle: the boiling is driven by heat from below, not by the magnetic field. Only inside a spot is it stopped.';
    case 'spots': return few ? 'Almost no spots now. The field wound up in the last cycle has been used, and the next cycle’s has not yet risen.'
      : s.tau < 1.6 ? `A new cycle has begun: its first spots are coming up far from the equator, near ${lat}°, while the last of the old cycle’s fade close to it.`
        : `New spots are coming up near ${lat}° north and south. Each year they appear closer to the equator, as the wound-up field that makes them sinks toward it.`;
    case 'faculae': return few ? 'With few magnetic regions there is little plage, and the Sun gives out its least light.' : `With this many magnetic regions the bright patches outweigh the dark spots: the Sun is about ${s.brighter.toFixed(2)}% brighter than at minimum.`;
    case 'field': return Math.abs(s.pole) < 0.25 ? 'The poles are swapping over. The following spots’ field has drifted poleward, canceled the old polar field, and is now building the opposite one.'
      : ph === 'near minimum' || few ? 'The field is at its simplest: outward at one pole, inward at the other, like a bar magnet. Winding it up starts the next cycle.'
        : `In the north the leading spot of each pair is ${leadSign(s.k) > 0 ? 'white (outward)' : 'black (inward)'}; in the south it is the other way round. One cycle on, both swap.`;
    case 'prominences': return Math.abs(s.pole) < 0.25 ? 'The crowns of filaments that ringed the poles have gone: they marked the edge of the old polar field, which has just been canceled.'
      : s.tau < s.rise ? 'A crown of filaments rings each pole, along the line between the old polar field and the new field drifting toward it. It climbs poleward as the cycle rises.' : 'Filaments lie along every line that divides outward field from inward: through each group of spots, and in long threads between old ones.';
    case 'loops': return few ? 'With no strong magnetic regions there are few bright loops; the corona is faint and even.' : `About ${Math.max(1, Math.round(s.visible * 2))} magnetic regions are on the Sun now, each with loops arching from its outward half to its inward half.`;
    case 'flares': return s.xPerYear < 0.7 ? 'A quiet Sun: with no large tangled regions, the biggest class of flare may not happen for a year or more.' : `Roughly ${round1(s.xPerYear)} flares of the biggest class in a year like this, nearly all from the few largest, most tangled groups of spots.`;
    case 'cmes': return s.cmePerDay < 0.8 ? 'About one mass ejection every few days now, mostly from filaments erupting on the quiet Sun.' : `About ${Math.round(s.cmePerDay)} mass ejections a day now, in all directions; only those aimed near Earth matter here.`;
    case 'holes': return Math.abs(s.pole) < 0.3 ? 'The polar holes have closed: with the polar field passing through zero there is no large patch of open field at either pole.'
      : `Each pole has a hole reaching about ${Math.round(s.holeEdge)}° from it, one with outward field and one with inward.${s.holes.some((h) => h.env > 0.5) ? ' Smaller holes at lower latitudes send fast wind toward the planets.' : ''}`;
    case 'corona': return s.belt < 40 ? 'Near minimum the corona is drawn out along the equator: closed loops there narrow into long streamers, and straight plumes fan from the open field at the poles.'
      : s.belt > 80 ? 'Near maximum the field is tangled at every latitude, so streamers stick out in all directions and the corona looks round and spiky.' : 'Between minimum and maximum: the belt of streamers is widening away from the equator as magnetic regions appear at higher latitudes.';
    default: return view === 'visible' ? (few ? 'A blank disk: at the bottom of the cycle weeks can pass without a single spot.' : `Spots sit in two belts either side of the equator, now near ${lat}°. Drag the time to watch the belts drift toward the equator.`)
      : view === 'ha' ? 'Bright plage marks each magnetic region; dark filaments are the same clouds that show as prominences at the edge.'
        : view === 'euv' ? 'Bright: closed loops full of hot gas over magnetic regions. Dark: holes where the field is open and the gas has drained away.'
          : view === 'mag' ? 'Each white-and-black pair is one loop of field breaking the surface. Compare the two hemispheres, then move on one cycle.'
            : 'The shape of the corona is the shape of the field. Move the cycle from minimum to maximum and watch the belt of streamers spread to the poles.';
  }
}

// ---------- flares ----------

/** The class of flare a region of this area (millionths of the hemisphere) can give: bigger groups, bigger flares. */
export function flareOf(g) {
  const logF = clamp(-5.6 + 1.25 * Math.log10(g.area / 100) + 0.8 * (g.seed - 0.3), -6.3, -3.2); // log10 watts per square meter
  const letter = logF >= -4 ? 'X' : logF >= -5 ? 'M' : 'C', base = letter === 'X' ? -4 : letter === 'M' ? -5 : -6;
  const n = 10 ** (logF - base);
  return { cls: `${letter}${n >= 10 ? Math.round(n) : n.toFixed(1)}`, letter, logF, erupts: letter === 'X' || (letter === 'M' && g.seed > 0.4) };
}
/** What is happening `sec` seconds into the drawn flare (it runs about 14 seconds), in real time. */
export function flareCaption(f, sec) {
  if (sec < 1.2) return `A flare of class ${f.cls}. Field lines pointing opposite ways have broken and rejoined; the flash, in every kind of light, reaches Earth 8 minutes 20 seconds later and can black out radio on the daylit side.`;
  if (sec < 5 || !f.erupts) return 'In the hour after: a row of new loops, heated to over 10 million K, marks where the field has rejoined. They cool and fade from the bottom row up.'
    + (f.erupts ? '' : ' Nothing was thrown off this time: the field above held.');
  return 'The field above did not hold: a bubble of gas and field is on its way out at up to 3,000 km a second. It crosses this view in hours, and would take one to three days to reach Earth.';
}

// ---------- the record ----------

// SILSO, 13-month smoothed monthly sunspot number, version 2.0: [cycle, start, start's number, maximum, its number].
export const CYCLES = [
  [1, 1755.12, 14.0, 1761.46, 144], [2, 1766.46, 18.6, 1769.71, 193], [3, 1775.46, 12.0, 1778.37, 264], [4, 1784.71, 15.9, 1788.12, 235],
  [5, 1798.29, 5.3, 1805.12, 82], [6, 1810.54, 0.0, 1816.37, 81], [7, 1823.37, 0.1, 1829.87, 119], [8, 1833.87, 12.2, 1837.21, 245],
  [9, 1843.54, 17.6, 1848.12, 220], [10, 1855.96, 6.0, 1860.12, 186], [11, 1867.21, 9.9, 1870.62, 234], [12, 1878.96, 3.7, 1883.96, 124],
  [13, 1890.21, 8.3, 1894.04, 147], [14, 1902.04, 4.5, 1906.12, 107], [15, 1913.54, 2.5, 1917.62, 176], [16, 1923.62, 9.3, 1928.29, 130],
  [17, 1933.71, 5.8, 1937.29, 199], [18, 1944.12, 12.9, 1947.37, 219], [19, 1954.29, 5.1, 1958.21, 285], [20, 1964.79, 14.3, 1968.87, 157],
  [21, 1976.21, 17.8, 1979.96, 233], [22, 1986.71, 13.5, 1989.87, 213], [23, 1996.62, 11.2, 2001.87, 180], [24, 2008.96, 2.2, 2014.29, 116],
  [25, 2019.96, 1.8, 2024.79, 161],
].map(([n, start, min, max, peak]) => ({ n, start, min, max, peak }));
export const RECORD = [1749, 2031];
/** The sunspot number in a real year, drawn from each cycle's start, peak and height (not the monthly counts). */
export function recordAt(year) {
  let s = 0;
  for (let i = 0; i < CYCLES.length; i++) {
    const c = CYCLES[i], end = CYCLES[i + 1]?.start ?? c.start + 11;
    if (year < c.start - 0.5 || year > end + 3) continue;
    // Around its own end a cycle's tail is cut off over a couple of years, so long cycles do not bleed into the next peak.
    s += cycleShape(year - c.start + 0.25, c.peak, c.max - c.start + 0.25) * (1 - smooth(end - 1.5, end + 1, year));
  }
  return s;
}
const NOTES = {
  1: 'The first numbered cycle: Rudolf Wolf, who worked out the sunspot number around 1850, started the count here.',
  3: 'One of the three strongest on record.',
  5: 'The first of two weak cycles known as the Dalton Minimum.', 6: 'The weakest numbered cycle, in the Dalton Minimum; 1816 was the “year without a summer”, though a volcano (Tambora) is what caused that.',
  9: 'The cycle in which Heinrich Schwabe announced, in 1843, that sunspots come and go about every ten years.',
  10: 'The cycle of the Carrington storm of 1859, months before its peak.',
  14: 'The weakest cycle of the twentieth century.',
  19: 'The strongest cycle on record. Its peak fell in the International Geophysical Year, which was timed for it.',
  23: 'Its falling years brought the Halloween storms of 2003 and the largest flare yet measured.',
  24: 'The weakest cycle in a hundred years, after the deepest minimum of the space age.',
  25: 'The current cycle. It was forecast to be as weak as the last and came in stronger; its peak brought the great storm of May 2024.',
};
export function cycleText(n) {
  const c = CYCLES.find((x) => x.n === n), next = CYCLES.find((x) => x.n === n + 1);
  const yr = (y) => Math.floor(y);
  return `<b>Cycle ${n}</b> · ${yr(c.start)} to ${next ? yr(next.start) : 'about 2030'}.<dl><div><dt>Peak</dt><dd>${yr(c.max)}, sunspot number ${c.peak}</dd></div><div><dt>Rise</dt><dd>${(c.max - c.start).toFixed(1)} years</dd></div><div><dt>Length</dt><dd>${next ? `${(next.start - c.start).toFixed(1)} years` : 'not over yet'}</dd></div></dl><p>${NOTES[n] ?? 'An ordinary cycle.'} The Sun and the chart are now set to its height, at its peak.</p>`;
}

// Real moments: each sets the cycle (its height and how far into it) and what to look at.
// Sources: SILSO for cycle dates; Carrington (1859, MNRAS 20, 13) and Hodgson (1859); ESA and NOAA on the flare of
// 4 November 2003 (X28 as measured, the detector saturated; about X40 to X45 by later estimates); NASA and
// Hayakawa et al. (2025, ApJ 979, 49) on May 2024 (region 13664, 2,761 millionths of the hemisphere on 14 May, twelve
// X-class flares from 8 to 15 May, the X8.7 on 14 May, the first G5 storm since 2003).
export const REAL = [
  {
    id: 'carrington', name: 'The Carrington flare, 1859', cycle: 10, year: 1859.67, feature: 'flares', view: 'visible',
    text: 'On 1 September 1859 Richard Carrington, drawing a huge group of spots, saw two beads of white light flare up inside it and fade within five minutes; Richard Hodgson saw it too. It is the first flare anyone recorded, and one of very few bright enough to see in ordinary light. The mass ejection that came with it reached Earth in 17.6 hours. Auroras were seen in the tropics and telegraph lines sparked and ran without their batteries.',
  },
  {
    id: 'halloween', name: 'The Halloween storms, 2003', cycle: 23, year: 2003.84, feature: 'flares', view: 'euv',
    text: 'Two years after the peak of cycle 23, three large groups of spots produced eleven X-class flares in under three weeks. The last, on 4 November, saturated the X-ray detectors at X28 and is judged to have been about X40 to X45: the strongest measured. It went off at the edge of the disk, so its blast missed Earth.',
  },
  {
    id: 'min2008', name: 'The deep minimum, 2008', cycle: 24, year: 2008.96, feature: null, view: 'visible',
    text: 'Between cycles 23 and 24 the Sun was blank on most days for two years running: the quietest it had been in about a century. The cycle that followed was the weakest in a hundred years, as the weak field at the poles had foretold: its strength at minimum is the most reliable predictor known of the next cycle’s height.',
  },
  {
    id: 'spot2014', name: 'The great spot of 2014', cycle: 24, year: 2014.81, feature: 'spots', view: 'visible', photo: 's-ar2192',
    text: 'In October 2014 region 12192 grew into the largest group of spots since 1990, about as wide as Jupiter and easy to see through eclipse glasses. It fired six X-class flares and, oddly, not one large mass ejection: the field arched over it was strong enough to hold everything down.',
  },
  {
    id: 'eclipse2019', name: 'An eclipse at minimum, 2019', cycle: 24, year: 2019.5, feature: 'corona', view: 'corona', photo: 's-eclipse',
    text: 'The total eclipse of 2 July 2019 crossed Chile within months of the minimum between cycles 24 and 25. The corona showed the minimum shape: long streamers along the equator and fine straight plumes over both poles.',
  },
  {
    id: 'may2024', name: 'The storm of May 2024', cycle: 25, year: 2024.36, feature: 'cmes', view: 'corona',
    text: 'Region 13664 grew over ten days to about fifteen Earths long, among the largest of the cycle, and fired twelve X-class flares in eight days. Several mass ejections left one after another, piled up on the way, and hit Earth together on 10 May: the strongest magnetic storm since 2003, with auroras seen as far south as Mexico and Florida. The last of the twelve, as the region reached the edge on 14 May, was the cycle’s largest flare to that date, an X8.7.',
  },
];

export const FACTS = [
  '<b>Never look at the Sun</b> without a filter made for it: it damages eyes in seconds, and through binoculars or a telescope at once. Every view on this page needs a filter or a spacecraft.',
  '<b>The cycle was found by a man looking for a planet.</b> Heinrich Schwabe counted spots every clear day from 1826, hoping to catch a planet inside Mercury’s orbit crossing the disk. In 1843 he reported instead that the number of spots rose and fell about every ten years.',
  '<b>For seventy years the spots nearly stopped.</b> From about 1645 to 1715, the Maunder Minimum, observers who were looking saw very few: some decades had fewer than an ordinary year has now. Why the cycle sometimes falters like this is not known.',
  '<b>Cycles are not all 11 years.</b> Numbered ones have lasted from 9.0 years to 13.6. This page draws every cycle as 11.',
  '<b>Helium was found here first.</b> In 1868 a yellow line nobody could match showed up in the light of prominences during an eclipse. Norman Lockyer put it down to a new element and named it after the Sun, helios; it was found on Earth in 1895.',
  '<b>The Sun’s axis leans 7.25°</b> from upright on Earth’s orbit, so we see a little more of its north pole in September and of its south in March.',
  '<b>Forecasts are still hard.</b> The official panel expected cycle 25 to peak near a sunspot number of 115. It reached 161.',
];

export const HONEST = 'Sizes on the Sun are to scale, and so are the corona’s reach and the ruler. Not to scale or simplified: every cycle is drawn 11 years long; groups of spots last three times longer than real ones so they can be followed; the Sun’s turning is slowed and is the same at every latitude; flares and eruptions are sped up from hours to seconds. Every cycle has the same shape and only its height changes (so a very strong one here ends early and leaves a longer quiet gap than real ones do); the two hemispheres keep step, where real ones can be a year or two apart; the poles are drawn reversing just after maximum, where real ones have reversed from a year before to two years after. The numbers of flares and eruptions and the change in total light are rough scalings of the sunspot number. The spots, loops and filaments are a random draw that follows the real rules, not a record of any real day. Loops, field lines and the corona’s rays are illustrations of where the field goes.';

export const LINKS = [['star?star=sun', 'Inside the Sun, and its whole life'], ['compare?view=sizes', 'The Sun beside other stars'], ['moon?r=e2024', 'The Sun covered by the Moon'], ['birth?m=1', 'How a star like it forms']];
