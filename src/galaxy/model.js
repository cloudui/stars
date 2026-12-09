// The Milky Way: its structure, the numbers, the mass model behind the
// rotation curve, the site's own objects at their real positions, and the text.
//
// Lengths are in light-years unless a name says kpc. The picture is seen from
// the north side of the disk: the center is at the origin, the Sun is at
// (0, -R0), galactic longitude 0 points up the screen and longitude 90 to the
// left, so the galaxy turns clockwise.
//
// Sources (checked by web search, December 2026):
// - The Sun's distance from the center: 8.28 kpc (GRAVITY Collaboration 2021; the same figure as the compare
//   page). Reid et al. (2019) give 8.15 ± 0.15, Bland-Hawthorn & Gerhard (2016, the review most figures here
//   lean on; "BG16" below) 8.2 ± 0.1.
// - Circular speed at the Sun: 229 km/s (Eilers et al. 2019), 233 (McMillan 2017), 236 ± 7 (Reid et al. 2019),
//   238 (BG16). The model uses 233; the page says "about 230". The Sun itself moves at 248 ± 3 km/s around the
//   center (BG16; Reid et al.: 247 ± 4), a little faster than a circular orbit.
// - The rotation curve between 5 and 25 kpc: Eilers et al. (2019), 229 km/s at the Sun falling by
//   1.7 ± 0.1 km/s per kpc, with a systematic uncertainty of 2 to 5%. Jiao et al. (2023) and Ou et al. (2024),
//   from Gaia's third data release, find a steeper fall beyond about 20 kpc; this is disputed and the page says so.
// - Spiral arms: the log-spiral fits of Reid et al. (2019, Table 2) to about 200 star-forming regions with
//   measured parallaxes: for each arm a radius and azimuth at a "kink" and a pitch angle on either side. The fits
//   cover only the part of the galaxy on our side of the center; the rest of each arm here is those spirals
//   continued, which is a guess (see ARMS).
// - Bar: half-length 5.0 ± 0.2 kpc, 28 to 33 degrees from the line between the Sun and the center (Wegg, Gerhard &
//   Portail 2015); the box-shaped bulge 27 ± 2 degrees; pattern speed 43 ± 9 km/s per kpc (all as given in BG16).
//   Later work disagrees on both: orbits trapped by the bar reach only about 3.5 kpc (Lucey et al. 2023), and
//   the pattern speed is 33 ± 2 (Clarke & Gerhard 2022) to 41 ± 3 (Sanders et al. 2019). The page gives ranges.
// - Disk: thin disk scale length 2.6 ± 0.5 kpc and scale height 300 ± 50 pc; thick disk 2.0 ± 0.2 kpc and
//   900 ± 180 pc; stars 5 ± 1 × 10^10 Suns in all, 1.4 to 1.7 × 10^10 of them in the bulge and bar (BG16).
// - Halo: stars 1.5 ± 0.4 × 10^9 Suns (Deason, Belokurov & Sanders 2019; Mackereth & Bovy 2020 find 1.3; BG16
//   adopted 4 to 7 × 10^8); dark halo 1.3 ± 0.3 × 10^12 Suns within 282 ± 30 kpc (BG16).
// - Sagittarius A*: 4.30 million Suns (GRAVITY 2022, as on the compare page).
// - New stars: 1.65 ± 0.19 Suns a year (Licquia & Newman 2015).
// - The oldest disk stars began forming about 13 billion years ago (Xiang & Rix 2022).
// - Globular clusters: positions of 165 from Baumgardt & Vasiliev (2021), in globulars.js.
// - Andromeda: Sawala et al. (2025) find a merger within 10 billion years in about half of their runs.
// - Galactic coordinates of the marked objects: SIMBAD. Their distances are the ones the site's other pages
//   already give (the stars' data files, the clusters page, the nebulae page).

import { STARS } from '../data/index.js';
import { GLOBULARS } from './globulars.js';

export const KPC = 3261.56; // light-years
export const R0_KPC = 8.28;
export const R0 = R0_KPC * KPC;
export const V0 = 233; // km/s, the circular speed at the Sun in the model
export const V_SUN = 248; // km/s, the Sun's own speed around the center
const RAD = Math.PI / 180;

/** Where something at galactic longitude l, latitude b (degrees) and distance d from the Sun sits. */
export function place(l, b, d) {
  const cb = Math.cos(b * RAD);
  return [-d * cb * Math.sin(l * RAD), -R0 + d * cb * Math.cos(l * RAD), d * Math.sin(b * RAD)];
}

// ---------- the mass model and the rotation curve ----------
//
// Three pieces whose gravity adds: a compact bulge and bar (treated as a ball), a flat disk of stars and gas
// thinning outward, and a round halo of dark matter (the Navarro–Frenk–White shape). The visible masses are the
// measured ones; the halo is then scaled so the speed at the Sun comes out at 233 km/s. This gives 0.009 Suns of
// dark matter per cubic parsec at the Sun (measured: 0.008 to 0.013) and 1.0 × 10^12 Suns within 280 kpc.

const G = 4.30091e-6; // kpc (km/s)^2 per solar mass
export const MASS = { bulge: 1.0e10, stars: 4.4e10, gas: 1.1e10 };
const BULGE_A = 0.5, DISK_RD = 2.6, GAS_RD = 5.5, HALO_RS = 15;

// Modified Bessel functions (Abramowitz & Stegun 9.8), for the pull of a thin disk whose density falls off
// exponentially (Freeman 1970).
function I0(x) { const t = x / 3.75; if (x < 3.75) { const y = t * t; return 1 + y * (3.5156229 + y * (3.0899424 + y * (1.2067492 + y * (0.2659732 + y * (0.0360768 + y * 0.0045813))))); } const y = 1 / t; return Math.exp(x) / Math.sqrt(x) * (0.39894228 + y * (0.01328592 + y * (0.00225319 + y * (-0.00157565 + y * (0.00916281 + y * (-0.02057706 + y * (0.02635537 + y * (-0.01647633 + y * 0.00392377)))))))); }
function I1(x) { const t = x / 3.75; if (x < 3.75) { const y = t * t; return x * (0.5 + y * (0.87890594 + y * (0.51498869 + y * (0.15084934 + y * (0.02658733 + y * (0.00301532 + y * 0.00032411)))))); } const y = 1 / t; return Math.exp(x) / Math.sqrt(x) * (0.39894228 + y * (-0.03988024 + y * (-0.00362018 + y * (0.00163801 + y * (-0.01031555 + y * (0.02282967 + y * (-0.02895312 + y * (0.01787654 - y * 0.00420059)))))))); }
function K0(x) { if (x <= 2) { const y = x * x / 4; return -Math.log(x / 2) * I0(x) + (-0.57721566 + y * (0.4227842 + y * (0.23069756 + y * (0.0348859 + y * (0.00262698 + y * (0.0001075 + y * 0.0000074)))))); } const y = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + y * (-0.07832358 + y * (0.02189568 + y * (-0.01062446 + y * (0.00587872 + y * (-0.0025154 + y * 0.00053208)))))); }
function K1(x) { if (x <= 2) { const y = x * x / 4; return Math.log(x / 2) * I1(x) + (1 / x) * (1 + y * (0.15443144 + y * (-0.67278579 + y * (-0.18156897 + y * (-0.01919402 + y * (-0.00110404 - y * 0.00004686)))))); } const y = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + y * (0.23498619 + y * (-0.0365562 + y * (0.01504268 + y * (-0.00780353 + y * (0.00325614 - y * 0.00068245)))))); }

const diskV2 = (M, Rd, R) => { const y = R / (2 * Rd); return (2 * G * M / Rd) * y * y * (I0(y) * K0(y) - I1(y) * K1(y)); };
const bulgeV2 = (R) => G * MASS.bulge * R / (R + BULGE_A) ** 2;
const nfwShape = (r) => Math.log(1 + r / HALO_RS) - r / (r + HALO_RS);
const visibleV2 = (R) => bulgeV2(R) + diskV2(MASS.stars, DISK_RD, R) + diskV2(MASS.gas, GAS_RD, R);
// The halo's scale: whatever the visible matter leaves unexplained at the Sun.
const HALO_K = (V0 * V0 - visibleV2(R0_KPC)) * R0_KPC / nfwShape(R0_KPC); // G × 4π ρ rs³

/** Orbital speeds (km/s) at R kiloparsecs from the center: from the matter we can see, from the dark halo, and both. */
export function speeds(R) {
  const r = Math.max(R, 0.05), vis = visibleV2(r), dark = HALO_K * nfwShape(r) / r;
  return { visible: Math.sqrt(vis), dark: Math.sqrt(dark), total: Math.sqrt(vis + dark) };
}
/** Dark mass inside r kiloparsecs, in Suns. */
export const darkMass = (r) => HALO_K * nfwShape(r) / G;
/** Time for one circuit at R kpc and v km/s, in years. */
export const period = (R, v) => 2 * Math.PI * R / v * 977.8e6;
export const SUN_PERIOD = period(R0_KPC, V0); // about 218 million years

/** What has been measured: Eilers et al. (2019), from 5 to 25 kpc. */
export const MEASURED = { from: 5, to: 25, at: (R) => 229 - 1.7 * (R - 8.122), spread: 0.03 };

// ---------- spiral arms ----------
//
// Each arm is a list of [azimuth in degrees, radius in kpc]; between two entries the radius changes
// exponentially with the angle, which makes a logarithmic spiral. The azimuth is Reid et al.'s: 0 toward the
// Sun, growing in the direction the galaxy turns. `seg` turns one of their fits into three such entries (the
// two ends of the part they measured, and the kink between). Entries outside the measured part are a guess:
// the spiral continued at about the same pitch until it meets an end of the bar or fades out.
const SCALE = R0_KPC / 8.15; // their fits assume the Sun at 8.15 kpc
function seg(Rk, bk, pLt, pGt, b0, b1, turn = 0) {
  const at = (b) => Rk * Math.exp(-(b - bk) * RAD * Math.tan((b > bk ? pGt : pLt) * RAD));
  return [[b1 + turn, at(b1)], [bk + turn, Rk], [b0 + turn, at(b0)]];
}
const onward = (node, b, pitch) => [b, node[1] * Math.exp(-(b - node[0]) * RAD * Math.tan(pitch * RAD))];
function arm(id, name, width, weight, old, measured, nodes) {
  return { id, name, width: width * KPC, weight, old, measured, nodes: nodes.map(([b, R]) => [b, R * SCALE]) };
}
const norma = seg(4.46, 18, -1.0, 19.5, 5, 54), outer = seg(12.24, 18, 3.0, 9.4, -16, 71, -360);
const scutum = seg(4.91, 23, 14.1, 12.1, 0, 30), sgr = seg(6.04, 24, 17.1, 1.0, 2, 97);
const perseus = seg(8.87, 40, 10.3, 8.7, -23, 115), local = seg(8.26, 9, 11.4, 11.4, -8, 34);
// Two places where the drawing departs from the fits on purpose. The Scutum–Centaurus fit runs on inward to
// azimuth 104 (about 3.6 kpc); here the arm stops at 30, where it meets the near end of the bar. And past the
// measured end of the Sagittarius arm the spiral is bent outward to pass through the Carina tangent: gas surveys
// see that arm edge-on at longitude 282 to 284 degrees, which puts it 8.0 kpc from the center at azimuth -14
// (Eta Carinae and its nebula sit in it). Continued at its fitted pitch it would pass half a kiloparsec inside.
const CARINA = [-14, 7.85];

/**
 * width: the arm's measured width (1 sigma) near its kink; weight: how much of the drawing's young stars it
 * gets; old: whether old stars pile up in it too (the two "major" arms seen by the Spitzer telescope);
 * measured: the stretch of azimuth the fit covers.
 */
export const ARMS = [
  arm('perseus', 'Perseus arm', 0.35, 1, true, [-23, 115], [[205, 5.2], ...perseus, onward(perseus[2], -150, 10.3)]),
  arm('scutum', 'Scutum–Centaurus arm', 0.23, 1, true, [0, 30], [...scutum, onward(scutum[2], -256, 12), onward(onward(scutum[2], -256, 12), -300, 12)]),
  arm('sagittarius', 'Sagittarius–Carina arm', 0.27, 0.7, false, [2, 97], [[150, 5.3], ...sgr, CARINA, onward(CARINA, -170, 12)]),
  arm('norma', 'Norma arm', 0.14, 0.6, false, [5, 54], [...norma, outer[0]]),
  arm('outer', 'Outer arm', 0.65, 0.5, false, [-376, -289], [...outer, onward(outer[2], -450, 8)]),
  arm('local', 'Local arm', 0.31, 0.45, false, [-8, 34], local),
];
/** Radius (light-years) of an arm at azimuth b degrees. */
export function armRadius(a, b) {
  const n = a.nodes;
  for (let i = 0; i < n.length - 1; i++) {
    if (b <= n[i][0] && b >= n[i + 1][0]) {
      const t = (n[i][0] - b) / (n[i][0] - n[i + 1][0]);
      return KPC * Math.exp(Math.log(n[i][1]) * (1 - t) + Math.log(n[i + 1][1]) * t);
    }
  }
  return 0;
}
/** A point in the plane at azimuth b degrees and radius R. */
export const onPlane = (b, R) => [-R * Math.sin(b * RAD), -R * Math.cos(b * RAD)];

/** The bar: the near end leads the Sun by this many degrees of azimuth. */
export const BAR = { angle: 28, half: 5.0 * KPC };

// ---------- the parts ----------

export const PARTS = {
  whole: {
    short: 'All', title: 'A barred spiral galaxy',
    text: 'Every star you can see at night, every cluster and nebula on this site, belongs to one flat, turning disk of stars, gas and dust about 100,000 light-years across, with a bar of old stars through its middle. The Sun is a little over halfway out from the center. The disk sits inside a faint ball of old stars and a far bigger one of matter nobody has seen.',
    vitals: [
      ['Kind', 'barred spiral <small>SBbc on <a href="galaxies?g=mw">Hubble’s fork</a></small>'],
      ['Stars', '100 to 400 billion'],
      ['Bright disk', 'about 100,000 light-years across'],
      ['Mass, with dark matter', 'about a trillion Suns <small>estimates run from half to one and a half trillion</small>'],
      ['Mass in stars', '50 to 60 billion Suns'],
      ['Oldest stars', 'over 13 billion years'],
      ['New stars', 'one to two Suns’ worth a year'],
      ['Sun to the center', '27,000 light-years'],
    ],
    links: [['galaxies?g=mw', 'Other kinds of galaxy'], ['cluster', 'Star clusters'], ['nebula', 'Nebulae'], ['life', 'The life of a star']],
  },
  bar: {
    short: 'Bar', title: 'The bulge and the bar',
    text: 'The middle of the galaxy is a bar of mostly old, yellow and red stars roughly 25,000 to 30,000 light-years long, thickest at the center, where it swells into the bulge. Seen from the side the bulge is shaped like a box or a peanut. We look at the bar nearly end-on: its near end points about 30 degrees away from the line between us and the center. The bar turns as one piece, and its pull stirs gas inward and may drive the two main spiral arms. Bars are not rare: a disk of stars heavy enough for its own pull to matter tends to grow one by itself within a few turns, in computer models since the 1970s, and about two in three nearby spirals have one when seen in infrared light.',
    vitals: [
      ['Length', '23,000 to 33,000 light-years <small>where the bar ends and the arms begin is disputed; the longer figure is drawn</small>'],
      ['Angle to our line of sight', '27 to 33 degrees'],
      ['Share of the galaxy’s stars', 'about a third <small>14 to 17 billion Suns</small>'],
      ['One turn of the bar', '150 to 190 million years <small>faster than the Sun’s 220 million</small>'],
      ['Its stars', 'mostly about 10 billion years old'],
      ['Found', 'suspected in the 1960s from the motions of gas, confirmed in infrared light in the 1990s <small>dust hides it in visible light</small>'],
    ],
    links: [['cluster?kind=globular', 'Old stars: a globular cluster']],
  },
  disk: {
    short: 'Disk', title: 'The disk, thin and thick',
    text: 'Most of the galaxy’s stars, and nearly all of its gas and dust, lie in a disk far wider than it is deep. It has two layers. The thin disk holds the Sun, the spiral arms and every young star; most of its stars stay within about 1,000 light-years of the middle plane. The thick disk is three times deeper, fainter, and made of old stars, most of them over 8 billion years old: the remains of the galaxy’s turbulent youth. Turn the view side-on to see both. Why it is flat: the gas the galaxy gathered was turning. Clouds of gas that collide lose energy but not their spin, so the gas settled into a thin, spinning sheet, as the gas around a newborn star does, and new stars form in that sheet. Why the thick disk is thicker is argued over: it may have been born in a stormier, gas-rich disk, or been stirred up later by a galaxy falling in.',
    vitals: [
      ['Thin disk', 'about 1,000 light-years deep <small>the height in which its stars thin out by a factor e</small>'],
      ['Thick disk', 'about 3,000 light-years, by the same measure'],
      ['Gas and dust layer', 'a few hundred light-years deep'],
      ['Stars thin out by half', 'about every 6,000 light-years outward'],
      ['Mass of stars', 'about 35 billion Suns thin, 6 billion thick <small>the thick disk’s share is disputed</small>'],
      ['The Sun', 'within about 100 light-years of the middle plane'],
      ['Outer edge', 'none: it fades, with stars found past 80,000 light-years out, and it is warped'],
    ],
    links: [['cluster?kind=open', 'Open clusters live here'], ['nebula', 'So do nebulae']],
  },
  arms: {
    short: 'Arms', title: 'The spiral arms',
    text: 'The arms are where the disk’s gas is squeezed and new stars form, so they are traced by glowing nebulae, dust lanes and short-lived blue stars. They are patterns, not fixed sets of stars: stars and gas drift in one side of an arm and out the other, like cars through a slow patch of traffic. The Sun sits on the inner edge of a small one, the Local arm (also called the Orion arm or spur), between the Sagittarius and Perseus arms.',
    vitals: [
      ['Main arms', 'Scutum–Centaurus and Perseus <small>thought to be the two that gather old stars as well as young</small>'],
      ['Others', 'Sagittarius–Carina, Norma and its outer part, and the Local arm'],
      ['How many', 'disputed: two, or four, plus spurs'],
      ['Pitch', 'mostly 10 to 15 degrees, changing along each arm <small>how far an arm leans in from a circle</small>'],
      ['Width', 'roughly 1,000 to 4,000 light-years across, wider farther out'],
      ['Mapped by', 'radio distances to about 200 star-forming regions <small>nearly all on our side of the galaxy</small>'],
    ],
    links: [['nebula?kind=emission', 'Emission nebulae mark the arms'], ['birth', 'How stars are born']],
  },
  halo: {
    short: 'Halo', title: 'The halo of old stars',
    text: 'Around the disk is a sparse, roughly round cloud of very old stars, reaching several times farther out than the disk. It holds only one or two stars in a hundred, but it includes the globular clusters, each a tight ball of hundreds of thousands of stars, nearly all over 10 billion years old. Much of the halo is wreckage: small galaxies the Milky Way pulled apart and absorbed. The largest, called Gaia-Sausage-Enceladus, fell in about 10 billion years ago, and the Sagittarius dwarf galaxy is being torn up now. Why it is round and not flat: unlike gas, stars almost never collide, so nothing drains their energy and they never settle into a disk. Halo stars keep the tilted, looping orbits they were born on or arrived with.',
    vitals: [
      ['Globular clusters', 'about 170 known <small>165 are drawn, each where it has been measured</small>'],
      ['Mass of halo stars', 'one to one and a half billion Suns'],
      ['Reaches', 'past 300,000 light-years'],
      ['Its stars', '10 to 13 billion years old, with few heavy elements'],
      ['Orbits', 'long, tilted loops in every direction, not the disk’s neat circles'],
      ['Largest companions', 'the Large and Small Magellanic Clouds <small>160,000 and 200,000 light-years away</small>'],
    ],
    links: [['cluster?c=47tuc', '47 Tucanae'], ['cluster?c=m13', 'Messier 13'], ['mergers?q=0.05&rp=0.6&i1=90', 'A small galaxy falling in'], ['mergers?r=andromeda', 'Andromeda, if it comes']],
  },
  dark: {
    short: 'Dark matter', title: 'The dark matter halo',
    text: 'Stars far from the center circle the galaxy as fast as those close in. The stars and gas we can see do not have enough gravity for that: left to them, the outer disk would turn much more slowly, as the dashed line on the chart shows. So there must be several times more mass than we see, spread in a huge round halo. It gives off no light of any kind and nobody knows what it is made of. The haze drawn here shows only where the model puts it.',
    vitals: [
      ['Mass', 'about a trillion Suns <small>from half to one and a half trillion</small>'],
      ['Share of the galaxy’s mass', 'roughly nine-tenths'],
      ['Reaches', 'something like 900,000 light-years <small>it has no sharp edge</small>'],
      ['Near the Sun', 'about one hydrogen atom’s mass in every 3 cubic centimeters'],
      ['Evidence', 'orbital speeds of stars, gas, globular clusters and small companion galaxies'],
      ['Made of', 'unknown: probably a kind of particle not yet detected'],
    ],
    links: [['about', 'How sure is this?']],
  },
  center: {
    short: 'Center', title: 'Sagittarius A*',
    text: 'At the exact center sits a black hole of 4.3 million Suns, named Sagittarius A* (said “A-star”) after the radio source that marks it. It is found by the stars that whip around it: one, called S2, completes an orbit every 16 years and passes within 120 times the distance from Earth to the Sun, at 7,700 kilometers a second. Around it is the densest crowd of stars in the galaxy. Heavy as it is, it holds less than a ten-thousandth of the galaxy’s stars’ mass and steers only its immediate surroundings. Stars and gas collect here because it is the bottom of the galaxy’s gravity. How the black hole formed in the first place is not known.',
    vitals: [
      ['Mass', '4.3 million Suns'],
      ['Width of the black hole', '25 million kilometers <small>18 times the Sun’s</small>'],
      ['Distance from us', '27,000 light-years, in Sagittarius'],
      ['Star cluster around it', 'about 20 million Suns, half of it within 14 light-years'],
      ['Radio source found', '1974'],
      ['Picture of its shadow', '2022, by the Event Horizon Telescope'],
      ['Nobel Prize', '2020, to Reinhard Genzel and Andrea Ghez for the stars’ orbits'],
    ],
    links: [['compare?view=sizes', 'Its size, next to the stars'], ['death?m=40', 'How black holes are made']],
    // The middle 1,500 light-years in infrared; the black hole's own picture (the Event Horizon Telescope's) is
    // with Sagittarius A* in the list of objects, chosen with this part.
    photo: 'r-center',
  },
};

export const HONEST = 'Nobody has seen the Milky Way from outside: we sit inside its disk, and dust hides most of it in visible light. This picture is an illustration built from measurements. The Sun, the center, the globular clusters and the marked objects are where they have been measured to be. The arms follow fits to radio distances on our side of the galaxy and are continued around the far side by guesswork; how many arms there are is still argued over. The dots are not real stars: each stands for hundreds of thousands, placed at random to follow the measured shape, and the arms and dust are drawn sharper and wider than in life. Colors and brightness are for the eye.';

export const FACTS = [
  '<b>Why we think there is dark matter.</b> Orbital speed tells you how much mass lies inside an orbit. Far from the center the speed should fall, as it does for the planets around the Sun. It barely does. Vera Rubin and Kent Ford found the same flat curve in the Andromeda galaxy in 1970, and it has since turned up in spiral galaxies everywhere.',
  '<b>A galactic year.</b> The Sun takes about 220 million years to go around once (figures from 200 to 250 million are quoted), at about 250 kilometers a second: a little faster than the 230 a circular orbit at its distance needs, which is the speed the chart shows. It has made about 20 circuits since it formed. One circuit ago, the first dinosaurs were appearing.',
  // A fact can be [html, photo id] to carry a photograph (src/data/photos.js).
  ['<b>The band of light in the night sky</b> is the disk seen from inside it. It is brightest toward Sagittarius, the direction of the center, and is split by dark lanes of dust.', 'milkyway'],
  '<b>How we learned where we are.</b> In 1918 Harlow Shapley mapped the globular clusters and found them gathered around a point far off in Sagittarius, not around the Sun. In 1924 Edwin Hubble showed that the Andromeda “nebula” is another galaxy far outside our own.',
  '<b>Why the arms do not wind up.</b> Stars near the center go around in far less time than stars at the edge. Arms made of the same stars forever would wrap into a tight coil within a few turns. So the arms must be patterns that stars pass through, though whether they last billions of years or keep breaking and reforming is not settled.',
  '<b>The Local Group.</b> The Milky Way and the Andromeda galaxy are the two big members of a group of about a hundred known galaxies, nearly all of them dwarfs, spread over some 10 million light-years.',
  '<b>Andromeda</b> is 2.5 million light-years away and closing at 110 kilometers a second. For years a head-on merger in 4 to 5 billion years was treated as certain. Measurements published in 2025 make it about an even chance within 10 billion years.',
  '<b>Mostly empty.</b> More than 300 star systems lie within 33 light-years of the Sun, most of them dim red dwarfs. Scaled so the Sun is a grain of sand, its nearest neighbor is another grain about 30 kilometers away.',
];

// ---------- the site's own objects ----------
//
// l, b: galactic longitude and latitude in degrees (SIMBAD). d: distance from the Sun in light-years, the
// figure the linked page already gives. zoom: the view (its width in light-years) that frames it.

const starDist = (id) => STARS.find((s) => s.id === id).distLy;
const obj = (id, name, kind, l, b, d, sub, links, zoom) => ({ id, name, kind, l, b, d, sub, links, zoom, pos: place(l, b, d) });

export const KINDS = {
  star: { name: 'Star', color: '#fff1dc' },
  open: { name: 'Open cluster', color: '#bcd0ff' },
  globular: { name: 'Globular cluster', color: '#ffd9a0' },
  nebula: { name: 'Nebula', color: '#ff8fa6' },
  remnant: { name: 'Supernova remnant', color: '#8fe0d0' },
  hole: { name: 'Black hole', color: '#ffc65c' },
};

export const OBJECTS = [
  { id: 'sun', name: 'The Sun', kind: 'star', l: 0, b: 0, d: 0, sub: 'Home: a middle-aged star in the thin disk, on the inner edge of the Local arm', links: [['star?star=sun', 'Inside the Sun']], zoom: 300, pos: [0, -R0, 0] },
  // Sagittarius A* is the center by definition here. (Placed by its coordinates it would land some 30 light-years
  // off, because the Sun sits about 65 light-years above the plane that galactic latitude is measured from.)
  { id: 'sgra', name: 'Sagittarius A*', kind: 'hole', l: 359.94, b: -0.05, d: R0, sub: 'The black hole at the center', links: [['compare?view=sizes', 'Its size, on the compare page'], ['remnants?m=10', 'What a black hole is'], ['active?r=sgra', 'Why it is so quiet, and what it would be if fed']], zoom: 60000, pos: [0, 0, 0] },
  obj('proxima', 'Proxima Centauri', 'star', 313.94, -1.93, starDist('proxima'), 'The nearest star: a red dwarf', [['star?star=proxima', 'Inside Proxima Centauri']], 40),
  obj('sirius', 'Sirius A and B', 'star', 227.23, -8.89, starDist('sirius'), 'The brightest star in the night sky, and its white dwarf', [['star?star=sirius', 'Inside Sirius A'], ['star?star=siriusb', 'Sirius B'], ['binary?pair=sirius', 'The pair']], 40),
  obj('hyades', 'The Hyades', 'open', 179.63, -21.12, 153, 'The nearest open cluster, 625 million years old', [['cluster?c=hyades', 'The Hyades, on the clusters page']], 3000),
  obj('pleiades', 'The Pleiades', 'open', 166.46, -23.61, 444, 'An open cluster 120 million years old', [['cluster?c=pleiades', 'The Pleiades, on the clusters page'], ['nebula?kind=reflection', 'Its reflection nebula']], 3000),
  obj('betelgeuse', 'Betelgeuse', 'star', 199.79, -8.96, starDist('betelgeuse'), 'A red supergiant near the end of its life', [['star?star=betelgeuse', 'Inside Betelgeuse']], 3000),
  obj('deltacep', 'Delta Cephei', 'star', 105.19, 0.53, starDist('deltacep'), 'The pulsating star that Cepheids are named for', [['star?star=deltacep', 'Inside Delta Cephei']], 3000),
  obj('orion', 'The Orion Nebula', 'nebula', 209.01, -19.38, 1300, 'The nearest big star nursery, with a cluster 2 million years old inside it', [['nebula?kind=emission', 'Emission nebulae'], ['cluster?c=orion', 'The Orion Nebula Cluster']], 12000),
  obj('veil', 'The Veil Nebula', 'remnant', 73.98, -8.56, 2400, 'A supernova remnant about 20,000 years old', [['nebula?kind=remnant', 'Supernova remnants']], 12000),
  obj('m67', 'Messier 67', 'open', 215.69, 31.92, 2800, 'A rare old open cluster, 3.7 billion years, well above the disk', [['cluster?c=m67', 'Messier 67, on the clusters page']], 12000),
  obj('lagoon', 'The Lagoon Nebula', 'nebula', 5.96, -1.17, 4500, 'An emission nebula in the Sagittarius arm, 4,000 to 5,000 light-years away', [['nebula?kind=emission', 'Emission nebulae']], 30000),
  obj('eagle', 'The Eagle Nebula', 'nebula', 16.96, 0.81, 5700, 'A star nursery, home of the Pillars of Creation', [['birth', 'How stars are born']], 30000),
  obj('crab', 'The Crab Nebula and its pulsar', 'remnant', 184.55, -5.78, starDist('crab'), 'What is left of the supernova of 1054, out toward the galaxy’s edge', [['star?star=crab', 'Inside the Crab Pulsar']], 30000),
  obj('eta', 'Eta Carinae and the Carina Nebula', 'nebula', 287.6, -0.63, starDist('eta'), 'One of the heaviest stars known, inside a giant emission nebula', [['star?star=eta', 'Inside Eta Carinae'], ['nebula?kind=emission', 'Emission nebulae']], 30000),
  obj('tycho', 'Tycho’s supernova remnant', 'remnant', 120.09, 1.41, 9000, 'The Type Ia supernova of 1572. Its distance is uncertain: 8,000 to 13,000 light-years', [['typeia', 'Type Ia supernovae'], ['nebula?kind=remnant&age=454', 'Supernova remnants']], 40000),
  obj('casa', 'Cassiopeia A', 'remnant', 111.74, -2.13, 11000, 'A supernova remnant about 350 years old, in the Perseus arm', [['nebula?kind=remnant&age=350', 'Supernova remnants']], 40000),
  obj('47tuc', '47 Tucanae', 'globular', 305.9, -44.89, 14700, 'A globular cluster 12 billion years old, far below the disk', [['cluster?c=47tuc', '47 Tucanae, on the clusters page']], 60000),
  obj('m13', 'Messier 13', 'globular', 59.01, 40.91, 24000, 'A globular cluster in the halo, above the disk', [['cluster?c=m13', 'Messier 13, on the clusters page']], 80000),
];

// Photographs of the marked objects (src/data/photos.js), shown with the chosen one's details. Delta Cephei
// has none: it is a point of light.
const PHOTO_OF = {
  sun: 'sun', sgra: 'sgra', proxima: 'proxima', sirius: 'sirius', hyades: 'hyades', pleiades: 'pleiades',
  betelgeuse: 'betelgeuse', orion: 'orionNebula', veil: 'veil', m67: 'm67', lagoon: 'lagoon', eagle: 'pillars',
  crab: 'crab', eta: 'carina', tycho: 'tycho', casa: 'casa', '47tuc': '47tuc', m13: 'm13',
};
for (const o of OBJECTS) o.photo = PHOTO_OF[o.id];

/** The two satellites and the neighbor drawn when the view is wide enough: longitude, latitude, distance, size. */
export const NEIGHBORS = [
  { id: 'lmc', name: 'Large Magellanic Cloud', pos: place(280.47, -32.89, 160000), size: 9000, from: 2.5e5 },
  { id: 'smc', name: 'Small Magellanic Cloud', pos: place(302.81, -44.33, 200000), size: 5000, from: 3.5e5 },
  { id: 'm31', name: 'Andromeda galaxy', pos: place(121.17, -21.57, 2.5e6), size: 75000, from: 2.5e6 },
];

export const GLOBS = GLOBULARS.map(([name, l, b, d]) => ({ name, pos: place(l, b, d * KPC) }));

export const W_LO = 30, W_HI = 8e6; // the widest and narrowest views, light-years across
