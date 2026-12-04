// The limits and sizes of the three kinds of stellar remnant, in one place for
// every page that uses them (the death page, the pairs page, the clusters page
// and the remnants page).
//
// White dwarfs: Nauenberg's (1972) fit to Chandrasekhar's mass–radius relation
// for cold carbon–oxygen matter (two nucleons per electron), which reaches
// zero width at 1.44 Suns. Real white dwarfs are a little wider: they are
// warm, and carry thin skins of helium and hydrogen. At 10,000 K the Montréal
// cooling models (Bédard et al. 2020) give 8,930 km for 0.6 Suns against
// 8,620 here, and 5,590 km for 1.0 Sun against 5,440. The lightest differ
// most: 18,300 km at 0.2 Suns against 14,400. In real white dwarfs the
// collapse sets in a little below the ideal limit, at about 1.38 to 1.40
// Suns (electrons squeezed into nuclei, and general relativity); the heaviest
// found, ZTF J1901+1458, is about 1.35.
//
// Neutron stars: the radius is not known exactly because what neutron-star
// matter is made of is not known. NICER's measurements put it near 12 to 13
// km for both a 1.4-Sun star and the 2.08-Sun PSR J0740+6620 (Salmi et al.
// 2024: 12.5 +1.3/−0.9 km; Dittmann et al. 2024: 12.9 +2.1/−1.1). The curve
// here is a representative one: about 12 km, shrinking a little toward the
// top, with a band of ±1.2 km for the spread between models.
//
// The heaviest neutron star: not known. Estimates from the merger GW170817
// and from heavy pulsars mostly fall between 2.2 and 2.5 Suns (Rezzolla et
// al. 2018: 2.01 to 2.16; Ruiz et al. 2018: 2.16 to 2.28; Shibata et al.
// 2019: up to about 2.3; PSR J0952−0607, Romani et al. 2022: 2.35 ± 0.17).
// Causality alone allows no more than about 3. The pages switch to a black
// hole at 2.3 and draw the band.
//
// Black holes: the event horizon of a black hole with no spin is 2GM/c², 2.95
// km per Sun; spinning at the maximum it shrinks to half that.

export const R_SUN_KM = 695700;

/** The Chandrasekhar limit for a carbon–oxygen white dwarf, in Suns. */
export const CHANDRASEKHAR = 1.44;
/** The lightest neutron stars a supernova is expected to leave (the lightest measured is 1.17). */
export const NS_MIN = 1.1;
/** Where the pages switch from neutron star to black hole, and the range the real limit is thought to lie in. */
export const NS_MAX = 2.3;
export const NS_MAX_RANGE = [2.2, 2.5];

/** GM/c² for one Sun, in km. */
export const GM_KM = 1.4766;

/** Width of a cold white dwarf of mass m (Suns), in solar radii (Nauenberg 1972). */
export function whiteDwarfRadius(m) {
  return 0.0126 * Math.pow(m, -1 / 3) * Math.sqrt(Math.max(1e-4, 1 - Math.pow(m / CHANDRASEKHAR, 4 / 3)));
}
export const whiteDwarfRadiusKm = (m) => R_SUN_KM * whiteDwarfRadius(m);

/** Radius of a neutron star of mass m (Suns), in km: a representative curve, about ±1.2 km. */
export function neutronStarRadiusKm(m) {
  const x = Math.min(1, Math.max(0, (m - NS_MIN) / (NS_MAX - NS_MIN)));
  return 12.1 - 0.6 * x ** 4;
}
export const NS_SPREAD_KM = 1.2;

/** Radius of the event horizon (km) of a black hole of mass m (Suns) and spin a (0 to 1). */
export const horizonKm = (m, a = 0) => GM_KM * m * (1 + Math.sqrt(1 - a * a));

/** Radii in units of GM/c², in the equator, for spin a (0 to 1). */
export function holeGeometry(a) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const isco = (s) => 3 + z2 + s * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
  const photon = (s) => 2 * (1 + Math.cos((2 / 3) * Math.acos(s * a)));
  return {
    horizon: 1 + Math.sqrt(1 - a * a),
    ergo: 2,
    photon: photon(-1), photonBack: photon(1),
    isco: isco(-1), iscoBack: isco(1),
    // Share of the mass-energy of gas that falling to the innermost orbit releases as light.
    efficiency: 1 - Math.sqrt(1 - 2 / (3 * isco(-1))),
  };
}
