// Active galaxies: a giant black hole being fed, and what that looks like from each side.
//
// Three numbers and a choice decide everything on the page: the black hole's mass, how fast it is fed (as a share
// of the Eddington limit), the angle we see it from, and whether it drives jets. The sizes of its parts are
// computed from the first two. The names astronomers give it come from all four.
//
// Sources, checked by web search 2026-12-04 unless marked "from memory":
// - Eddington limit: 1.26e38 erg/s per Sun of mass (pure hydrogen, light pushing on electrons). Standard.
// - Efficiency: the share of mc² released by gas falling to the innermost stable orbit, from `holeGeometry`
//   (Bardeen, Press & Teukolsky 1972). A spin of 0.67 is assumed throughout, which gives the usual 10%.
// - Disk temperature: the thin disk of Shakura & Sunyaev (1973): T(r) = [3GMṀ/(8πσr³) · (1 − √(r_in/r))]^¼,
//   computed, not read from a table. Real disks appear to be a few times larger than this at a given color
//   (microlensing and reverberation results; from memory), so the outer disk here is on the small side.
// - Broad-line region: Bentz et al. (2013): log(R / light-day) = 1.527 + 0.533 log(λL5100 / 1e44 erg/s), from
//   41 active galaxies with measured light echoes. L5100 is taken as the total light / 9.26 (Richards et al.
//   2006; from memory). Later surveys (SDSS-RM) find many shorter lags, so this is a typical value, not a law.
// - Dust: half of Nenkova et al. (2008), whose formula is: the nearest dust survives at 0.4 pc · (L / 1e45 erg/s)^½ for grains that boil
//   at 1,500 K. Echo measurements (Kishimoto et al. 2007; Koshida et al. 2014) find it 2 to 3 times closer.
//   NGC 1068's has been imaged at 0.24 pc (GRAVITY Collaboration 2020). The torus's outer size (12 times the
//   inner here) is a drawing: ALMA finds NGC 1068's about 10 pc across.
// - Narrow-line region: sizes grow with brightness (Bennert et al. 2002: as L^0.5; Greene et al. 2011: L^0.22)
//   and level off near 7 to 10 kpc in the brightest quasars (Hainline et al. 2013, 2014). Here 3,000
//   light-years · (L / 1e44)^⅓, capped at 25,000: rough, and the page says so.
// - Thin disk to hot flow: below about a hundredth of the limit the bright thin disk gives way to a hot, faint,
//   puffed-up flow (reviews: Yuan & Narayan 2014, from memory; "≲ 0.01" in several papers found by search).
//   Where the broad-line clouds and torus vanish is argued over (Elitzur & Ho 2009; Nicastro et al. 2003). The
//   page fades them between a thousandth and a hundredth and says the place is not settled.
// - Seyfert or quasar: the line is a convention, blue absolute magnitude −23 (Schmidt & Green 1983). Here it is
//   put at 1e45 erg/s of total light, about 260 billion Suns.
// - Radio-loud share: about one in ten optically chosen quasars (Kellermann et al. 1989; Urry & Padovani 1995),
//   rising with black hole mass.
// - Sides: the dividing angles (10 degrees for a blazar, 55 for the torus) are typical round values; real tori
//   are clumpy, so near the edge it is a matter of chance. From memory, standard in unified models
//   (Antonucci 1993; Urry & Padovani 1995).
// - The real ones: see the comment above REAL.

import { GM_KM, holeGeometry } from '../data/remnants.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const log10 = Math.log10;

// ---------- units ----------

export const LY_KM = 9.4607e12, AU_KM = 1.495979e8, PC_LY = 3.2616, LD_LY = 1 / 365.25;
const L_SUN = 3.828e33; // erg/s
const C_KMS = 299792.458;

// ---------- the ranges of the controls ----------

export const M_LO = 1e5, M_HI = 1e11;       // Suns
export const LAM_LO = 1e-9, LAM_HI = 1;     // share of the Eddington limit
export const SPIN = 0.67;
export const GEO = holeGeometry(SPIN);
export const ETA = GEO.efficiency;          // about 0.10
export const BLAZAR_DEG = 10, TORUS_DEG = 55;
export const QUASAR_ERG = 1e45;
export const MILKY_WAY_SUNS = 3e10;         // the light of all its stars, roughly (2 to 5e10 in the literature)
export const W_MAX = 4e6;                   // widest view, light-years

// ---------- everything computed from mass and feeding ----------

/** m: Suns. lam: light as a share of the Eddington limit. jet: bool. jetLy, hostLy, hostS: set by a real one. */
export function nucleus({ m, lam, jet, jetLy, hostLy, hostS }) {
  const L = lam * 1.257e38 * m;                         // erg/s
  const rg = GM_KM * m / LY_KM;                         // GM/c², light-years
  // How much of a bright thin disk there is: 1 above a hundredth of the limit, 0 below a thousandth.
  const thin = smooth(log10(lam) + 3);
  // Everything named or stated uses one line, the middle of that fade; only the drawing fades.
  const bright = thin >= 0.5;
  const quiet = lam < 1e-7;
  // Gas eaten, Suns a year, if a tenth of its mass-energy leaves as light.
  const eats = L / (ETA * 5.66e46);
  // The thin disk's temperature scale, kelvin (cgs).
  const rin = GEO.isco * 1.4766e5 * m, mdot = L / (ETA * 8.988e20);
  const tStar = (3 * 6.674e-8 * 1.989e33 * m * mdot / (8 * Math.PI * 5.670e-5 * rin ** 3)) ** 0.25;
  // Never closer than 144 GM/c², where the clouds would circle at 25,000 km/s: no broader lines are seen (Laor 2003,
  // from memory). This only bites for the heaviest black holes fed slowly.
  const blr = Math.max(10 ** (1.527 + 0.533 * log10(L / 9.26 / 1e44)) * LD_LY, 144 * rg);
  // Half of Nenkova et al.'s 0.4 pc, since echoes find the dust two to three times closer than their formula.
  const sub = 0.2 * Math.sqrt(L / 1e45) * PC_LY;
  const nlr = Math.min(25000, 3000 * (L / 1e44) ** (1 / 3));
  // The drawn disk ends a third of the way to the broad-line clouds, or where it has cooled to 1,000 K if that is
  // nearer (cool enough for dust to form), and never inside 60 GM/c².
  const diskOut = Math.max(60 * rg, Math.min(0.35 * blr, GEO.isco * rg * (tStar / 1000) ** (4 / 3)));
  const big = m >= 3e8;
  return {
    m, lam, jet, L, suns: L / L_SUN, rg, thin, bright, quiet, eats,
    horizon: GEO.horizon * rg, isco: GEO.isco * rg,
    tStar, tMax: 0.488 * tStar,
    diskOut, hot: 100 * rg,
    blr, vBlr: C_KMS * Math.sqrt(rg / blr),
    sub, torusOut: 12 * sub,
    nlr,
    // The galaxy around it: giant holes live in ellipticals, smaller ones mostly in spirals.
    hostS: hostS ?? (big ? 2 : 10), hostLy: hostLy ?? (big ? 150000 : 100000),
    // Jets: drawn to a typical length unless a real one sets it. Strongly fed ones end in bright lobes.
    jetLy: jetLy ?? (bright ? 250000 : 120000), lobes: bright,
  };
}

/** The thin disk's temperature at r (in units of GM/c²), kelvin. */
export function diskT(n, r) {
  const x = r / GEO.isco;
  return x <= 1 ? 0 : n.tStar * x ** -0.75 * (1 - Math.sqrt(1 / x)) ** 0.25;
}

/** How much brighter the jet coming toward us looks than the one going away, for gas at 98% of light speed. */
export function jetRatio(tiltDeg) {
  const b = 0.98 * Math.cos(tiltDeg * Math.PI / 180);
  return ((1 + b) / (1 - b)) ** 2.6;
}

// ---------- what it is called ----------

export const CLASSES = {
  quiet: {
    name: 'A quiet galaxy', short: 'quiet', color: [70, 80, 110],
    text: 'Nearly every large galaxy has a giant black hole at its center, and most of them are like this one: starved. A trickle of thin, hot gas falls in and turns almost none of its energy into light. From outside, the galaxy’s middle looks like any other crowd of old stars. The black hole is found only by the orbits of the stars around it. Why so little light: gas this thin cannot cool, so it carries its heat with it across the horizon.',
  },
  low: {
    name: 'Low-luminosity active nucleus', short: 'low-luminosity nucleus', color: [150, 112, 70],
    text: 'A black hole fed slowly. The gas is too thin to settle into a bright disk, so it falls in as a hot, puffed-up cloud that glows faintly for its mass, and the nucleus shows only weak, narrow lines of lightly ionized gas. Astronomers call most of these LINERs (low-ionization nuclear emission-line regions). About a third of nearby galaxies have one. With no thick ring of dust around it, it looks much the same from every side.',
  },
  seyfert1: {
    name: 'Seyfert 1 galaxy', short: 'Seyfert 1', color: [120, 160, 235],
    text: 'A galaxy, usually a spiral, with a starlike point at its center that can rival all its stars. We look over the rim of the dusty ring, straight at the hot disk and the fast clouds near it, so its spectrum has broad lines as well as narrow ones. Why “1”: Carl Seyfert described these bright-cored galaxies in 1943; later they were split into those with broad lines (type 1) and those without (type 2).',
  },
  seyfert2: {
    name: 'Seyfert 2 galaxy', short: 'Seyfert 2', color: [176, 120, 82],
    text: 'The same engine as a Seyfert 1, seen from the side. The dusty ring is in the way, so the disk and the fast clouds are hidden and the center looks dim. What gives it away is farther out: gas above and below the ring, lit by the hidden disk, glowing in narrow lines. Some of the hidden light also bounces off that gas toward us, which is how the broad lines were finally found in one of these.',
  },
  quasar: {
    name: 'Quasar', short: 'quasar', color: [150, 190, 255],
    text: 'A Seyfert 1 turned up until the center outshines the whole galaxy, often a hundred times over. Through a telescope it is a single point, like a star, which is where the name comes from: “quasi-stellar”. The galaxy around it is lost in the glare. All that light comes from a disk no bigger than our Solar System’s outer reaches. Nothing else known shines this steadily and this brightly.',
  },
  quasar2: {
    name: 'Hidden quasar', short: 'hidden quasar', color: [196, 132, 78],
    text: 'A quasar seen through its own dust: astronomers call it a type 2 quasar. In visible light the center is dark and the galaxy looks almost ordinary. But the dust soaks up the quasar’s light and glows with it in infrared, strong X-rays get through, and gas thousands of light-years out is lit by a source we cannot see. These were predicted from the sideways view of Seyferts long before many were found, in the 2000s.',
  },
  radio: {
    name: 'Radio galaxy', short: 'radio galaxy', color: [150, 110, 190],
    text: 'A galaxy, nearly always a giant elliptical, whose slowly fed black hole puts more of its power into jets than into light. The center is faint for its mass and shows only weak lines, but the two jets carry energy far beyond the galaxy and light up huge clouds that glow in radio waves. Astronomers call these low-excitation radio galaxies. Most have jets that are brightest near the galaxy and fade outward (class FR I).',
  },
  bllac: {
    name: 'BL Lac object', short: 'BL Lac', color: [205, 150, 255],
    text: 'A weakly fed radio galaxy seen straight down its jet. Gas in the jet moves at nearly the speed of light, and that squeezes its glow into a narrow beam, so from in front the jet looks thousands of times brighter and drowns out everything else: no lines in the spectrum, just a smooth glow that flickers within hours. It is one of the two kinds of blazar. The first, BL Lacertae, was cataloged in 1929 as a variable star.',
  },
  blrg: {
    name: 'Broad-line radio galaxy', short: 'broad-line radio galaxy', color: [140, 150, 240],
    text: 'A Seyfert 1 with jets: a strongly fed black hole in a galaxy, usually an elliptical, seen from over the dust’s rim so the broad lines show, with two jets that end in bright radio lobes far outside the galaxy. Turn the feeding up and it is called a radio-loud quasar.',
  },
  nlrg: {
    name: 'Narrow-line radio galaxy', short: 'narrow-line radio galaxy', color: [186, 116, 150],
    text: 'A strongly fed black hole with jets, seen from the side. The dust hides the disk and the fast clouds, so only narrow lines show, but the jets do not care about the dust: they run out both sides to two bright lobes of radio-glowing gas, each ending in a hot spot where the jet hits the thin gas between galaxies (class FR II). Seen from over the rim, this would be a radio-loud quasar.',
  },
  rlq: {
    name: 'Radio-loud quasar', short: 'radio-loud quasar', color: [165, 175, 255],
    text: 'A quasar with jets. About one quasar in ten has them; the rest are “radio-quiet”. Why some black holes launch strong jets and others, fed just as hard, do not is still not known. The hole’s spin and the magnetic field carried in by the gas are the leading ideas. The jet coming toward us looks far brighter than the one going away, so often only one is seen.',
  },
  fsrq: {
    name: 'Blazar', short: 'blazar', color: [215, 170, 255],
    text: 'A radio-loud quasar seen straight down its jet. The jet’s gas comes at us at nearly the speed of light, which squeezes its glow into a narrow beam and makes it look thousands of times brighter than it is. That glare swamps the disk, flickers within hours and reaches gamma rays. The quasar’s broad lines can still be picked out under it, which separates this kind (a flat-spectrum radio quasar) from a BL Lac object.',
  },
};

/** The class for a nucleus `n` seen `tilt` degrees from its axis. */
export function classify(n, tilt) {
  const bright = n.bright, pole = n.jet && tilt < BLAZAR_DEG, hidden = bright && tilt > TORUS_DEG, q = n.L >= QUASAR_ERG;
  if (n.quiet && !n.jet) return 'quiet';
  if (!bright) return n.jet ? (pole ? 'bllac' : 'radio') : 'low';
  if (!n.jet) return hidden ? (q ? 'quasar2' : 'seyfert2') : (q ? 'quasar' : 'seyfert1');
  if (pole) return 'fsrq';
  if (hidden) return 'nlrg';
  return q ? 'rlq' : 'blrg';
}

/** Three short reasons for the name: feeding, view, jets. */
export function reasons(n, tilt) {
  const feed = n.quiet ? 'starved' : !n.bright ? 'fed slowly' : n.L >= QUASAR_ERG ? 'fed hard, outshines its galaxy' : 'fed well';
  const view = !n.bright ? (n.jet && tilt < BLAZAR_DEG ? 'seen down the jet' : 'no dust ring to hide it')
    : n.jet && tilt < BLAZAR_DEG ? 'seen down the jet' : tilt > TORUS_DEG ? 'seen through the dust' : 'seen over the dust’s rim';
  return `${feed} · ${view} · ${n.jet ? 'jets' : 'no jets'}`;
}

// ---------- numbers in words ----------

const sig = (x, s = 2) => Number(x.toPrecision(s));
const nf = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 6 });
/** A big count in words. */
export function big(x, s = 2) {
  const units = [[1e15, ' quadrillion'], [1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million'], [1, '']];
  for (let i = 0; i < units.length; i++) {
    if (x < units[i][0] && i < units.length - 1) continue;
    const v = sig(x / units[i][0], s);
    // Rounding can carry a figure up into the next unit (999.6 billion is a trillion).
    if (i > 0 && v * units[i][0] >= units[i - 1][0]) return `${nf(v * units[i][0] / units[i - 1][0])}${units[i - 1][1]}`;
    return `${nf(v)}${units[i][1]}`;
  }
}
/** A length given in light-years, in the unit that suits it. */
export function fmtLen(ly, s = 2) {
  const km = ly * LY_KM, au = km / AU_KM;
  if (au < 0.2) return `${big(km, s)} km`;
  if (au < 150) return `${nf(sig(au, s))} AU`;
  if (ly < 0.2) { const d = ly / LD_LY; return d < 1.5 ? `${nf(sig(d * 24, s))} light-hours` : `${nf(sig(d, s))} light-days`; }
  return `${big(ly, s)} light-year${sig(ly, s) === 1 ? '' : 's'}`;
}
export const fmtMass = (m) => `${big(m, m >= 1e9 ? 2 : 2)} Suns`;
export function fmtLam(lam) {
  if (lam >= 0.00095) return `${nf(sig(lam * 100, 1))}% of its limit`;
  const words = { 4: 'ten-thousandth', 5: 'hundred-thousandth', 6: 'millionth', 7: 'ten-millionth', 8: 'hundred-millionth', 9: 'billionth' };
  let e = -Math.floor(log10(lam) + 1e-9), lead = sig(lam * 10 ** e, 1);
  if (lead >= 10) { lead = 1; e -= 1; }
  if (e <= 3) return '0.1% of its limit';
  return lead === 1 ? `a ${words[e]} of its limit` : `${lead} ${words[e]}s of its limit`;
}
function fmtEats(n) {
  const e = n.eats;
  if (e >= 300) return `${nf(sig(e / 365.25, 1))} Sun${sig(e / 365.25, 1) === 1 ? '' : 's'} a day`;
  if (e >= 0.02) return `${nf(sig(e, 1))} Sun${sig(e, 1) === 1 ? '' : 's'} a year`;
  const earths = e * 333000;
  if (earths >= 0.5) return `${nf(sig(earths, 1))} Earth${sig(earths, 1) === 1 ? '' : 's'} a year`;
  const moons = earths * 81.3;
  if (moons >= 0.5) return `${nf(sig(moons, 1))} Moon${sig(moons, 1) === 1 ? '' : 's'} a year`;
  return `one Moon every ${big(sig(1 / moons, 1), 1)} years`;
}
const fmtK = (t) => (t >= 9.5e5 ? `${nf(sig(t / 1e6, 1))} million K` : `${nf(sig(t, 1))} K`);

/** The figures beside the text. */
export function vitals(n) {
  const vs = n.suns / MILKY_WAY_SUNS;
  const versus = vs >= 1.5 ? `${big(sig(vs, 1), 1)} times all the Milky Way’s stars` : vs >= 0.15 ? `${vs >= 0.7 ? 'about as much as' : `${nf(sig(vs * 100, 1))}% of`} all the Milky Way’s stars` : vs >= 1e-4 ? `a ${vs >= 0.03 ? 'tenth' : vs >= 0.003 ? 'hundredth' : 'thousandth'} or less of the Milky Way’s stars` : 'less than one bright star cluster';
  const out = [
    ['Light, all kinds', `${big(n.suns, 1)} Suns <small>${versus}</small>`],
    ['Swallows', `${!n.bright ? 'at least ' : ''}${fmtEats(n)} <small>${!n.bright ? 'hot gas hides most of what falls in' : `${Math.round(ETA * 100)}% of it leaves as light`}</small>`],
    ['Black hole', `${fmtLen(2 * n.horizon)} wide <small>${compare(2 * n.horizon)}</small>`],
  ];
  if (n.bright) {
    out.push(['Disk, at its hottest', `${fmtK(n.tMax)} <small>heavier black holes have cooler disks</small>`]);
    out.push(['Fast clouds', `${nf(sig(n.vBlr, 1))} km/s <small>${fmtLen(n.blr)} out</small>`]);
    out.push(['Nearest dust', `${fmtLen(n.sub)} out <small>closer in, it boils away</small>`]);
  } else {
    out.push(['Disk', 'none <small>the gas is too thin to form one</small>']);
    out.push(['Fast clouds', 'none <small>no bright disk to raise them</small>']);
    out.push(['Dust ring', 'none <small>so every side looks alike</small>']);
  }
  return out;
}

// Familiar lengths, light-years.
export const KNOWN = [
  ['the Sun’s width', 1.3914e6 / LY_KM], ['the Moon’s orbit', 768800 / LY_KM], ['Mercury’s orbit', 2 * 0.387 * AU_KM / LY_KM],
  ['Earth’s orbit', 2 * AU_KM / LY_KM], ['Jupiter’s orbit', 10.4 * AU_KM / LY_KM], ['Neptune’s orbit', 60.1 * AU_KM / LY_KM],
  ['the Sun to its nearest star', 4.25], ['the Orion Nebula', 24], ['the Milky Way’s disk', 100000], ['here to Andromeda', 2.5e6],
];
function compare(ly) {
  let best = null;
  for (const k of KNOWN.slice(0, 6)) if (!best || Math.abs(log10(ly / k[1])) < Math.abs(log10(ly / best[1]))) best = k;
  const r = ly / best[1];
  if (r > 0.8 && r < 1.25) return `about ${best[0]}`;
  if (r >= 1.25) return `${nf(sig(r, r < 10 ? 2 : 1))} times ${best[0]}`;
  return `${r > 0.4 ? 'half' : r > 0.28 ? 'a third of' : r > 0.17 ? 'a fifth of' : 'a tenth of'} ${best[0]}`;
}

// ---------- the parts, from the inside out ----------

/** The rungs of the ladder: each part, its size in words, how wide a view shows it, and whether it is there. */
export function parts(n) {
  const on = n.bright;
  return [
    { id: 'hole', name: 'Black hole', size: `${fmtLen(2 * n.horizon)} wide`, view: 46 * n.rg, there: true },
    on ? { id: 'disk', name: 'Disk of gas', size: `${fmtLen(2 * n.diskOut)} wide`, view: 2.7 * n.diskOut, there: true }
      : { id: 'disk', name: 'Hot, thin gas', size: `${fmtLen(2 * n.hot)} wide`, view: 3.2 * n.hot, there: true },
    { id: 'blr', name: 'Fast clouds', size: on ? `${fmtLen(n.blr)} out` : 'none', view: Math.max(3.1 * n.blr, 8 * n.diskOut), there: on },
    { id: 'torus', name: 'Dust ring', size: on ? `from ${fmtLen(n.sub)} out` : 'none', view: 16 * n.sub, there: on },
    { id: 'nlr', name: 'Slow clouds', size: n.quiet ? 'none' : `to ${fmtLen(n.nlr, 1)}`, view: Math.max(2.3 * n.nlr, 7 * n.torusOut), there: !n.quiet },
    { id: 'galaxy', name: 'Its galaxy', size: `${fmtLen(n.hostLy)} wide`, view: 1.45 * n.hostLy, there: true },
    { id: 'jets', name: 'Jets', size: n.jet ? `${fmtLen(n.jetLy)} each` : 'none', view: Math.max(2.5 * n.jetLy, 2.6 * n.hostLy), there: n.jet },
  ];
}

/** What you are looking at, at this scale, and why it is like that. */
export function caption(id, n, tilt) {
  const on = n.bright, hidden = on && tilt > TORUS_DEG;
  const veil = hidden ? ' From this side the dust ring is in the way, so none of this can be seen directly; it is drawn dimmed.' : '';
  switch (id) {
    case 'hole': return `The black hole: ${fmtMass(n.m)} inside a horizon ${fmtLen(2 * n.horizon)} wide, ${compare(2 * n.horizon)}. A black hole’s width grows in step with its mass, so the heaviest are wider than the planets’ orbits. The dark middle is its shadow, about two and a half times the horizon’s width, because gravity bends passing light inward.${on ? ' The disk stops short of the horizon: inside a last stable orbit, gas can no longer circle and drops straight in.' : ''}${veil}`;
    case 'disk': return on
      ? `The accretion disk. Gas cannot fall straight in: it has sideways motion, so it settles into a flat, spinning disk, and friction within the disk heats it as it spirals inward. That heat is the light of a quasar: about ${Math.round(ETA * 100)}% of the infalling mass turned to energy, against 0.7% for the fusion that powers stars. Its inner edge is at ${fmtK(n.tMax)} and shines in ultraviolet${n.tMax > 4e5 ? ' and soft X-rays' : ''}; farther out it cools through blue and white to red. The colors drawn are the computed temperatures. It is drawn smooth because a disk like this is dense and opaque, like the surface of a star, not thin and wispy like a nebula; how rough or patchy that surface is, nobody has seen.${veil}`
      : `No disk. Fed this slowly, the gas is too thin to cool, so it stays hot (billions of degrees) and puffed up into a ball, and most of its heat is carried into the hole and never becomes light. That is why a black hole can be this heavy and this dim.${n.quiet ? ' The one at the center of our own galaxy is like this.' : ''}`;
    case 'blr': return on
      ? `The broad-line region: clouds of gas about ${fmtLen(n.blr)} out, close enough to circle at ${nf(sig(n.vBlr, 1))} kilometers a second. The disk’s ultraviolet makes them glow at the exact colors of hydrogen and other elements, but their speed smears each color out (toward blue from clouds approaching, toward red from those receding), so the lines in the spectrum come out ${n.vBlr < 2000 ? 'only moderately broad. A small black hole fed hard is like this; astronomers call it a narrow-line Seyfert 1' : 'broad'}. A brighter disk lights clouds farther out, so the region is larger. They are probably gas lifted off the disk itself.${veil}`
      : 'No fast clouds here. They seem to be gas lifted off a bright disk by its own light; with no bright disk there is nothing to raise them, and the broad lines are missing from the spectrum. Just where they vanish as feeding drops is not settled.';
    case 'torus': return on
      ? `The dust ring, usually called the torus. Closer than ${fmtLen(n.sub)} the disk’s light boils dust grains away, so the dust starts there, at about 1,500 K, and glows in infrared. It is thick enough to block visible and ultraviolet light, so what an observer sees depends on the side: from within about ${TORUS_DEG} degrees of the axis, the disk and fast clouds; from nearer the plane, only dust. It is drawn as clumps because it seems to be clumpy, and more a slow wind than a tidy doughnut. Its shape is the least certain part of this picture.`
      : 'No dust ring. A faint nucleus does not seem to keep one, perhaps because the ring is itself a wind driven by a bright disk. So a weakly fed nucleus is not hidden from any side, and the angle we see it from matters only if it has a jet.';
    case 'nlr': return n.quiet ? 'No glowing clouds: the nucleus gives off too little ultraviolet to light the galaxy’s gas.'
      : on ? `The narrow-line region: ordinary gas clouds of the galaxy, out to roughly ${fmtLen(n.nlr, 1)}, lit by the nucleus. The dust ring shades everything near its plane, so the light escapes as two cones along the axis, and only gas inside the cones glows. Out here orbits are slow, a few hundred kilometers a second, so the lines stay narrow. The green is the true color of its strongest line, from oxygen. This region is too big for the dust ring to hide, so it is seen from every side, which is how a hidden nucleus is found.`
        : `Gas within roughly ${fmtLen(n.nlr, 1)} of the center, lit weakly by the nucleus. With no dust ring to shade it, the glow is not confined to cones. The lines it gives are narrow and come from lightly ionized gas, the signature of a low-luminosity nucleus. In some galaxies old stars, not the black hole, may be what lights gas like this.`;
    case 'galaxy': {
      const vs = n.suns / MILKY_WAY_SUNS;
      return `The galaxy around it${n.hostS < 7.5 ? ', here a giant elliptical: the heaviest black holes live in the largest galaxies, with a few thousandths of the mass of the ball of stars around them' : ''}. ${n.jet && tilt < BLAZAR_DEG ? 'From this side a jet points straight at us, and its beamed light outshines the galaxy’s middle.' : !on ? (vs > 0.3 ? `Even fed this slowly, a black hole this heavy gives off ${vs > 3 ? `${big(sig(vs, 1), 1)} times` : 'about as much as'} the light of all the stars, but spread from radio waves to X-rays, with no blue glare from a disk.` : 'From here the nucleus is one faint point among the stars.') : hidden ? 'From this side the dust hides the nucleus, and the galaxy looks almost ordinary.' : vs > 3 ? `The nucleus gives off ${big(sig(vs, 1), 1)} times the light of all the stars, from a region too small to see at this scale. That is why the first quasars were taken for stars.` : vs > 0.3 ? 'The nucleus is a starlike point that rivals the light of all the stars.' : vs > 0.03 ? 'The nucleus is a starlike point with roughly a tenth of the light of all the stars.' : 'The nucleus is a bright starlike point, though the stars together far outshine it.'} The disk and dust ring near the black hole are not lined up with the galaxy: their tilt is set by whatever gas fell in last, and jets come out at any angle to the galaxy’s own disk.`;
    }
    default: return n.jet
      ? `The jets: two thin streams of charged particles thrown out along the axis at nearly the speed of light, steered by magnetic fields near the black hole. They reach ${fmtLen(n.jetLy)} from the center, far outside the galaxy${n.lobes ? ', and end where they ram into the thin gas between galaxies, at a hot spot, then spill back into two great lobes' : ': narrow at first, then slowing and spreading into plumes'}. They shine by electrons spiraling in magnetic fields, mostly in radio waves, so their color here is chosen. ${tilt < 88 ? `The one coming toward us looks far brighter than the one going away, though the two are alike: motion this fast throws light forward. For gas at 98% of the speed of light, a typical figure, seen from here, about ${big(sig(jetRatio(tilt), 1), 1)} times brighter.` : 'Seen exactly from the side, the two look alike.'} The ${n.lobes ? 'lobes' : 'plumes'} move slowly, so both show.`
      : 'No jets. About nine in ten strongly fed black holes are like this: at most a weak, short outflow. Why a few launch jets that reach millions of light-years is not known; the hole’s spin and the magnetic field carried in by the gas are the leading ideas.';
  }
}

// ---------- the spectrum ----------

const NARROW = [[3727, '[O II]', 0.25, 0.9], [3869, '', 0.12, 0.1], [4861, '', 0.1, 0.25], [4959, '', 0.33, 0.12], [5007, '[O III]', 1, 0.36],
  [6300, '[O I]', 0.06, 0.3], [6548, '', 0.1, 0.33], [6563, '', 0.3, 0.75], [6583, 'Hα, [N II]', 0.3, 1], [6724, '', 0.15, 0.6]];
const BROAD = [[1216, 'Lyα', 1], [1549, 'C IV', 0.5], [1909, 'C III]', 0.2], [2798, 'Mg II', 0.3], [4340, '', 0.12], [4861, 'Hβ', 0.3], [6563, 'Hα', 1.1]];
const DIPS = [[3934, 0.3, 14], [3968, 0.28, 14], [4304, 0.1, 12], [5175, 0.14, 22], [5893, 0.1, 14]];
export const WL = [1100, 7000];

/** The light we would receive, spread out by wavelength: brightness (0 to 1) at N points, and the lines to name. */
export function spectrum(n, tilt, N = 320) {
  const cls = classify(n, tilt), on = n.thin, hidden = n.bright && tilt > TORUS_DEG, pole = n.jet && tilt < BLAZAR_DEG;
  // The nucleus against the stars around it, in visible light, as a spectrograph pointed at the galaxy's middle
  // would take it (so the stars count for less than the whole galaxy's would).
  const A = n.quiet ? 0 : 2 * (n.suns / 3e10) * (0.1 + 0.9 * on);
  const cont = A * on * (hidden ? 0.02 : 1), broad = A * on * (hidden ? 0.012 : 1), narrow = n.quiet ? 0 : Math.max(A * (0.05 + 0.95 * on) * 0.9, 0.03);
  const jetGlow = pole ? 40 * Math.max(A, 0.02) + 3 : 0;
  // A broad line's width: clouds orbiting at vBlr smear it by about 1.5 times that speed, edge to edge.
  const fw = 1.5 * n.vBlr / C_KMS / 2.355, y = new Float32Array(N);
  let top = 0;
  for (let i = 0; i < N; i++) {
    const w = WL[0] + (WL[1] - WL[0]) * i / (N - 1);
    // Old stars: little ultraviolet, a step up at 4,000 angstroms, and dark lines.
    let star = 0.07 + 0.93 * smooth((w - 2600) / 2600) * (0.62 + 0.38 * smooth((w - 3850) / 250));
    for (const [c, d, s] of DIPS) star *= 1 - d * Math.exp(-0.5 * ((w - c) / s) ** 2);
    let f = star + cont * (w / 4000) ** -1.5 + jetGlow * (w / 4000) ** -1;
    for (const [c, , hi] of BROAD) { const s = Math.max(fw * c, 14); f += broad * hi * 0.55 * (4000 / c) ** 0.6 * Math.exp(-0.5 * ((w - c) / s) ** 2); }
    for (const [c, , hi, lo] of NARROW) f += narrow * (lo + (hi - lo) * on) * 3.2 * Math.exp(-0.5 * ((w - c) / 9) ** 2);
    y[i] = f; top = Math.max(top, f);
  }
  for (let i = 0; i < N; i++) y[i] /= top;
  const labels = [];
  const seen = (amp) => amp / top > 0.05;
  if (!pole || on >= 0.5) for (const [c, name, hi] of BROAD) if (name && seen(broad * hi * 0.55 * (4000 / c) ** 0.6)) labels.push([c, name, 'broad']);
  for (const [c, name, hi, lo] of NARROW) if (name && seen(narrow * (lo + (hi - lo) * on) * 3.2) && !(c === 6583 && labels.some((l) => l[1] === 'Hα'))) labels.push([c, name, 'narrow']);
  const said = {
    quiet: 'Only starlight: the smooth glow of old stars, with dark lines where their atmospheres absorb. Nothing here says a black hole is present.',
    low: 'Starlight, with a few weak narrow bright lines on top. Lines from lightly ionized gas ([N II], [O I]) are strong beside [O III]: the mark of a low-luminosity nucleus.',
    seyfert1: 'A blue glow from the disk, rising toward the ultraviolet, with broad lines from the fast clouds and narrow ones from the slow clouds on top. The broad lines are what make it type 1.',
    seyfert2: 'The galaxy’s starlight with strong narrow lines, [O III] above all. No blue glow and no broad lines: the dust hides both. It takes ultraviolet from a hot disk to make [O III] this strong, so the disk is there.',
    quasar: 'The disk’s blue glow and broad lines swamp the starlight entirely. In a distant quasar the expansion of the universe shifts these ultraviolet lines into visible light, which is how most are found.',
    quasar2: 'Narrow lines of great strength over faint starlight, and nothing else: no blue glow, no broad lines. The lines’ power tells how bright the hidden source must be.',
    radio: 'Starlight and a few weak lines, like a low-luminosity nucleus. The jets hardly show in visible light: this galaxy’s power is in radio waves.',
    bllac: 'A smooth, featureless glow from the jet, beamed at us, drowning the starlight and any lines. With no lines to measure, even the distance to a BL Lac object can be hard to find.',
    blrg: 'Blue glow, broad lines and narrow lines, as in a Seyfert 1. The jets add little in visible light from this angle.',
    nlrg: 'Starlight and strong narrow lines, as in a Seyfert 2: the dust hides the rest.',
    rlq: 'A quasar’s spectrum: blue glow and broad lines over everything. From this angle the jet adds only a little.',
    fsrq: 'The jet’s smooth glow, beamed at us, with the quasar’s broad lines still showing faintly through it.',
  }[cls];
  return { y, labels, said, cls };
}

// ---------- the page's fixed text ----------

export const HONEST = 'What is computed: the black hole’s width, the light and the gas it takes, the disk’s temperatures, and the distances of the fast clouds and the nearest dust, from published relations that real galaxies miss by two or three times either way (the dust’s is set to half its formula’s value, because measured dust lies closer). What is drawn: the shapes. No telescope has pictured most of this; the layout is the “unified model”, worked out from spectra and from how light echoes outward, and its dust ring in particular is argued over. The slow clouds’ reach and the jets’ length are rough or typical, and the galaxy is the kinds-of-galaxy page’s drawing. Brightness is set for the eye at each zoom: the real range is far too wide to show. Light bends near the black hole as it would with no spin. The names are sorted by rule here; real ones overlap, and the dividing lines (what counts as a quasar, where the dust ring ends) are conventions or averages.';

export const FACTS = [
  '<b>One engine, many names.</b> Seyfert galaxies (1943), radio galaxies (1950s), quasars (1963) and blazars were found separately, by different kinds of telescope, and named as different things. The idea that they are one kind of object seen from different sides and fed at different rates came together in the 1980s and 1990s.',
  '<b>Why black holes.</b> Quasars flicker within days, so the source can be no bigger than light-days across: the size of a solar system, outshining a galaxy. Nothing but gas falling toward a black hole gets that much light from so small a place.',
  '<b>The limit.</b> The light pouring out pushes on the gas falling in. At the Eddington limit the push equals gravity’s pull, and feeding chokes itself. Both weaken with distance in the same way, so the limit depends only on the black hole’s mass: about 33,000 Suns of light for each Sun of mass. Some black holes seem to beat it for a while.',
  '<b>The hidden lines.</b> In 1985 Robert Antonucci and Joseph Miller looked at NGC 1068, a Seyfert 2, in polarized light, which picks out light that has bounced. The bounced light had broad lines. A Seyfert 1 was in there, behind the dust, lighting gas that acts as a mirror.',
  '<b>Faster than light?</b> Blobs in the jets of 3C 273 and Messier 87 appear to cross the sky at several times the speed of light, up to about fifteen in 3C 273. It is an illusion: a blob moving almost straight at us nearly keeps up with its own light, so the journey looks compressed.',
  '<b>The record.</b> The brightest known quasar, J0529−4351, shines like 500 trillion Suns. Its black hole, about 17 billion Suns, swallows roughly a Sun a day. Its light set out 12 billion years ago; it was first logged in 1980 as a star.',
  '<b>Mostly long ago.</b> Quasars were most common 10 to 11 billion years ago, when galaxies were rich in gas and colliding often. Each black hole shines like this for only tens of millions of years in all, perhaps in many short bursts. Today most are quiet or barely fed, <a href="galaxy?part=center">ours</a> included.',
  '<b>Ours was active.</b> Two bubbles of hot gas, each about 25,000 light-years tall, stand above and below the center of the Milky Way. They were found in gamma rays in 2010, and may be left from an outburst of Sagittarius A* a few million years ago, or from a burst of star formation near it. Which is still argued over.',
  '<b>Why it matters to galaxies.</b> Jets and winds from the center heat or drive out the gas a galaxy would make stars from. That is the leading explanation for why <a href="galaxies?s=2">giant ellipticals</a> stopped forming stars, and perhaps why a black hole’s mass tracks the mass of the stars around it.',
];

// ---------- real ones ----------
//
// Masses, feeding and angles, with their sources (checked by web search 2026-12-04 unless marked):
// - Sagittarius A*: 4.3 million Suns (as on the Milky Way page); about 1e36 erg/s (260 Suns), two billionths of its limit.
// - Messier 87: 6.5 billion Suns (EHT 2019); core light 2.7e42 erg/s, 3.6e-6 of its limit (Prieto et al. 2016);
//   jet seen 15 to 25 degrees from its length; visible jet 1.5 kpc. The lobes' size is from memory (Owen et al. 2000).
// - Centaurus A: 55 ± 30 million Suns (Cappellari et al. 2009); 3.8 Mpc (Harris et al. 2010); about 1e43 erg/s, a
//   thousandth of its limit; the radio source is 8° × 4° on the sky, about 500 kpc; jet 50 to 80 degrees from us.
// - NGC 4151: 17 million Suns (Bentz et al. 2022; stars' motions give 43 million); 15.8 Mpc (Yuan et al. 2020,
//   Cepheids); 0.3 to 3% of its limit depending on the mass used and its state.
// - NGC 1068: 8 to 17 million Suns from its masers (Lodato & Bertin 2003; Gallimore & Impellizzeri 2023);
//   14.4 Mpc; total light 0.4 to 4.7e45 erg/s, so near its limit; dust begins 0.24 pc out (GRAVITY 2020).
// - 3C 273: z = 0.158 (Schmidt 1963); 260 million Suns (GRAVITY 2018), 410 million (Zhang et al. 2019), 890
//   million (Peterson et al. 2004, from memory); 1.3e47 erg/s, at or above its limit; seen 5 to 20 degrees from
//   its jet. Jet about 200,000 light-years as projected (from memory).
// - Cygnus A: z = 0.056, 232 Mpc; 2.5 ± 0.7 billion Suns (Tadhunter et al. 2003); about 140 kpc end to end; a
//   quasar hidden by dust (its light of about 1e46 erg/s is from memory).
// - Markarian 421: z = 0.031, about 130 Mpc; 200 to 900 million Suns; first source beyond the Milky Way seen in
//   TeV gamma rays (Punch et al. 1992). Its angle (a few degrees) and feeding are typical of BL Lacs, not measured.
// - TON 618: z = 2.219; 41 billion Suns from C IV (Ge et al. 2019), 66 billion from Hβ (Shemmer et al. 2004);
//   4e47 erg/s (from memory).
export const REAL = [
  { id: 'sgra', name: 'Sagittarius A*', m: 4.3e6, lam: 2e-9, jet: false, tilt: 50, hostS: 10.5, hostLy: 100000, part: 'hole',
    type: 'quiet', far: '27,000 light-years', photo: 'sgra',
    facts: [['Mass', '4.3 million Suns'], ['Feeding', 'about two billionths of its limit'], ['Light', 'a few hundred Suns']],
    text: 'The Milky Way’s own. Fed at its limit it would give off the light of a hundred billion Suns. It manages a few hundred, among the faintest known for its mass.', link: ['galaxy?part=center', 'Where it sits in the Milky Way'] },
  { id: 'm87', name: 'Messier 87', m: 6.5e9, lam: 3.6e-6, jet: true, tilt: 17, hostS: 0, hostLy: 130000, jetLy: 130000, part: 'jets',
    type: 'radio galaxy', far: '55 million light-years', photo: 'g-m87',
    facts: [['Mass', '6.5 billion Suns'], ['Feeding', 'a few millionths of its limit'], ['Jet', '5,000 light-years in visible light, far longer in radio']],
    text: 'The first black hole pictured (2019), and the first jet ever seen: “a curious straight ray”, noted in 1918. Heavy but starved, it puts its power into the jet.', link: ['galaxies?g=m87', 'The galaxy around it'] },
  { id: 'cena', name: 'Centaurus A', m: 5.5e7, lam: 1e-3, jet: true, tilt: 60, hostS: 8, hostLy: 100000, jetLy: 800000, part: 'jets',
    type: 'radio galaxy', far: '12 million light-years', photo: 'a-cena',
    facts: [['Mass', '25 to 85 million Suns'], ['Feeding', 'about a thousandth of its limit'], ['Radio lobes', '1.6 million light-years end to end']],
    text: 'The nearest radio galaxy: an elliptical crossed by a dust lane, the remains of a spiral it swallowed. Its radio lobes span 8 degrees of our sky, sixteen full Moons, but are invisible to the eye.' },
  { id: 'n4151', name: 'NGC 4151', m: 1.7e7, lam: 0.02, jet: false, tilt: 35, hostS: 9.5, hostLy: 100000, part: 'blr',
    type: 'Seyfert 1', far: '52 million light-years', photo: 'a-n4151',
    facts: [['Mass', '17 to 43 million Suns'], ['Feeding', 'around 1% of its limit, and it varies'], ['Fast clouds', 'about 6 light-days out, measured by echo']],
    text: 'One of Seyfert’s original six and the most studied of its type. Its broad lines have faded and returned over decades, so it is often called type 1.5.' },
  { id: 'n1068', name: 'NGC 1068 (Messier 77)', m: 1.5e7, lam: 0.4, jet: false, tilt: 80, hostS: 10, hostLy: 100000, part: 'torus',
    type: 'Seyfert 2', far: '47 million light-years', photo: 'a-n1068',
    facts: [['Mass', '8 to 17 million Suns'], ['Feeding', 'near its limit'], ['Nearest dust', '0.8 light-years out, pictured in 2020']],
    text: 'The model Seyfert 2, and where the hidden broad lines were found in 1985. In 2022 the IceCube detector found strong evidence that it gives off neutrinos, the first steady source of them outside the Milky Way: they escape the dust that light cannot.' },
  { id: '3c273', name: '3C 273', m: 4e8, lam: 1, jet: true, tilt: 12, hostS: 3, hostLy: 150000, jetLy: 200000, part: 'galaxy',
    type: 'radio-loud quasar', far: 'about 2 billion light-years', photo: 'a-3c273',
    facts: [['Mass', '260 to 890 million Suns'], ['Feeding', 'at or above its limit'], ['Light', 'trillions of Suns']],
    text: 'The first quasar recognized, in 1963, when Maarten Schmidt saw that its odd lines were hydrogen’s, shifted 16% to the red. At magnitude 13 it shows in a backyard telescope, one of the farthest things anyone can see with their own eye. Seen so nearly down its jet that it is often counted as a blazar.' },
  { id: 'cyga', name: 'Cygnus A', m: 2.5e9, lam: 0.03, jet: true, tilt: 75, hostS: 2, hostLy: 150000, jetLy: 230000, part: 'jets',
    type: 'narrow-line radio galaxy', far: '760 million light-years', photo: 'a-cyga',
    facts: [['Mass', '2.5 billion Suns'], ['Feeding', 'a few percent of its limit'], ['Lobes', 'about 450,000 light-years end to end']],
    text: 'One of the brightest radio sources in the sky though it is far away, and the textbook picture of two jets ending in hot spots and lobes. A quasar is hidden at its center.' },
  { id: 'mrk421', name: 'Markarian 421', m: 4e8, lam: 5e-4, jet: true, tilt: 4, hostS: 2, hostLy: 120000, part: 'galaxy',
    type: 'BL Lac object', far: 'about 400 million light-years',
    facts: [['Mass', '200 to 900 million Suns'], ['Feeding', 'weak; not measured'], ['Seen', 'within a few degrees of its jet']],
    text: 'One of the nearest blazars, and in 1992 the first object outside the Milky Way caught giving off gamma rays hundreds of billions of times more energetic than visible light. It can double in brightness within an hour.' },
  { id: 'ton618', name: 'TON 618', m: 4e10, lam: 0.08, jet: true, tilt: 30, hostS: 2, hostLy: 150000, part: 'hole',
    type: 'radio-loud quasar', far: 'light left it 10.8 billion years ago',
    facts: [['Mass', '40 to 66 billion Suns'], ['Feeding', 'roughly 10% of its limit'], ['Light', 'about 100 trillion Suns']],
    text: 'Among the heaviest black holes known. Its horizon is 20 to 40 times as wide as Neptune’s orbit. The mass comes from how broad its lines are, a method good to a factor of a few.' },
];

export const LINKS = [['remnants?m=30', 'Black holes as objects'], ['galaxies', 'Kinds of galaxy'], ['mergers?r=arp220', 'Mergers, one way to feed one'], ['galaxy?part=center', 'The Milky Way’s center'], ['compare?view=sizes', 'Giant black holes to scale']];
