// What a collapsing clump of gas becomes, by its mass. Values are rounded
// textbook figures for gas with the Sun's composition.
//
// Temperatures and luminosities are zero-age main-sequence values. Times to
// reach the main sequence follow standard pre-main-sequence tracks (about 40
// million years for the Sun, about a billion for 0.1 Suns, about 100,000 for
// the heaviest). Shares of all stars are for main-sequence stars near the Sun
// today, from LeDrew (2001): M 76%, K 12%, G 7.6%, F 3.0%, A 0.61%, B 0.12%,
// O 0.00003%. Orion Nebula about 390 to 400 pc (Kounkel et al. 2017; Gaia);
// Eagle Nebula 1,740 pc (Kuhn et al., from Gaia DR2).

export const M_LO = 0.013; // 13 Jupiters: below this nothing fuses at all
export const M_HI = 60;

export const KINDS = [
  {
    id: 'bd', lo: 0.013, hi: 0.08, color: '#9a4a5a',
    title: 'A brown dwarf: almost a star',
    mapName: 'Brown dwarf', classes: 'L, T, Y', becomes: 'Brown dwarf',
    share: 'roughly 1 for every 4 or 5 stars',
    young: 'A young brown dwarf looks much like a small T Tauri star, with its own disk and even weak jets.',
    facts: [
      'The dividing line is about <b>0.08 Suns</b>, or 80 Jupiters. Below it the core never gets hot or dense enough to keep hydrogen fusing.',
      'Above about <b>13 Jupiters</b> a brown dwarf does fuse deuterium, a rare heavy form of hydrogen, for a few million years. Below that it counts as a planet.',
      'The first confirmed brown dwarfs, Teide 1 and Gliese 229B, were found in 1995.',
      'Astronomers tell young brown dwarfs from small stars by lithium: stars burn theirs away, brown dwarfs keep it.',
    ],
  },
  {
    id: 'm', lo: 0.08, hi: 0.5, color: '#e0603c',
    title: 'A red dwarf is born',
    mapName: 'Red dwarf', classes: 'M', becomes: 'Red dwarf (class M)',
    share: 'about 3 in every 4 stars',
    young: 'It is now a T Tauri star: visible at last, still shrinking, and flickering as gas falls onto it from the disk.',
    facts: [
      'Red dwarfs are convective all the way through, so they slide straight down the Hayashi track and never turn on to the Henyey track.',
      'They are slow at everything. The smallest take about a billion years just to settle on to the main sequence.',
      'Young red dwarfs flare violently, which matters for any planets forming close in.',
    ],
  },
  {
    id: 'sun', lo: 0.5, hi: 2, color: '#f0c070',
    title: 'A star like the Sun is born',
    mapName: 'Sun-like star', classes: 'K, G, F', becomes: 'Sun-like star',
    share: 'about 1 in 5 stars',
    young: 'It is now a T Tauri star: visible at last, still shrinking, and flickering as gas falls onto it from the disk.',
    facts: [
      '<b>T Tauri</b>, the star these are named after, was noticed in 1852 because its brightness kept changing.',
      'The Sun took about 40 to 50 million years to reach the main sequence. The oldest solids in the Solar System, found in meteorites, are 4.567 billion years old.',
      'Planets form in the leftover disk within the first few million years, before the young star’s wind and light clear the gas away.',
    ],
  },
  {
    id: 'mid', lo: 2, hi: 8, color: '#cfe0ff',
    title: 'A hot white star is born',
    mapName: 'Intermediate star', classes: 'A, B', becomes: 'Hot white or blue-white star',
    share: 'fewer than 1 in 100 stars',
    young: 'It is now a Herbig Ae/Be star, the heavier counterpart of a T Tauri star: hot, still wrapped in its disk, and not yet fusing hydrogen.',
    facts: [
      '<b>Herbig Ae/Be stars</b> are named after George Herbig, who picked them out in 1960.',
      'These stars spend little time on the Hayashi track. Most of their approach to the main sequence is sideways, along the Henyey track.',
      'Vega and Sirius formed this way. Vega still has a disk of dust around it.',
    ],
  },
  {
    id: 'big', lo: 8, hi: 60, color: '#8db4ff',
    title: 'A massive blue star is born',
    mapName: 'Massive star', classes: 'O, B', becomes: 'Massive blue star',
    share: 'fewer than 1 in 1,000 stars',
    young: 'A massive star forms so fast that it is already fusing hydrogen while gas is still falling onto it. It has no visible youth: by the time its cocoon clears it is on the main sequence.',
    facts: [
      'A massive star’s ultraviolet light strips the electrons from hydrogen for light-years around. The gas glows pink-red as they recombine: an <b>H II region</b>, such as the Orion Nebula.',
      'How they form at all was a puzzle, because their own light should push the infalling gas away. The answer is the disk: gas reaches the star through it, in the shadow.',
      'They end the party. Their winds, light and eventual supernovae blow the rest of the cloud away, and can also squeeze nearby gas into forming more stars.',
      'They live only millions of years, so they are always found close to where they were born.',
    ],
  },
];

export const COMMON_FACTS = [
  'A cloud collapses when it has more than its <b>Jeans mass</b>, the point where its gravity beats its gas pressure. Colder and denser gas has a lower Jeans mass, which is why stars form only in the coldest clouds.',
  'Star formation is wasteful: only a few percent of a cloud ends up in stars.',
  'The Milky Way makes only one or two Suns’ worth of new stars a year.',
  'The nearest large nursery is the <b>Orion Nebula</b>, about 1,300 light-years away. The Pillars of Creation are in the Eagle Nebula, about 5,700 light-years away.',
];

export const ACTS = [
  { name: 'A cold, dark cloud', when: () => 'drifting for millions of years',
    text: () => 'Stars begin in giant molecular clouds: mostly hydrogen molecules with about 1% dust, tens of light-years across, holding up to a million Suns of gas at 10 to 20 degrees above absolute zero. The cold matters. Warm gas pushes back too hard for gravity to gather it.' },
  { name: 'Collapse and fragmentation', when: () => 'about 100,000 to a million years',
    text: () => 'The cloud’s own weight, or a shove from a nearby supernova or a spiral arm of the galaxy, tips a region into collapse. As it falls in it breaks into hundreds of clumps, which is why stars are born in clusters and not alone.' },
  { name: 'Protostar', when: () => 'about 100,000 to 500,000 years',
    text: () => 'The center of the clump grows dense enough to trap its own heat. This hot core is a protostar. It shines because it is shrinking and gas is crashing onto it, not because of fusion, and it is hidden inside its dusty cocoon, visible only in infrared and radio.' },
  { name: 'Disk and jets', when: (o) => (o.kind.id === 'big' ? 'tens of thousands of years' : `most of the ${o.timeText} it takes`),
    text: (o) => `The clump was turning slowly, and as it shrinks it spins faster and flattens into a disk. Magnetic fields fling some of the gas out along the poles in twin jets at hundreds of kilometers a second. Where a jet strikes the cloud it makes a glowing knot called a Herbig–Haro object. ${o.kind.young}` },
  { name: 'First light', when: (o) => `${o.timeText} after the collapse began`,
    text: (o) => (o.kind.id === 'bd'
      ? 'This one never makes it. Its core stops heating up before hydrogen fusion can take hold, because electron degeneracy pressure halts the squeeze first. It glows dull red from leftover heat, then cools and fades for the rest of time.'
      : 'The core reaches about 10 million K and hydrogen begins fusing into helium. The pressure from that heat pushes outward exactly as hard as gravity pulls in, the shrinking stops, and the star settles onto the main sequence. Whatever is left of the disk can become planets.') },
];

// Zero-age main sequence: [mass, surface temperature in K].
const ZAMS_T = [[0.013, 1300], [0.05, 2100], [0.08, 2500], [0.2, 3200], [0.5, 3800], [0.8, 5000], [1, 5600], [1.5, 7000], [2, 9000], [3, 12000], [5, 17000], [10, 25000], [20, 35000], [60, 44000]];

function interp(table, x) {
  for (let i = 0; i < table.length - 1; i++) {
    const [x0, y0] = table[i], [x1, y1] = table[i + 1];
    if (x <= x1) {
      const t = Math.log(x / x0) / Math.log(x1 / x0);
      return y0 * Math.pow(y1 / y0, Math.min(1, Math.max(0, t)));
    }
  }
  return table[table.length - 1][1];
}

export const zamsT = (m) => interp(ZAMS_T, m);
export function zamsL(m) {
  if (m < 0.08) return 2e-4 * Math.pow(m / 0.08, 2.5); // a young brown dwarf, and falling
  if (m < 0.43) return 0.23 * Math.pow(m, 2.3);
  if (m < 2) return 0.7 * Math.pow(m, 4); // a newborn Sun is about 30% dimmer than today's
  return 1.2 * Math.pow(m, 3.5);
}

const CLASSES = [[30000, 'O'], [10000, 'B'], [7500, 'A'], [6000, 'F'], [5200, 'G'], [3700, 'K'], [2400, 'M'], [1300, 'L'], [0, 'T']];
export const spectralClass = (T) => CLASSES.find(([t]) => T >= t)[1];

export const kindOf = (m) => KINDS.find((k) => m < k.hi) || KINDS[KINDS.length - 1];

function span(y) {
  const sig = (x) => Number(x.toPrecision(2)).toLocaleString('en-US');
  if (y >= 1e9) return `${sig(y / 1e9)} billion years`;
  if (y >= 1e6) return `${sig(y / 1e6)} million years`;
  return `${sig(y)} years`;
}

/**
 * The path across the HR diagram from protostar to main sequence, as
 * [temperature, luminosity] points. Schematic: the shape is right, the
 * numbers are not a model.
 */
function track(m, T, L) {
  if (m < 0.08) return [[T * 1.25, L * 300], [T * 1.15, L * 20], [T, L], [T * 0.75, L * 0.05]];
  const hayashi = Math.min(4700, Math.max(2900, 4100 * Math.pow(m, 0.12)));
  if (T <= hayashi * 1.06) return [[T * 0.96, L * 300], [T * 0.98, L * 10], [T, L]];
  if (m >= 8) return [[T * 0.55, L * 0.5], [T * 0.8, L * 0.8], [T, L]];
  const drop = m > 3 ? 0.9 : 0.55; // how far below its final brightness it dips
  return [[hayashi * 0.97, L * (m > 3 ? 4 : 60)], [hayashi, L * drop], [T * 0.9, L * (drop + 1) / 2 * 1.1], [T, L]];
}

export function outcome(m) {
  const kind = kindOf(m);
  const T = zamsT(m), L = zamsL(m);
  const time = Math.max(1e5, 4e7 * Math.pow(m, m < 1 ? -1.4 : -2.4));
  return { kind, T, L, time, timeText: `about ${span(time)}`, spectral: spectralClass(T), track: track(m, T, L) };
}
