// Nebulae: five kinds of cloud, sorted by what makes them visible.
//
// Three are the same thing seen under different light: a cloud of gas and
// dust near a star. With no star close enough it is a dark nebula; lit by a
// star too cool to ionize hydrogen it is a reflection nebula; around a star
// hotter than about 25,000 K (spectral type B1) it is an emission nebula.
// The other two are gas thrown off by a dying star: a planetary nebula and a
// supernova remnant.
//
// What is computed: the size of the glowing bubble around a hot star is the
// Strömgren radius, the distance at which the star's ionizing light is used
// up, for gas of 100 hydrogen atoms per cubic centimeter. The space outside
// the cloud is treated as nearly empty, so a hot star outside it ionizes a
// skin on the side facing it. The drawing follows the same balance along the
// line from the star to each spot, so dense knots cast shadows. A supernova
// remnant's size follows the standard stages (debris coasting at 10,000
// km/s, then the Sedov–Taylor law, radius growing as time to the power 0.4,
// then slower still once it cools after about 30,000 years), blended
// smoothly, with the speed taken from the slope.
//
// Reviewed 2026-12-02 by a second model against the literature; see the
// fact-check log in CLAUDE.md for what was corrected.
//
// What is representative: a star's brightness and its output of ionizing
// light as a function of temperature are rounded main-sequence values (after
// Martins et al. 2005 for O stars); real clouds are far from uniform; a
// planetary nebula's expansion (25 km/s) and its central star's temperature
// are typical figures; whether a cloud "shows" by reflected light is a
// simple threshold on the starlight reaching it.
//
// Checked by web search on 2026-12-02: Theta1 Orionis C at 39,000 K; the
// distances and ages of the Horsehead, Barnard 68, the Ring, the Helix,
// Cassiopeia A, the Veil and the Lagoon; Huggins's 1864 spectrum; the Iris
// Nebula (about 1,300 light-years, lit by HD 200775, a B-type star of about
// 17,000 K); and that Tycho's remnant in Cassiopeia is from a Type Ia.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;

/** Interpolate in a table of [x, y] pairs, with x ascending. */
function table(T, rows) {
  if (T <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) {
    if (T <= rows[i][0]) return lerp(rows[i - 1][1], rows[i][1], (T - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
  }
  return rows[rows.length - 1][1];
}

export const T_LO = 3000, T_HI = 50000; // the star's surface, K
export const D_HI = 60; // the star's distance from the middle of the cloud, light-years
export const CLOUD_R = 5; // the cloud's radius, light-years
export const IONIZE_T = 25000;

// log10 of a main-sequence star's brightness in Suns, by surface temperature.
const LUM = [[3000, -3], [3700, -1.3], [5200, -0.4], [5772, 0], [7500, 0.8], [10000, 1.6], [15000, 2.8], [22000, 3.75], [30000, 4.7], [37000, 5.3], [44000, 5.8], [50000, 6.1]];
// log10 of the hydrogen-ionizing photons it gives off each second.
const IONIZING = [[15000, 41], [20000, 43.5], [25000, 45.5], [30000, 47.7], [33000, 48.1], [37000, 48.7], [41000, 49.2], [45000, 49.6], [50000, 49.9]];

export function spectralType(T) {
  const [letter, name] = T >= 30000 ? ['O', 'blue'] : T >= 10000 ? ['B', 'blue-white'] : T >= 7500 ? ['A', 'white'] : T >= 6000 ? ['F', 'yellow-white'] : T >= 5200 ? ['G', 'yellow'] : T >= 3700 ? ['K', 'orange'] : ['M', 'red'];
  return { letter, name };
}

/** The cloud scene: a star of surface temperature T, a distance d (light-years) from the middle of the cloud. */
export function cloud(T, d) {
  const L = 10 ** table(T, LUM);
  const Q = T < 15000 ? 0 : 10 ** table(T, IONIZING);
  // Strömgren radius in light-years for 100 atoms per cubic centimeter: 10 light-years for 1e49 photons a second.
  const bubble = Q ? 10 * (Q / 1e49) ** (1 / 3) : 0;
  const gap = Math.max(d - CLOUD_R, 0); // from the star to the near edge of the cloud
  const inside = d < CLOUD_R;
  // Starlight reaching the cloud, in Suns per square light-year, and how brightly the dust shows by it.
  const light = L / Math.max(gap, 1) ** 2;
  const shine = clamp(Math.log10(Math.max(light, 1e-9)) / 3);
  // How far into the cloud the ultraviolet gets. Inside the cloud that is the bubble. From outside, the
  // space between is nearly empty, so the light arrives thinned only by distance and ionizes a skin on
  // the side facing the star: depth = bubble³ / (3 × gap²), from the same balance as the bubble.
  const depth = !Q ? 0 : inside ? bubble : Math.min(bubble ** 3 / (3 * Math.max(gap, 0.5) ** 2), 2 * CLOUD_R);
  const glows = depth >= 0.05;
  const share = clamp(depth / (inside ? CLOUD_R * 1.2 : CLOUD_R * 2)); // roughly how much of the cloud glows
  const kind = glows && share >= 0.3 ? 'emission' : shine >= 0.12 ? 'reflection' : glows ? 'emission' : 'dark';
  // A cloud that is mostly lit by reflection, with a small glowing patch or rim.
  const mixed = glows && kind === 'reflection';
  return { T, d, L, Q, bubble, gap, light, shine, depth, glows, share, mixed, kind, inside };
}

const YEAR_LY = 1 / 299792.458; // light-years covered in a year at 1 km/s

/** How strongly doubly ionized oxygen shows, 0 to 1: it takes a star well above 30,000 K to make it. */
export const oxygen = (T) => clamp((T - 28000) / 12000);

/** A planetary nebula `age` years after the star shed its outer layers. */
export function planetary(age) {
  const speed = 25; // km/s
  const radius = age * speed * YEAR_LY;
  // The exposed core heats up as it shrinks, then starts to cool as a white dwarf. How fast depends
  // strongly on its mass; this is a middling track.
  const T = table(age, [[0, 6000], [600, 30000], [1000, 50000], [4000, 110000], [8000, 120000], [25000, 85000]]);
  const glows = T >= IONIZE_T;
  const fade = age < 12000 ? 1 : clamp(1 - (age - 12000) / 16000, 0.15, 1);
  return { age, speed, radius, T, glows, fade, kind: 'planetary', stage: !glows ? 'Not yet lit' : age < 12000 ? 'Glowing' : 'Thinning out' };
}

/** A supernova remnant's radius in light-years at `t` years, for 10^44 joules in gas of one atom per cubic centimeter. */
function remnantRadius(t) {
  const free = 10000 * YEAR_LY * t; // debris coasting at 10,000 km/s
  const sedov = 16.5 * (t / 1000) ** 0.4; // Sedov–Taylor: slowed by the gas it has swept up
  const cool = 16.5 * 30 ** 0.4 * (t / 30000) ** 0.3; // after about 30,000 years it radiates its heat away
  // Whichever is smallest governs, with smooth hand-overs between them.
  return (free ** -3 + sedov ** -3 + cool ** -3) ** (-1 / 3);
}
/** A supernova remnant `age` years after the explosion. */
export function remnant(age) {
  const radius = remnantRadius(age);
  const speed = (remnantRadius(age * 1.01) - remnantRadius(age * 0.99)) / (0.02 * age) / YEAR_LY;
  const stage = age < 300 ? 'Free expansion' : age < 30000 ? 'Sweeping up gas' : 'Cooling and fading';
  // Gas just behind the shock: 14 million K at 1,000 km/s, rising with the square of the speed.
  const T = 1.4e7 * (speed / 1000) ** 2;
  const fade = clamp(1.15 - Math.log10(age / 300) / 2.9, 0.12, 1);
  return { age, radius, speed, T, stage, fade, kind: 'remnant' };
}

export const AGE = { planetary: [100, 25000], remnant: [10, 100000] };

// Bright lines in visible light, as [wavelength in nanometers, name]. Strengths are per kind, below.
const LINES = { Ha: [656.3, 'hydrogen, 656 nm'], Hb: [486.1, 'hydrogen, 486 nm'], O3: [500.7, 'oxygen, 501 nm'], O3b: [495.9, ''], N2: [658.4, ''], S2: [671.6, 'sulfur, 672 nm'], He: [587.6, ''] };

export const KINDS = {
  dark: {
    name: 'Dark nebula', short: 'Dark',
    lit: 'A cloud that blocks the light behind it',
    text: 'A cold, dense cloud of gas and dust with no star close enough to light it. It shows only as a hole in the sky, a shape cut out of the stars or the glowing gas behind it. Inside it is 10 to 20 degrees above absolute zero, cold enough for gravity to pull it together. This is where stars are born. Bring a star close and the same cloud becomes one of the next two kinds.',
    spectrum: { glow: 0, lines: {}, note: 'No light of its own in visible light. It glows faintly in the far infrared and in radio waves, which pass through the dust.' },
    examples: [
      { photo: 'horsehead', name: 'The Horsehead Nebula', sub: 'Orion, about 1,400 light-years; dark against glowing gas behind it', set: { T: 3200, d: 60 } },
      { photo: 'barnard68', name: 'Barnard 68', sub: 'Ophiuchus, 400 to 500 light-years; half a light-year across', set: { T: 3200, d: 60 } },
      { photo: 'coalsack', name: 'The Coalsack', sub: 'Next to the Southern Cross, about 600 light-years', set: { T: 5772, d: 45 } },
    ],
    links: [['birth', 'How a cloud like this becomes stars']],
  },
  reflection: {
    name: 'Reflection nebula', short: 'Reflection',
    lit: 'Dust scattering a star’s light',
    text: 'The same kind of cloud as a dark nebula, with a star close enough to light it but not hot enough to make its gas glow. Dust grains scatter the starlight toward us. They scatter blue light more than red, much as air does to make the daytime sky blue, so the nebula looks bluer than the star that lights it.',
    spectrum: { glow: 1, lines: {}, note: 'The star’s own spectrum, copied and tilted toward the blue: a smooth band of every color crossed by the star’s dark lines. No bright lines.' },
    examples: [
      { photo: 'pleiades', name: 'The Pleiades', sub: 'Taurus, 444 light-years; blue haze around B-type stars', set: { T: 13000, d: 2 } },
      { photo: 'iris', name: 'The Iris Nebula', sub: 'Cepheus, about 1,300 light-years; lit by one hot B-type star', set: { T: 18000, d: 1 } },
      { photo: 'm78', name: 'Messier 78', sub: 'Orion, about 1,350 light-years', set: { T: 18000, d: 3 } },
    ],
    links: [['cluster?c=pleiades', 'The Pleiades as a cluster of stars']],
  },
  emission: {
    name: 'Emission nebula', short: 'Emission',
    lit: 'Gas glowing by its own light',
    text: 'The same kind of cloud again, with a star in or near it hot enough to make the gas itself glow. A star hotter than about 25,000 K gives off ultraviolet light strong enough to tear hydrogen atoms apart. When the electrons rejoin, the gas gives the energy back as light of a few exact colors, above all the red of hydrogen. The colors are exact because an atom can hold its electrons only at certain energies, and each step down gives off one color. Astronomers call it an H II region. Among ordinary stars only the hottest, heaviest can do it, and they are young, so an emission nebula marks a place where stars have just formed.',
    spectrum: { glow: 0.08, lines: { Ha: 1, N2: 0.3, Hb: 0.35, O3: 0.6, O3b: 0.2, S2: 0.12, He: 0.08 }, note: 'Bright lines on a dark background, the opposite of a star’s spectrum. Red hydrogen at 656 nm is strongest, which is why these nebulae photograph pink.' },
    examples: [
      { photo: 'orionNebula', name: 'The Orion Nebula', sub: '1,300 light-years; lit by Theta¹ Orionis C, 39,000 K', set: { T: 39000, d: 0 } },
      { photo: 'lagoon', name: 'The Lagoon Nebula', sub: 'Sagittarius, 4,000 to 5,000 light-years', set: { T: 44000, d: 1 } },
      { photo: 'carina', name: 'The Carina Nebula', sub: 'About 7,500 light-years; home of Eta Carinae', set: { T: 48000, d: 0 }, link: 'star?star=eta' },
    ],
    links: [['birth?m=20', 'The kind of star that lights one'], ['cluster?c=orion', 'The young cluster inside the Orion Nebula'], ['galaxy?part=arms', 'Where they sit in the galaxy']],
  },
  planetary: {
    name: 'Planetary nebula', short: 'Planetary',
    lit: 'The shed layers of a dying Sun-like star',
    text: 'Not a cloud that was already there: gas thrown off by a dying star. A star of up to about 8 Suns ends by pushing its outer layers into space. The bare core left in the middle is so hot that its ultraviolet light makes the drifting shell glow, green-blue from oxygen and red from hydrogen. It lasts only about 20,000 years before the gas thins out and the core cools. Nothing to do with planets: they looked like planets’ disks in early telescopes.',
    spectrum: { glow: 0.05, lines: { O3: 1, O3b: 0.33, Ha: 0.75, N2: 0.35, Hb: 0.25, He: 0.04, S2: 0.06 }, note: 'Bright lines again, but here the green pair from oxygen at 496 and 501 nm is often strongest, because the central star is far hotter than any ordinary star.' },
    examples: [
      { photo: 'catseye', name: 'The Cat’s Eye Nebula', sub: 'Draco; its bright core is only about 1,000 years old', set: { age: 1000 } },
      { photo: 'ring', name: 'The Ring Nebula', sub: 'Lyra, about 2,600 light-years; about 7,000 years old', set: { age: 7000 } },
      { photo: 'helix', name: 'The Helix Nebula', sub: 'Aquarius, about 650 light-years; about 10,600 years old', set: { age: 10600 } },
    ],
    links: [['death?m=1', 'Watch a star make one'], ['star?star=sun&u=0.93', 'The Sun shedding its layers']],
  },
  remnant: {
    name: 'Supernova remnant', short: 'Remnant',
    lit: 'The wreckage of an exploded star',
    text: 'Not a cloud that was already there: the debris of a supernova, flung out at thousands of kilometers a second. It plows into the thin gas between the stars and heats it to millions of degrees, so a young remnant shines mostly in X-rays and radio waves. As it sweeps up more gas it slows, cools and breaks into glowing threads. After about 100,000 years it has faded into the gas around it, carrying the star’s heavy elements with it.',
    spectrum: { glow: 0.03, lines: { S2: 0.9, Ha: 0.8, N2: 0.5, O3: 0.7, O3b: 0.23, Hb: 0.2 }, note: 'Bright lines made by shock waves, not starlight, which shows as unusually strong sulfur at 672 nm. Electrons spiraling in magnetic fields add a smooth glow in radio waves and X-rays, and in visible light only where a pulsar powers it, as in the Crab.' },
    examples: [
      { photo: 'casa', name: 'Cassiopeia A', sub: 'About 11,000 light-years; its light arrived in the late 1600s', set: { age: 350 } },
      { photo: 'tycho', name: 'Tycho’s supernova remnant', sub: 'Cassiopeia; the Type Ia supernova of 1572', set: { age: 454 } },
      { photo: 'veil', name: 'The Veil Nebula', sub: 'Cygnus, about 2,400 light-years; about 20,000 years old', set: { age: 20000 } },
    ],
    links: [['death?m=18', 'Watch a star explode'], ['typeia', 'The other kind of supernova']],
  },
};
export { LINES };


export const FACTS = [
  '<b>Nebula is Latin for cloud.</b> Until the 1920s the word covered anything fuzzy in the sky, including what turned out to be other galaxies.',
  '<b>The spectrum tells them apart.</b> Reflected starlight is a smooth band with dark lines. Glowing gas is a few bright lines. William Huggins used this in 1864 to show that some nebulae are gas and not unresolved stars.',
  '<b>Nebulium.</b> The green oxygen lines were long put down to an unknown element, “nebulium”. In 1927 Ira Bowen showed they come from oxygen that has lost two electrons. An atom set up to give off that light waits about 40 seconds first. In gas as dense as air it would be hit billions of times a second and loses the energy to a collision; in a nebula’s thin gas nothing hits it, so the light comes out.',
  '<b>Why emission nebulae are red and reflection nebulae blue:</b> red is the color hydrogen gives off at 656 nm (called H-alpha); blue is what dust scatters best.',
  '<b>The gas between the stars is about 90% hydrogen atoms</b> and most of the rest helium. Dust is only about 1% of the mass, but it does nearly all the blocking of light.',
  '<b>The Orion Nebula is the nearest large stellar nursery,</b> visible to the naked eye as the middle “star” of Orion’s sword.',
  '<b>Messier’s catalog</b> of fuzzy objects, first published in 1774 so comet hunters could ignore them and later extended to 110, starts with a supernova remnant: M1, the Crab Nebula.',
];
