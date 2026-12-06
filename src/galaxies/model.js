// The kinds of galaxy: Hubble's sequence as one slider.
//
// The slider's position `s` runs along the tuning fork: 0 to 7 are the ellipticals E0 to E7 (the number is how
// flattened it is), 8 is the lenticular S0, 9 to 12 are the spirals Sa, Sb, Sc, Sd, and 13 is the irregular.
// `bar` (0, 0.5 or 1) picks the prong: no bar, a weak one, a strong one. Everything the picture needs is a
// smooth function of those two numbers (`recipe`), so one class melts into the next as the slider moves.
//
// Sources (checked by web search, December 2026):
// - The scheme: Hubble (1926), "Extra-galactic nebulae"; the tuning fork and S0, Hubble (1936), "The Realm of
//   the Nebulae". The extension with weak bars (SAB), rings and the stages Sd, Sm, Im: de Vaucouleurs (1959).
//   Neither is a sequence in time (Buta's review, "Galaxy morphology", 2011/2013).
// - An elliptical's number is 10 × (1 − b/a) for the outline we see, so it depends on the direction we look from.
// - Trends along the sequence (bulge, gas, color, star formation): Roberts & Haynes (1994), "Physical parameters
//   along the Hubble sequence"; Kennicutt (1998) for star formation. They are averages with wide scatter, so the
//   page gives them in words. How tightly arms wind follows the class only weakly (Kennicutt 1981).
// - Bars: 56% of spirals strongly barred and 16% weakly in infrared light (Eskridge et al. 2000); about 30% look
//   strongly barred in visible light (de Vaucouleurs 1963).
// - Shares: about three quarters of bright nearby galaxies are spirals (the figures quoted run from 60 to 75%,
//   depending on the sample); counting dwarfs, irregulars and dwarf ellipticals far outnumber them.
// - Where they live: Dressler (1980), ellipticals and lenticulars dominate the crowded middles of clusters.
// - How ellipticals turn: Emsellem et al. (2011, ATLAS3D): 86% of early-type galaxies, 66% of the ellipticals,
//   rotate in an ordered way; the slow rotators are the giants.
// - Why arms: Dobbs & Baba (2014), "Dawes Review 4: Spiral structures in disc galaxies". Why ellipticals stopped
//   making stars: mergers, then heating by the central black hole (Ciotti & Ostriker's review; still argued over).
//   Both checked by another session, 2026-12-03.
// - Black holes: Kormendy & Ho (2013), about 0.5% of the mass of an elliptical or classical bulge.
// - How many: about 2 trillion over the history of the observable universe by extrapolating to faint dwarfs
//   (Conselice et al. 2016; Lauer et al. 2021, from New Horizons' sky brightness, argue for several times fewer); counts of what telescopes can see give 100 to 200 billion.
// - The real galaxies: types from de Vaucouleurs et al.'s Third Reference Catalogue (RC3); distances and widths
//   as given by NASA/ESA Hubble releases and the catalogs they cite, rounded. Where sources differ the page gives
//   a range (Messier 59: 50 to 60 million light-years; NGC 5866: 44 to 50; the Whirlpool: 23 to 31; NGC 1300:
//   61 to 69).

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
/** A value read off a list of [s, value] points, straight lines between them. */
function along(points, s) {
  if (s <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (s <= points[i][0]) { const [s0, v0] = points[i - 1], [s1, v1] = points[i]; return lerp(v0, v1, (s - s0) / (s1 - s0)); }
  }
  return points[points.length - 1][1];
}

export const S_MAX = 13;

/** What to draw at slider position s with bar strength bar. All of it is illustration, not measurement. */
export function recipe(s, bar) {
  const disk = clamp(s - 7); // 0 for an elliptical, 1 from S0 on
  return {
    s,
    // How flattened the ball of old stars really is (1 is a sphere).
    q: s <= 7 ? 1 - s / 10 : along([[7, 0.3], [8, 0.62], [13, 0.7]], s),
    // The share of the light in the ball (the whole galaxy for an elliptical, the bulge after that).
    ball: along([[7, 1], [8, 0.55], [9, 0.4], [10, 0.22], [11, 0.08], [12, 0.02], [13, 0]], s),
    ballSize: along([[0, 0.2], [7, 0.24], [8, 0.17], [9, 0.155], [10, 0.07], [11, 0.035], [13, 0.03]], s),
    disk,
    diskSize: along([[7, 0.3], [8, 0.2], [12, 0.215], [13, 0.2]], s),
    thick: along([[8, 0.03], [9, 0.022], [11, 0.016], [13, 0.045]], s),
    arms: along([[8, 0], [9, 0.6], [10, 0.8], [11, 0.9], [12, 0.75], [13, 0.1]], s),
    pitch: along([[8, 7], [9, 9], [10, 14], [11, 20], [12, 27], [13, 30]], s),
    // Extra, weaker arms: late spirals are less tidy.
    more: clamp((s - 10.6) / 1.2),
    young: along([[8, 0], [9, 0.1], [10, 0.26], [11, 0.45], [12, 0.6], [13, 0.75]], s),
    dust: along([[7, 0], [8, 0.3], [9, 0.6], [10, 1], [11, 0.9], [12, 0.55], [13, 0.3]], s),
    // How far the tidy pattern has broken up into clumps.
    lumpy: along([[11, 0], [12, 0.25], [13, 1]], s),
    bar: bar * clamp((s - 7.5) * 2),
  };
}

// ---------- names ----------

const SPIRAL = [[9, 'a'], [9.5, 'ab'], [10, 'b'], [10.5, 'bc'], [11, 'c'], [11.5, 'cd'], [12, 'd'], [12.5, 'm']];
/** The class at a slider position: its symbol, its family, and its name in words. */
export function classOf(s, bar) {
  if (s < 7.5) { const n = Math.min(7, Math.round(s)); return { family: 'elliptical', symbol: `E${n}`, words: n === 0 ? 'a round elliptical' : n >= 6 ? 'a very flattened elliptical' : 'an elliptical' }; }
  const B = bar >= 0.75 ? 'B' : bar >= 0.25 ? 'AB' : '';
  if (s < 8.5) return { family: 'lenticular', symbol: `S${B}0`, words: bar >= 0.75 ? 'a barred lenticular' : bar >= 0.25 ? 'a weakly barred lenticular' : 'a lenticular' };
  // Sm and Im, the "Magellanic" kinds, are told together: the tidy pattern has gone by Sm.
  if (s >= 12.75) return { family: 'irregular', symbol: `I${B}m`, words: 'an irregular' };
  if (s >= 12.25) return { family: 'irregular', symbol: `S${B}m`, words: 'a Magellanic spiral, nearly irregular' };
  let best = SPIRAL[0];
  for (const p of SPIRAL) if (Math.abs(p[0] - s) < Math.abs(best[0] - s)) best = p;
  const how = bar >= 0.75 ? 'a barred spiral' : bar >= 0.25 ? 'a weakly barred spiral' : 'a spiral';
  return { family: s < 10.26 ? 'early' : 'late', symbol: `S${B}${best[1]}`, words: how };
}

/** An elliptical's class from where we stand: its outline is rounder the nearer we look along its short axis. */
export function seenAs(q, tiltDeg) {
  const i = tiltDeg * Math.PI / 180, qa = Math.sqrt(q * q * Math.sin(i) ** 2 + Math.cos(i) ** 2);
  return Math.min(7, Math.round(10 * (1 - qa)));
}

// ---------- what changes along the sequence ----------

const WORDS = {
  bulge: [[7.5, 'all of it'], [8.75, 'about half'], [9.75, 'a third or so'], [10.75, 'about a fifth'], [11.75, 'under a tenth'], [12.75, 'almost none'], [99, 'none']],
  gas: [[7.5, 'almost none'], [8.75, 'very little'], [9.75, 'a few percent of the stars’ mass'], [10.75, 'about a tenth'], [11.75, 'a fifth or so'], [12.75, 'a fifth to a half'], [99, 'often as much as the stars']],
  born: [[7.5, 'almost none'], [8.75, 'very few'], [9.75, 'a trickle'], [10.75, 'steady'], [11.75, 'brisk'], [99, 'fast for its size']],
  color: [[8.75, 'yellow-red: old stars only'], [9.75, 'yellow, with a little blue in the arms'], [10.75, 'yellow middle, blue arms'], [11.75, 'mostly blue-white'], [99, 'blue: lit by young stars']],
};
const word = (list, s) => list.find(([to]) => s < to)[1];
/** Four meters, each 0 to 1 with a few words. Typical values: real galaxies of one class scatter widely. */
export function trends(s) {
  return [
    { id: 'bulge', name: 'Light from the central ball', at: along([[7, 1], [8, 0.55], [9, 0.4], [10, 0.22], [11, 0.08], [12, 0.02], [13, 0]], s), text: word(WORDS.bulge, s) },
    { id: 'gas', name: 'Cold gas to make stars from', at: along([[0, 0.02], [7, 0.02], [8, 0.05], [9, 0.14], [10, 0.3], [11, 0.5], [12, 0.7], [13, 0.95]], s), text: word(WORDS.gas, s) },
    { id: 'born', name: 'New stars', at: along([[0, 0.01], [7, 0.01], [8, 0.04], [9, 0.2], [10, 0.45], [11, 0.7], [12, 0.82], [13, 0.92]], s), text: word(WORDS.born, s) },
    { id: 'color', name: 'Color', at: along([[0, 0.03], [7, 0.05], [8, 0.1], [9, 0.3], [10, 0.5], [11, 0.72], [12, 0.85], [13, 0.95]], s), text: word(WORDS.color, s) },
  ];
}

// ---------- the text ----------

export const FAMILIES = {
  elliptical: {
    title: 'Elliptical galaxies',
    text: 'A smooth ball of old stars, round or stretched, with no disk and no arms. Almost all of its gas was used up or driven out long ago, so almost no new stars form and the whole galaxy has the yellow-red color of old stars. In the giants the stars do not circle together the way a disk’s do: each follows its own tilted, looping orbit, and the swarm holds its shape. Most smaller ellipticals do turn as a whole, though their stars’ orbits are far more mixed than a disk’s. Ellipticals include the largest galaxies known, and many of the smallest. Why: the big ones are thought to be built by galaxies merging, which scrambles their stars’ orbits so that no disk survives, and each merger’s burst of star formation uses up much of the gas. What has kept them from making stars since is less certain; the leading idea is that the central black hole keeps the remaining gas too hot to cool and collapse.',
    vitals: [
      ['The number', 'E0 is round, E7 the most flattened <small>ten times (1 − short width ÷ long width), for the outline we see</small>'],
      ['Stars', 'old: most formed over 8 billion years ago'],
      ['Gas', 'almost no cold gas <small>giant ones sit in thin gas at tens of millions of degrees, seen in X-rays</small>'],
      ['Sizes', 'from dwarfs of a few million stars to giants of a trillion'],
      ['Where', 'most common in the crowded middles of galaxy clusters'],
      ['How the big ones form', 'by galaxies colliding and merging <small>which scrambles orbits and disks</small>'],
      ['Share', 'roughly one bright galaxy in ten'],
    ],
    links: [['mergers?r=n7252', 'How mergers build them'], ['cluster?kind=globular', 'Old stars: a globular cluster'], ['compare?view=sizes', 'The black hole in Messier 87']],
  },
  lenticular: {
    title: 'Lenticular galaxies',
    text: 'A lens-shaped galaxy: a big central bulge and a flat disk, like a spiral, but with no spiral arms and very little gas, like an elliptical. Hubble put the class, S0, where the fork divides. Many look like spirals that stopped making stars: in a cluster, a spiral plowing through hot gas can have its own gas swept out, and its arms then fade within a few billion years. Others may be the remains of mergers. Which route matters most is still argued over.',
    vitals: [
      ['Symbol', 'S0, or SB0 with a bar <small>SAB0 with a weak one</small>'],
      ['Stars', 'old, like an elliptical’s'],
      ['Gas and dust', 'little; some keep a thin dust lane'],
      ['Seen edge-on', 'a thin disk through a bright bulge <small>face-on it is hard to tell from an elliptical</small>'],
      ['Where', 'common in clusters, less so among scattered galaxies'],
      ['Share', 'roughly one bright galaxy in five'],
    ],
    links: [['galaxy?part=disk', 'A disk, seen in the Milky Way']],
  },
  early: {
    title: 'Spiral galaxies, tightly wound',
    text: 'A flat, turning disk of stars, gas and dust with spiral arms, around a central bulge of old stars. The letters a to d sort spirals by three things that mostly go together: how big the bulge is, how tightly the arms are wound, and how sharply the arms break up into knots of young stars. At the “a” end the bulge is large and the arms are smooth and close-wound; there is gas, but not much, and stars form slowly. Why arms: in a turning disk, any small crowding of stars and gas is sheared into a trailing spiral and strengthened by its own gravity. Clean two-armed spirals usually have a bar or a passing neighbor driving them; patchy, many-armed ones are mostly arms that form and fade. A bar grows by itself in a disk heavy enough for its own pull to matter.',
    vitals: [
      ['Letters', 'Sa, Sab, Sb: large bulge, tight arms'],
      ['Bulge', 'old yellow stars, like a small elliptical'],
      ['Arms', 'where gas is squeezed and stars form <small>patterns that stars pass through, not fixed sets of stars</small>'],
      ['Disk', 'stars of every age, on near-circular orbits'],
      ['Bars', 'about two-thirds of spirals have one <small>counting weak bars, in infrared light</small>'],
      ['Share', 'spirals of all kinds are about two-thirds to three-quarters of bright galaxies'],
    ],
    links: [['galaxy?part=arms', 'Spiral arms, in the Milky Way'], ['galaxy?part=bar', 'A bar, in the Milky Way']],
  },
  late: {
    title: 'Spiral galaxies, loosely wound',
    text: 'Toward the “d” end of the spirals the bulge shrinks to almost nothing, the arms open out and break into patches, and more of the galaxy is still gas. These disks are making stars briskly, so they are bluer, dotted with pink clouds of glowing hydrogen around their youngest stars. They are also smaller on average. The Milky Way is at the start of this run: Sbc, with a bar.',
    vitals: [
      ['Letters', 'Sbc, Sc, Scd, Sd: small bulge, open arms'],
      ['Arms', 'often several, patchy and branching <small>“flocculent”, against the two clean arms of a “grand design” spiral</small>'],
      ['Gas', 'a tenth to a third of the stars’ mass'],
      ['Pink knots', 'hydrogen lit by newborn hot stars'],
      ['Bars', 'about two-thirds of spirals have one'],
      ['The Milky Way', 'SBbc: a barred spiral between b and c'],
    ],
    links: [['galaxy', 'The Milky Way'], ['nebula?kind=emission', 'Emission nebulae: the pink knots'], ['birth', 'How stars are born']],
  },
  irregular: {
    title: 'Irregular galaxies',
    text: 'No bulge, no tidy arms, no symmetry: a ragged patch of stars, gas and bright star-forming clouds. Most irregulars are small, rich in gas and poor in the heavy elements that stars make, as if they had barely begun. Many have an off-center bar and a hint of one arm, like the Large Magellanic Cloud. A few are larger galaxies pulled out of shape by a neighbor’s gravity. Counted one by one, small galaxies like these far outnumber the great spirals.',
    vitals: [
      ['Symbols', 'Sm and Im, the “Magellanic” spiral and irregular <small>with B for a bar; older lists say simply Irr</small>'],
      ['Gas', 'a fifth of the stars’ mass in the larger ones; in the small ones often more than the stars weigh'],
      ['Stars', 'forming fast for the galaxy’s size, in bursts'],
      ['Heavy elements', 'from half the Sun’s share down to a few hundredths'],
      ['Sizes', 'small: from a tenth of the Milky Way’s stars down to a ten-thousandth or less'],
      ['Nearest', 'the Magellanic Clouds, visible by eye from the south'],
    ],
    links: [['galaxy?part=halo', 'The Magellanic Clouds, beside the Milky Way'], ['birth', 'How stars are born']],
  },
};

export const HONEST = 'The galaxy drawn here is an illustration: dots placed by a recipe to give the usual look of each class. It is not a simulation, and not a portrait of any real galaxy, even when one is chosen (then only its class and its tilt toward us are set; how an elliptical is tilted cannot be measured, so a real one is drawn from the side, as flattened as it looks). Real galaxies of one class differ a great deal, and the trends on the right are averages with many exceptions. Classes shade into each other, sorting is done by eye, and astronomers often disagree by a step. Colors and brightness are for the eye.';

export const FACTS = [
  '<b>The tuning fork.</b> Edwin Hubble sorted galaxies by shape in 1926 and drew them as a fork in 1936: ellipticals along the handle, then two prongs of spirals, with and without a bar. He added S0 at the join as a guess, before good examples were known.',
  '<b>Not a life story.</b> Hubble called ellipticals “early” and spirals “late”, and the names stuck, but a galaxy does not move along the fork as it ages. If anything the traffic runs the other way: spirals that collide and merge can settle into an elliptical.',
  '<b>A matter of angle.</b> An elliptical’s number describes its outline from Earth, not its true shape. A flattened one seen along its short axis looks round. Turn the picture and watch the number change. Nothing flatter than E7 turns up: flatter than that, a galaxy has a disk.',
  '<b>More than two prongs.</b> In 1959 Gérard de Vaucouleurs added weak bars (SAB, between SA and SB), rings, and the stages Sd, Sm and Im. In his scheme the Milky Way is roughly SB(rs)bc and Andromeda SA(s)b.',
  '<b>Red and dead, blue and busy.</b> Plot color against brightness for a million galaxies and they fall into two groups: a red sequence of galaxies that have stopped making stars, mostly ellipticals and lenticulars, and a blue cloud that have not, mostly spirals and irregulars. The few in between seem to be shutting down.',
  '<b>Where they live.</b> In the packed middle of a galaxy cluster most galaxies are ellipticals and lenticulars. Out among scattered galaxies most are spirals. Crowding strips gas, and in smaller groups, where galaxies pass each other slowly, brings mergers. Both end star formation.',
  '<b>Bulges and black holes.</b> Nearly every galaxy with a bulge has a giant black hole at its center, and the bigger the bulge, the bigger the hole: a few thousandths of the mass of an elliptical, or of a bulge built the same way. Bulges grown slowly from a disk have smaller ones; the Milky Way’s is well under a thousandth. Messier 87’s, a giant elliptical’s, is about 1,500 times as heavy as the Milky Way’s.',
  '<b>How many.</b> Telescopes can make out 100 to 200 billion galaxies. Allowing for small faint ones in the young universe, one estimate from 2016 is about 2 trillion over all of history, many of which have since merged into larger ones. A 2021 measurement of how dark the sky is, from the New Horizons probe, suggests fewer: hundreds of billions.',
  '<b>Then and now.</b> The fork describes galaxies near us, which means galaxies today. Far away we see them as they were billions of years ago: smaller, clumpier, and harder to sort into these classes.',
];

// ---------- real galaxies ----------
//
// s, bar: where it sits on the fork. tilt: degrees from face-on, as we see it (an elliptical's is unknowable: the
// catalog's E number is its outline, so it is drawn from the side at that flattening). width: light-years across the
// bright part, rounded. The picture takes only the class and the tilt from these.

export const REAL = [
  { id: 'm87', photo: 'g-m87', name: 'Messier 87', s: 0.6, bar: 0, tilt: 90, type: 'E0 to E1, a giant', width: 130000, far: 'about 55 million light-years away',
    text: 'The giant at the middle of the Virgo cluster of galaxies, with about 12,000 globular clusters and the first black hole ever pictured, 6.5 billion times the Sun’s mass.', link: ['active?r=m87', 'Its black hole and jet, up close'] },
  { id: 'm32', photo: 'g-m32', name: 'Messier 32', s: 2, bar: 0, tilt: 90, type: 'cE2, a compact dwarf', width: 6500, far: '2.5 million light-years away',
    text: 'A small, dense elliptical circling the Andromeda galaxy. It may be the core of a larger galaxy that Andromeda stripped.' },
  { id: 'm59', photo: 'g-m59', name: 'Messier 59', s: 5, bar: 0, tilt: 90, type: 'E5', far: '50 to 60 million light-years away',
    text: 'One of the more flattened ellipticals of the Virgo cluster, with about 2,000 globular clusters.' },
  { id: 'n5866', photo: 'g-n5866', name: 'NGC 5866', s: 8, bar: 0, tilt: 88, type: 'S0, seen edge-on', width: 60000, far: '44 to 50 million light-years away',
    text: 'The Spindle galaxy: a lenticular seen almost exactly from the side, with a razor-thin lane of dust across a bright bulge.' },
  { id: 'sombrero', photo: 'g-sombrero', name: 'The Sombrero', s: 9, bar: 0, tilt: 84, type: 'Sa', width: 90000, far: 'about 31 million light-years away',
    text: 'Messier 104: a huge bulge and a dark ring of dust seen nearly edge-on. Its bulge is so large that some class it nearer an elliptical.' },
  { id: 'm31', photo: 'g-m31', name: 'Andromeda', s: 10, bar: 0, tilt: 77, type: 'Sb', width: 150000, far: '2.5 million light-years away',
    text: 'Messier 31, the nearest large galaxy and the farthest thing most people can see by eye. Wider than the Milky Way, with about as much mass.', link: ['galaxy?w=8000000', 'Where it is, from the Milky Way'] },
  { id: 'm51', photo: 'g-m51', name: 'The Whirlpool', s: 10.5, bar: 0, tilt: 22, type: 'Sbc, grand design', width: 75000, far: '23 to 31 million light-years away',
    text: 'Messier 51: two clean arms seen almost face-on, sharpened by a small companion galaxy passing behind it. The first galaxy in which spiral arms were seen, in 1845.' },
  { id: 'mw', photo: 'milkyway', name: 'The Milky Way', s: 10.5, bar: 1, tilt: 35, type: 'SBbc', width: 100000, far: 'we are inside it',
    text: 'Home: a barred spiral between b and c. We cannot see it from outside, so its class comes from mapping it from within.', link: ['galaxy', 'The Milky Way, in full'] },
  { id: 'n1300', photo: 'g-n1300', name: 'NGC 1300', s: 10.5, bar: 1, tilt: 35, type: 'SBbc', width: 110000, far: '61 to 69 million light-years away',
    text: 'The textbook barred spiral: a long straight bar with one arm springing from each end.' },
  { id: 'm33', photo: 'g-m33', name: 'Triangulum', s: 11.5, bar: 0, tilt: 54, type: 'Scd', width: 61000, far: 'about 2.8 million light-years away',
    text: 'Messier 33, the third spiral of our Local Group: almost no bulge, loose patchy arms, and star-forming clouds scattered across it.' },
  { id: 'lmc', photo: 'g-lmc', name: 'Large Magellanic Cloud', s: 12.6, bar: 1, tilt: 30, type: 'SBm, a Magellanic spiral', width: 32000, far: '160,000 light-years away',
    text: 'A companion of the Milky Way with an off-center bar and one ragged arm. It holds the Tarantula Nebula, the most active star nursery near us.', link: ['galaxy?part=halo', 'Where it is, beside the Milky Way'] },
  { id: 'smc', photo: 'g-smc', name: 'Small Magellanic Cloud', s: 13, bar: 1, tilt: 50, type: 'irregular, with a bar (cataloged as SB(s)m, peculiar)', far: '200,000 light-years away',
    text: 'The Large Cloud’s smaller companion, stretched and stirred by the pull of both its neighbors. Henrietta Leavitt found the Cepheid period–brightness law in its stars.', link: ['star?star=deltacep', 'A Cepheid: Delta Cephei'] },
];

export const MILKY_WAY_WIDTH = 100000;
