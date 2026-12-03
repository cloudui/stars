// How long a star burns hydrogen, and then helium, by the mass it is born
// with, for the Sun's composition. One table for every page: the death page,
// the life map and the clusters page all read it from here.
//
// SOURCES (checked December 2026 against the papers themselves)
// - 0.8 to 120 Suns: Ekström et al. (2012), "Grids of stellar models with
//   rotation I", A&A 537, A146, Table 2, non-rotating models at Z = 0.014,
//   exactly as printed. A burning stage starts when 0.3% of its fuel is used
//   and ends when the fuel's share of the core drops below 1e-5. So the
//   hydrogen figure is the time to the end of hydrogen in the core: 8.5
//   billion years for the Sun. The Sun then burns hydrogen in a shell and
//   changes little until about 10 billion years (Schröder & Smith 2008),
//   which is the figure usually quoted for its life on the main sequence.
// - 0.5 Suns: Mowlavi et al. (2012), A&A 541, A41, the same Geneva code as
//   Ekström: "between 69 Gyr at Z = 0.006 and 76 Gyr at Z = 0.04". 72 billion
//   years is read between the two for the Sun's Z = 0.014 (not printed).
// - 0.08 to 0.2 Suns: Laughlin, Bodenheimer & Adams (1997), "The end of the
//   main sequence", ApJ 482, 420, solar composition: about 1e13 years for the
//   lightest star (0.08 Suns), "somewhat more than 6 trillion years" of
//   burning for 0.1 Suns, and about 1e12 years for 0.2 Suns. A red dwarf is
//   stirred all the way through, so this is nearly all of its hydrogen, not
//   just the core's. Between these points the table is interpolated in log-log
//   space; it gives Proxima Centauri (0.122 Suns) about 3.6 trillion years,
//   in line with the 4 trillion on its own page. Adams, Laughlin & Graves
//   (2004) round the same models to 1 trillion at 0.25 Suns and 12 trillion
//   at 0.08: these are read off a plot, good to a few tens of percent.
// - Between 0.2 and 0.8 Suns nothing is printed but the 0.5 point, so values
//   there are interpolations.
// - Helium: the same Ekström table, core helium burning. Below 2 Suns helium
//   ignites in a flash and then burns for about 100 million years whatever the
//   mass (the horizontal branch and red clump); the 110 is rounded, not
//   Ekström's.

/** Interpolate a table of [x, y] pairs in log-log space, extending the end slopes. */
export function logTable(tab, x) {
  let i = 0;
  while (i < tab.length - 2 && x > tab[i + 1][0]) i++;
  const [x0, y0] = tab[i], [x1, y1] = tab[i + 1];
  return y0 * Math.pow(y1 / y0, Math.log(x / x0) / Math.log(x1 / x0));
}

// [mass in Suns, hydrogen burning in million years]. Below 0.8: Laughlin et al. (1997) and Mowlavi et al. (2012).
const T_H = [[0.08, 1e7], [0.1, 6e6], [0.2, 1e6], [0.5, 72000],
  // Ekström et al. (2012), Table 2, non-rotating.
  [0.8, 21552.7], [0.9, 13461.1], [1, 8540.3], [1.1, 5464.7], [1.25, 4352.9], [1.35, 3221.6], [1.5, 2241.8], [1.7, 1633.8], [2, 1008.8], [2.5, 537.9], [3, 320.6], [4, 152.1], [5, 88.19], [7, 41.72], [9, 26.26], [12, 15.33], [15, 11.02], [20, 7.74], [25, 6.31], [32, 5.207], [40, 4.439], [60, 3.53], [85, 3.024], [120, 2.672]];

// [mass in Suns, core helium burning in million years]: Ekström et al. (2012), Table 2, from 2.5 Suns up.
const T_HE = [[0.5, 110], [2, 110], [2.5, 236.8], [3, 117.1], [4, 37.75], [5, 19.38], [7, 6.919], [9, 3.492], [12, 2.124], [15, 1.315], [20, 0.874], [25, 0.692], [32, 0.543], [40, 0.478], [60, 0.397], [85, 0.348], [120, 0.308]];

/** Years of hydrogen burning, for the Sun's composition: in the core for stars from about 0.35 Suns up, the whole star below. */
export const hydrogenLife = (m) => logTable(T_H, m) * 1e6;

/**
 * How many significant figures the hydrogen lifetime deserves: two where it is read from a model grid (0.8 Suns and
 * up; in the same paper, rotation alone lengthens it by up to about 25%), one below, where it is interpolated between
 * a few published points.
 */
export const lifeDigits = (m) => (m < 0.8 ? 1 : 2);

/** Years of helium burning in the core, for the Sun's composition. */
export const heliumLife = (m) => logTable(T_HE, m) * 1e6;
