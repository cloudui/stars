// A Type Ia supernova: a white dwarf made of carbon and oxygen that is pushed
// to the point where the carbon ignites, and is destroyed.
//
// Two routes are shown. In the first a companion star feeds the dwarf (the
// single-degenerate route); in the second two white dwarfs spiral together and
// merge (the double-degenerate route). Which of them makes most Type Ia
// supernovae is not settled.
//
// Figures: the Chandrasekhar limit for a carbon–oxygen white dwarf is 1.44
// solar masses; carbon ignites at the center near 1.38 (models give 1.35 to
// 1.39), after a simmering phase that models put at a century to 10,000 years. Peak absolute
// magnitude about −19.3, reached about 18 days after the explosion; about 0.6
// solar masses of nickel-56 (half-life 6.1 days, then cobalt-56, 77 days);
// ejecta at roughly 10,000 km/s. White dwarf widths follow Nauenberg's (1972)
// mass–radius relation. The light curves are representative shapes drawn by
// hand from published templates, not fits to any one supernova. The simple
// rule used for mergers (explode at or above 1.38 together, otherwise not) is
// a simplification: lighter pairs may explode too, by a helium detonation on
// the surface.

export const LIMIT = 1.44;
export const IGNITE = 1.38;
export const ACT_ENDS = [0.4, 0.7, 1];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => t * t * (3 - 2 * t);

export const ROUTES = {
  feed: { name: 'Fed by a companion', slider: 'The white dwarf starts at', lo: 0.6, hi: 1.35, start: 1.0, boom: 0.35 },
  merge: { name: 'Two white dwarfs merge', slider: 'The two together weigh', lo: 1.0, hi: 2.4, start: 1.8, boom: 0.4 },
};

/** Width of a white dwarf in km. */
export function widthKm(M) {
  return 2 * 695700 * 0.0126 * M ** (-1 / 3) * Math.sqrt(Math.max(1e-4, 1 - (Math.min(M, 1.435) / LIMIT) ** (4 / 3)));
}

const NOTHING = {
  name: 'Nothing left',
  text: 'The whole white dwarf is blown apart at about 10,000 km a second. No neutron star, no black hole: nothing is left at the center. For weeks the cloud outshines 5 billion Suns, lit from inside by radioactive nickel decaying to cobalt and then to iron.',
};

const STORIES = {
  feed: {
    title: 'A white dwarf fed past its limit',
    acts: [
      { name: 'Feeding', when: 'millions of years',
        text: 'A swollen companion spills gas across the gap. It circles the white dwarf in a disk and settles on the surface. The dwarf grows heavier and, strangely, smaller: the more mass it holds, the harder gravity squeezes it.' },
      { name: 'Runaway', when: 'centuries of simmering, then about a second',
        text: 'Near 1.38 Suns the center is dense and hot enough to fuse carbon. In an ordinary star, heat makes the gas swell and cool, which keeps fusion steady. Degenerate matter does not swell when heated, so the burning runs away. A flame crosses the star in about a second and turns nearly half of it to nickel.' },
      { ...NOTHING, text: `${NOTHING.text} The companion survives. The blast strips some of its outer gas, but it is not blown away: with the dwarf gone, nothing holds it in orbit, so it carries on in a straight line at the speed it was circling.` },
    ],
  },
  merge: {
    title: 'Two white dwarfs merge and explode',
    acts: [
      { name: 'Spiraling together', when: 'millions to billions of years',
        text: 'Two white dwarfs in a close orbit give off gravitational waves, ripples in space that carry energy away. The orbit shrinks, slowly at first and then faster. The lighter dwarf is the larger of the two.' },
      { name: 'Torn apart and ignited', when: 'the last few minutes',
        text: 'The lighter, larger dwarf is pulled apart and wraps the heavier one in a hot disk. Together they hold more mass than a white dwarf can, the carbon ignites, and with nothing to hold the burning back it runs through the star in about a second.' },
      NOTHING,
    ],
  },
  quiet: {
    title: 'Two white dwarfs merge into one',
    acts: [
      { name: 'Spiraling together', when: 'millions to billions of years',
        text: 'Two white dwarfs in a close orbit give off gravitational waves, ripples in space that carry energy away. The orbit shrinks, slowly at first and then faster. The lighter dwarf is the larger of the two.' },
      { name: 'Merger', when: 'the last few minutes',
        text: 'The lighter, larger dwarf is pulled apart and settles onto the heavier one. Together they still hold less than a white dwarf can, so the carbon at the center does not ignite.' },
      { name: 'One heavier white dwarf', when: 'cooling for billions of years',
        text: 'No supernova. What is left is a single white dwarf: hot, spinning fast and strongly magnetic. Some odd stars, such as the R Coronae Borealis variables, may be mergers like this still settling down.' },
    ],
  },
};

/** Everything the page shows for a route, its mass setting and a point p (0..1) on the timeline. */
export function outcome(route, m, p) {
  const r = ROUTES[route];
  const a1 = clamp(p / ACT_ENDS[0]), a2 = clamp((p - ACT_ENDS[0]) / (ACT_ENDS[1] - ACT_ENDS[0])), a3 = clamp((p - ACT_ENDS[1]) / (1 - ACT_ENDS[1]));
  const heavy = route === 'merge' ? Math.min(0.55 * m, 1.3) : m, light = route === 'merge' ? m - heavy : 0;
  const explodes = route === 'feed' || m >= IGNITE;
  const story = STORIES[route === 'feed' ? 'feed' : explodes ? 'merge' : 'quiet'];
  const pBoom = ACT_ENDS[0] + (ACT_ENDS[1] - ACT_ENDS[0]) * r.boom; // where on the timeline the dwarf ignites or the two join
  const gone = explodes && p >= pBoom;
  let now; // the mass of the (heavier) white dwarf at this moment
  if (route === 'feed') now = m + (IGNITE - m) * ease(a1);
  else now = p >= pBoom ? m : heavy;
  // Days since the explosion: the first days get more of the timeline than the long fade.
  const day = gone ? 150 * ((p - pBoom) / (1 - pBoom)) ** 1.6 : 0;
  return { route, m, heavy, light, explodes, story, act: p < ACT_ENDS[0] ? 0 : p < ACT_ENDS[1] ? 1 : 2, a1, a2, a3, boom: r.boom, gone, now, day };
}

// Brightness against days since the explosion, as [day, absolute magnitude].
export const CURVE_IA = [[0.4, -11], [2, -14.6], [5, -16.9], [8, -18.0], [12, -18.9], [15, -19.2], [18, -19.3], [22, -19.15], [26, -18.8], [33, -18.2], [40, -17.6], [50, -17.0], [60, -16.6], [80, -16.3], [100, -16.0], [150, -15.3]];
// A common kind of core-collapse supernova (Type II-P) for comparison: fainter, with a plateau of about 100 days.
export const CURVE_II = [[0.4, -11], [2, -15.5], [5, -16.8], [10, -17.0], [30, -16.9], [60, -16.8], [90, -16.5], [100, -15.9], [110, -14.6], [150, -14.2]];

export function magAt(curve, day) {
  if (day <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    if (day <= curve[i][0]) {
      const [d0, m0] = curve[i - 1], [d1, m1] = curve[i];
      return m0 + ((m1 - m0) * (day - d0)) / (d1 - d0);
    }
  }
  return curve[curve.length - 1][1];
}

export const FACTS = [
  '<b>The limit.</b> A white dwarf is held up by electrons refusing to be packed any closer. Above 1.44 Suns that is not enough. Subrahmanyan Chandrasekhar worked the limit out in 1930, at the age of 19, and shared the 1983 Nobel Prize.',
  '<b>What “Type Ia” means.</b> Type I supernovae show no hydrogen in their light, and the “a” marks a strong line of silicon. A white dwarf has no hydrogen left to show. Types Ib and Ic are different: massive stars that lost their hydrogen and died by core collapse, like Type II.',
  '<b>Standard candles.</b> Nearly the same mass explodes each time, so each peaks at nearly the same brightness, and how faint one looks tells how far away it is. In 1998 two teams used them to find that the expansion of the universe is speeding up (Nobel Prize, 2011).',
  '<b>Brighter ones fade more slowly.</b> This is the Phillips relation (1993), and it is what makes them precise enough to measure distances with.',
  '<b>Where iron comes from.</b> Each one makes about 0.6 Suns of nickel-56, which decays to cobalt-56 (half-life 6 days) and then to iron-56 (77 days). A large share of the iron in the Earth, and in your blood, was made this way.',
  '<b>Seen from Earth.</b> The supernova of 1006 was the brightest ever recorded, bright enough to cast shadows. Tycho’s of 1572 and Kepler’s of 1604 were also Type Ia, and Kepler’s is the last supernova seen in our own galaxy.',
  '<b>A nova is not a supernova.</b> In a nova only the hydrogen piled on the surface burns. The white dwarf survives and can do it again, as in <a href="binary?pair=tcrb">T Coronae Borealis</a>.',
];
