// The mergers page: what the encounter in sim.js means. Stages and their captions, the figures, the real
// pairs, the text. Pure: it runs in Node.
//
// Sources (checked by web search unless marked "from memory"):
//  - Toomre & Toomre 1972, ApJ 178, 623: tails and bridges are tides; a disk turning with the orbit throws
//    long tails, one turning against it hardly any. The method this page uses.
//  - Holmberg 1941, ApJ 94, 385: the first "simulation", 37 light bulbs per galaxy on a table.
//  - Lynds & Toomre 1976; Theys & Spiegel 1977: ring galaxies from a companion passing through the middle.
//  - Major and minor: the usual line is a mass ratio of 1 to 4 (e.g. Lotz et al. 2011), some use 1 to 3.
//  - Merger times: about 1 to 3 billion years from first pass, longer for a wide pass or a light companion
//    (Jiang et al. 2008; Boylan-Kolchin, Ma & Quataert 2008). This page's times are fitted to that, not derived.
//  - Starbursts: Mihos & Hernquist 1996 (gas driven to the center, from memory); Di Matteo et al. 2008, A&A 492,
//    31 (bursts above five times in about 15% of major encounters; their earlier work: a median of 3 to 4 times,
//    lasting 200 to 400 million years).
//  - Black holes: NANOGrav 15-year data (Agazie et al. 2023) and the European, Indian, Parkes and Chinese arrays:
//    evidence for a gravitational-wave background; pairs of giant black holes are the leading explanation, not
//    the only one.
//  - Arp 1966, ApJS 14, 1: 338 objects.
//  - Sanders & Mirabel 1996: the most luminous infrared galaxies are nearly all mergers. From memory.
//  - Milky Way and Andromeda: closing at about 110 km/s (van der Marel et al. 2012); first pass in about 4.5
//    billion years if it happens, and a glancing one (van der Marel et al. 2019, Gaia DR2); Sawala et al. 2025
//    (Nature Astronomy): about even odds that they do not merge within 10 billion years.
//  - The Mice: about 300 million light-years; seen about 160 million years after closest approach (Barnes &
//    Hibbard's models, as quoted in the 2002 Hubble release).
//  - The Antennae: distance disputed, 45 to 70 million light-years (Saviane et al. 2008: 13.3 Mpc; Schweizer et
//    al. 2008: 22 Mpc). Timing disputed too: older models, a few hundred million years after first pass; Karl
//    et al. 2010, just after a second.
//  - Whirlpool: models put NGC 5195 at a tenth to a half of its mass (Toomre & Toomre: a third; Theys and
//    Spinneker 2003: 0.3 with two passes; Dobbs et al. 2010: merging begins in a few hundred million years).
//  - Cartwheel: 500 million light-years; ring about 150,000 light-years across; the collision about 400
//    million years ago (NASA/ESA Webb release, 2022).
//  - Arp 220: about 250 million light-years; a trillion Suns of light, nearly all infrared; two centers about
//    1,200 light-years apart (Scoville et al. 1998: 1.0 arcsecond).
//  - NGC 7252: about 220 million light-years (ESO; its redshift gives 68 Mpc. NASA's older 300 million used a
//    smaller Hubble constant); merged roughly 600 million to a billion years ago
//    (Schweizer 1982; Hibbard & Mihos 1995; ESO).
//  - Sagittarius dwarf: Ibata, Gilmore & Irwin 1994. Its mass when it fell in is now put at 5e10 Suns or more with
//    its dark matter (Gibbons et al. 2017; Read & Erkal 2019), about 1 to 20, so the page gives no mass for it.
//    Gaia-Sausage-Enceladus: Helmi et al. 2018, Belokurov et
//    al. 2018; about 10 billion years ago, as the Milky Way page has it.

import { LY, KMS, MYR, T_END, T_PASS, DT, SNAP, FRAMES, clamp } from './sim.js';

export { LY, KMS, MYR, T_END, T_PASS, FRAMES, clamp };
export const FRAME_T = DT * SNAP;                       // time between stored frames
export const Q_MIN = 0.05, RP_MIN = 0.1, RP_MAX = 2.5;

/** How each disk can be set against the orbit. */
export const SPINS = [
  { id: 'with', i: 0, name: 'With', words: 'turning the same way as the orbit' },
  { id: 'against', i: 180, name: 'Against', words: 'turning against the orbit' },
  { id: 'across', i: 90, name: 'Across', words: 'standing across the other’s path' },
];
export const spinOf = (i) => SPINS.find((s) => Math.abs(s.i - i) < 30) ?? (i < 90 ? SPINS[0] : SPINS[1]);

const round = (x, sig = 2) => Number(x.toPrecision(sig));
const num = (x) => x.toLocaleString('en-US');
export const fmtLy = (u) => { const x = u * LY; return x < 1000 ? 'under 1,000 light-years' : `${num(round(x))} light-years`; };
/** A time on the slider, counted from first pass. */
export function fmtTime(t, sim) {
  const my = (t - (sim?.passes[0] ?? T_PASS)) * MYR, a = Math.abs(my);
  const size = a < 15 ? '' : a < 950 ? `${num(round(a, a < 100 ? 1 : 2))} million years` : `${round(a / 1000)} billion years`;
  return !size ? 'first pass' : `${size} ${my < 0 ? 'before' : 'after'} first pass`;
}
export const ratioWords = (q) => (q > 0.92 ? 'equal' : `1 to ${round(1 / q, 1 / q < 10 ? 2 : 2)}`);
export const major = (q) => q >= 0.25;

/** Whether the first pass goes through the main disk's middle with the disk standing across it: a ring galaxy. */
export const ringing = (set) => Math.abs(set.i1 - 90) < 30 && set.rp <= 0.4;

/** Where the story is at time t: an id, a title, and a caption that gives the cause. */
export function stageAt(sim, set, t) {
  const p = sim.passes, first = p[0] ?? T_PASS, f = clamp(Math.round(t / FRAME_T), 0, FRAMES - 1);
  const sep = sim.sep[f], rising = sim.sep[Math.min(FRAMES - 1, f + 1)] > sep;
  const big = major(set.q), near = p.findIndex((x) => Math.abs(t - x) < 1.1);
  const s1 = spinOf(set.i1), s2 = spinOf(set.i2), ring = ringing(set);
  if (sim.merged >= 0 && t >= sim.merged) {
    if (t < sim.merged + 7) {
      return { id: 'merge', title: 'Two centers become one', text: `The two centers have sunk together. While they did, the pull on every star kept changing direction faster than its orbit could follow, so orbits that were tidy circles are now scrambled in all directions. ${big ? 'In a real merger this is also when the gas, robbed of its spin, pours into the middle: a burst of new stars, and food for the central black holes, which settle together and begin to circle each other.' : 'The small galaxy’s center has reached the big one’s. Its stars were stripped off along the way and are strung around the big galaxy.'}` };
    }
    return big
      ? { id: 'remnant', title: 'The remnant', text: 'One galaxy, rounder and puffed up, with no thin disk left: stars now loop through it on tilted, stretched orbits, which is what an elliptical galaxy is. The last tails fall back over billions of years, leaving faint shells and plumes. Real remnants are scrambled more than this one, because the stars’ own gravity joins in. With its gas burned or blown out, the stars that are left grow old and the galaxy turns yellow-red. A gas-rich pair can keep enough to grow a new disk.' }
      : { id: 'remnant', title: 'The remnant', text: 'The big galaxy has survived. Its disk is still there, thicker and warmer than before, and the small galaxy’s stars now belong to its halo, some still strung in streams along the old orbit. This is how the Milky Way’s halo of old stars was built: it is largely the wreckage of small galaxies.' };
  }
  if (t < first - 1.1) {
    return { id: 'approach', title: 'Falling together', text: `Two galaxies bound by each other’s gravity, moving at ${num(round(sim.speed[f] * KMS))} km/s relative to each other and speeding up as they fall. Nothing shows yet: the tide one raises on the other depends on the cube of the distance, and they are still ${fmtLy(sep)} apart. When they do meet, almost no stars will hit each other. A galaxy is nearly all empty space; what collides is gravity, and gas.` };
  }
  if (near >= 0) {
    const nth = ['First', 'Second', 'Third', 'Fourth', 'Fifth'][near] ?? 'Another';
    if (near === 0 && ring) {
      return { id: 'pass', title: 'Straight through the middle', text: 'The companion drops through the disk near its center. For a moment its pull is added to the middle’s, and every star in the disk is drawn inward at once. Then it is gone, and they all swing back out together.' };
    }
    const why = near === 0
      ? `Each galaxy pulls the near side of the other harder than the far side, so both are stretched along the line between them. ${tailWords(s1, s2, set)}`
      : 'Each pass is slower than the last, because the two halos of dark matter drag on each other, and each throws off fresh stars.';
    return { id: 'pass', title: `${nth} pass`, text: `The centers pass ${fmtLy(sep)} apart at ${num(round(sim.speed[f] * KMS))} km/s. ${why}` };
  }
  if (ring && t < first + 9 && t < (p[1] ?? Infinity) - 1.1) {
    return { id: 'ring', title: 'A ring spreads outward', text: 'The stars that were pulled inward have rebounded, and where the ones heading out meet the ones still falling in, they bunch into a ring that travels outward like a ripple in a pond. It is a wave of crowding, not a ring of the same stars. In a real galaxy the gas piles up in it and forms stars, so the ring shines blue.' };
  }
  if (rising) {
    return { id: 'apart', title: 'Tails and bridges', text: `The stars pulled loose on the far side keep going and draw out into a tail; those on the near side reach toward the other galaxy as a bridge. They are thin because they are a sheet of disk seen stretching, and they last a long time: much of a tail falls back over billions of years. The galaxies themselves are slowing. ${sim.merged >= 0 || p.length > 1 ? 'Their halos, the wide clouds of dark matter each galaxy sits in, overlapped on the way through, and that drag took enough speed that they cannot escape each other.' : 'Their halos, the wide clouds of dark matter each galaxy sits in, dragged on each other on the way through, though with a pass this wide or a companion this light it takes a long time to bring them back.'}` };
  }
  return { id: 'back', title: 'Falling back', text: `The pair has turned around and is falling together again, ${fmtLy(sep)} apart. Why they come back: a galaxy moving through another’s dark halo pulls that matter into a wake behind it, and the wake pulls it backward. Astronomers call this dynamical friction. It turns the energy of the orbit into random motion of stars and dark matter, and it works best on a heavy companion, which is why, from the same orbit, big mergers finish sooner than small ones.` };
}

function tailWords(s1, s2, set) {
  const one = (s, who) => (s.id === 'with' ? `${who} turns the same way the other swings past, so its outer stars keep pace with the pull for a long time and are flung out in a long tail`
    : s.id === 'against' ? `${who} turns against the pass, so each star meets the pull only briefly and the disk is shaken but throws no long tail`
      : `${who} stands across the pass, so the pull warps it more than it stretches it`);
  if (s1.id === s2.id) return `${one(s1, 'Each disk').replace('its outer', 'its own outer')}.`;
  return `${one(s1, 'The main disk')}; ${one(s2, set.q > 0.92 ? 'the other' : 'the companion’s')}.`;
}

/** What this setting will end as, in a line. */
export function outcome(sim, set) {
  const big = major(set.q), when = sim.merged >= 0 ? `they become one about ${fmtTime(sim.merged, sim).replace(' after first pass', '')} after first pass` : `they are still circling when the slider ends, and would merge later${set.q < 0.15 ? ', for a companion this light perhaps only after many billions of years' : ''}`;
  const kind = set.q >= 0.5 ? 'A major merger: both disks are wrecked' : big ? 'A major merger, though a lopsided one: both disks are badly disturbed, and what is left may keep a thick disk' : 'A minor merger: the big disk survives and the small galaxy is pulled apart';
  return `${kind}; ${when}.${ringing(set) ? ' The pass through the middle sends a ring through the disk first.' : ''}`;
}

/**
 * New stars forming over time, as a multiple of the quiet rate: an illustration, not computed. It rises after
 * each pass (by more for a closer pass and a more equal pair) and most at the end, and each burst uses up gas.
 */
export function starbirth(sim, set) {
  const out = new Float32Array(FRAMES), strength = clamp(set.q * 1.6, 0.12, 1);
  let gas = 1;
  for (let f = 0; f < FRAMES; f++) {
    const t = f * FRAME_T;
    let boost = 0;
    sim.passes.forEach((p, k) => { const x = t - p - 1.2; boost += (k === 0 ? 1.6 : 2.6) * strength * Math.exp(-x * x / (x < 0 ? 0.6 : 7)); });
    if (sim.merged >= 0) { const x = t - sim.merged - 0.6; boost += 9 * strength * strength * Math.exp(-x * x / (x < 0 ? 1.2 : 5)); }
    out[f] = gas * (1 + boost);
    gas = Math.max(0.03, gas - out[f] * FRAME_T * (major(set.q) ? 0.0042 : 0.0012));
  }
  return out;
}

/** The figures beside the text. `flung` is the share of stars far outside both disks, counted from the frame. */
export function vitals(sim, set, t, flung) {
  const f = clamp(Math.round(t / FRAME_T), 0, FRAMES - 1), done = sim.merged >= 0 && t >= sim.merged;
  const passes = sim.passes.filter((p) => p <= t).length;
  return [
    ['Mass ratio', `${ratioWords(set.q)}<small>${major(set.q) ? 'a major merger: 1 to 4 or closer' : 'a minor merger: lighter than 1 to 4'}</small>`],
    ['Centers apart', done ? 'together' : `${fmtLy(sim.sep[f])}<small>the main disk is ${num(2 * LY)} across</small>`],
    ['Speed past each other', done ? 'none' : `${num(round(sim.speed[f] * KMS))} km/s<small>its stars circle at ${KMS} km/s</small>`],
    ['Close passes so far', `${passes}${done ? ', then merged' : ''}<small>${sim.merged >= 0 ? `one galaxy ${fmtTime(sim.merged, sim)}` : 'still two at the end of the slider'}</small>`],
    ['Stars thrown clear', `${flung < 0.005 ? 'none yet' : `${Math.round(flung * 100)}%`}<small>${done ? 'of their light, now the remnant’s loose outskirts: shells, plumes and old tails' : 'of their light, outside both disks: tails, bridges and plumes'}</small>`],
    ['Stars that collide', 'almost none<small>the gaps between stars are tens of millions of times their width</small>'],
  ];
}

export const HONEST = 'How this is computed, and what is not: each galaxy’s pull is one rigid lump, and the stars feel both lumps but not each other. That is enough for tails, bridges and rings, which are tides. It leaves out gas and the stars’ own gravity, so there are no new stars, and the remnant is less scrambled than a real one. The drag that makes the pair merge is set by hand to match the times that full simulations give. The curve of new stars is an illustration of the usual pattern. The real ones are set by eye to look like each pair: the moment shown is matched by look, so its date and the distance between the centers can differ from the real pair’s. Brightness is stretched, as in a long-exposure photograph, so faint tails show beside bright middles: a real tail is hundreds of times fainter than the middle of a disk.';

export const FACTS = [
  'In 1941 Erik Holmberg worked out a galaxy collision with 37 light bulbs for each galaxy on a table, using the brightness at each bulb as a stand-in for gravity, since both fall off as the square of distance.',
  'Alar and Juri Toomre settled what tails are in 1972, with a computer and a method like this page’s. Before that, some astronomers doubted gravity could draw out anything so thin.',
  'Halton Arp’s 1966 atlas of 338 “peculiar” galaxies was a puzzle book when it came out. Most of its oddities turned out to be galaxies meeting.',
  'The brightest galaxies in infrared light, with a trillion Suns or more of it, are nearly all late mergers: dust, heated by a burst of new stars and a feeding black hole, hides almost everything else.',
  'Typical mergers raise star formation only a few times over, and briefly. Bursts of ten times or more are the exception; they need a close, well-matched, gas-rich pair.',
  'When the galaxies merge, so in time do their central black holes. In 2023 pulsar-timing teams reported evidence for a background hum of gravitational waves, of the kind such pairs across the universe should make.',
  'The Milky Way has done this many times. Its last big merger was about 10 billion years ago; the Sagittarius dwarf galaxy is being pulled apart around it now, into a thin stream of stars that wraps right around the sky. This page cannot draw one so thin. A stream is narrow only when the small galaxy’s stars move slowly beside the speed of its orbit, as the real dwarf’s did, packed in the middle of its dark matter. The small galaxy here is a loose, fast-turning disk, and its debris comes off as a wide plume.',
  // A fact can be [text, photo id] to carry a photograph (src/data/photos.js).
  ['Long after a merger, stars that fell in on long, stretched orbits still swing out and back through the remnant, and they bunch up where they turn round, in nested shells. Fornax A, 65 million light-years away, is wrapped in them about 3 billion years after its merger began.', 'r-fornaxa'],
  'Andromeda is closing on the Milky Way at about 110 km/s. Whether they merge is no longer thought certain: a 2025 study gives about even odds that they have not within 10 billion years.',
];

// The real ones. q, rp, i1, i2 set the encounter; `at` picks the moment: [event, million years after it], where
// the event is 'pass' (first pass), 'pass2' (second), 'merged' or 'start'. All of the settings are loose matches
// by eye to the look of each pair and to published models, not fits.
export const REAL = [
  { id: 'mice', name: 'The Mice', q: 1, rp: 1.2, i1: 15, i2: 25, at: ['pass', 160], tilt: 62, az: 205, photo: 'm-mice',
    type: 'NGC 4676, two spirals', far: 'about 300 million light-years away',
    text: 'Two spirals of about the same mass, caught about 160 million years after their first close pass, by the models. Both turn the same way as they passed, so each has thrown a long tail; one is seen nearly edge-on and looks straight as a ruler. They will fall back and merge.' },
  { id: 'antennae', name: 'The Antennae', q: 1, rp: 1, i1: 20, i2: 30, at: ['pass2', 40], tilt: 40, az: 150, photo: 'm-antennae',
    type: 'NGC 4038 and 4039', far: '45 to 70 million light-years away; the distance is disputed',
    text: 'The nearest pair in the thick of it, and the first that the Toomres matched with a computer. Two long tails curve away from two disks that already overlap, where gas is colliding and forming stars in clusters by the thousand. Models disagree on the timing: a few hundred million years after first pass, or just after a second, which is what is drawn here.' },
  { id: 'whirlpool', name: 'The Whirlpool', q: 0.3, rp: 1.2, i1: 10, i2: 70, at: ['pass', 150], tilt: 25, az: 215, photo: 'g-m51',
    type: 'Messier 51 and NGC 5195', far: 'about 28 million light-years away',
    text: 'A big spiral and a companion with a tenth to a half of its mass, depending on the model. The companion’s pass is thought to be what sharpened the Whirlpool’s two arms and drew one of them out toward it. Models differ on whether it has passed once or twice.', link: ['galaxies?g=m51', 'The Whirlpool among the kinds of galaxy'] },
  { id: 'cartwheel', name: 'The Cartwheel', q: 0.3, rp: 0.14, i1: 90, i2: 40, at: ['pass', 300], tilt: 64, az: 12, photo: 'm-cartwheel',
    type: 'a ring galaxy', far: 'about 500 million light-years away',
    text: 'A smaller galaxy went straight through the middle of a large spiral about 400 million years ago, by the usual estimate; which of its neighbors did it is not settled. The outer ring, about 150,000 light-years across and still spreading, is where the wave it set off is squeezing gas into new stars. A second, inner ring follows it.' },
  { id: 'arp220', name: 'Arp 220', q: 1, rp: 0.8, i1: 30, i2: 150, at: ['merged', 0], tilt: 35, az: 30, photo: 'm-arp220',
    type: 'a late merger', far: 'about 250 million light-years away',
    text: 'Almost finished. The two centers are about 1,200 light-years apart, too close for this drawing to show as two, inside one cloud of dust that turns the light of a huge burst of new stars into infrared: about a trillion Suns of it, dozens of times the Milky Way’s whole output. It is the nearest galaxy of that kind.', link: ['active', 'What a feeding black hole looks like'] },
  { id: 'n7252', name: 'NGC 7252', q: 1, rp: 1, i1: 20, i2: 200, at: ['merged', 800], tilt: 45, az: 60, photo: 'm-n7252',
    type: 'a merger remnant, “Atoms for Peace”', far: 'about 220 million light-years away',
    text: 'One galaxy where there were two, something under a billion years after they merged. Its light already falls off from the center the way an elliptical’s does, but two long tails and loops of stars still show what happened. It is the standard example of a remnant on its way to being an elliptical.', link: ['galaxies?s=2', 'Elliptical galaxies'] },
  { id: 'andromeda', name: 'Milky Way and Andromeda', q: 1, rp: 2, i1: 60, i2: 130, at: ['start', 0], tilt: 50, az: 20, photo: 'g-m31',
    type: 'two large spirals, in the future', far: '2.5 million light-years apart now',
    text: 'The one we are in. The two are closing at about 110 km/s. If they meet, the first pass is about 4.5 billion years off and a glancing one, and the merger takes billions more. A 2025 study using Hubble and Gaia measurements found about even odds that they do not merge within 10 billion years: the pull of the Large Magellanic Cloud and Triangulum matters, and Andromeda’s sideways motion is poorly measured. The pass drawn here is one possibility, and the drawing starts late in the fall, with the two about 650,000 light-years apart and already moving fast.', link: ['galaxy', 'The Milky Way'] },
];

/** The slider time a real one's `at` means, for a finished run. */
export function timeFor(sim, at) {
  const [what, my] = at, first = sim.passes[0] ?? T_PASS;
  const base = what === 'start' ? 0 : what === 'pass2' ? (sim.passes[1] ?? first + 8) : what === 'merged' ? (sim.merged >= 0 ? sim.merged : T_END - 8) : first;
  return clamp(base + my / MYR, 0, T_END);
}
