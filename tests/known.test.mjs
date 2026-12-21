// The models against figures that were checked against sources; see docs/fact-check-log.md for each.
// If one of these fails, the model has drifted. Change the figure here only with a source for the new one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, loadSky } from './help.mjs';

const near = (got, want, within, what) => assert.ok(Math.abs(got - want) <= within, `${what}: got ${got}, expected ${want} ± ${within}`);
const share = (got, want, part, what) => near(got, want, Math.abs(want) * part, what);

test('eclipses match NASA and JPL', async () => {
  const E = await load('moon/ephem.js');
  const on = (y, m, d) => E.syzygies(E.jdOf(y, m, d), E.jdOf(y, m, d) + 1).find((e) => e.eclipse)?.eclipse;
  const usa = on(2024, 4, 8); assert.equal(usa?.type, 'total');
  near(usa.jd, E.jdOf(2024, 4, 8, 18, 17), 2 / 1440, 'middle of the April 2024 eclipse'); share(usa.widthKm, 198, 0.03, 'its track, km');
  assert.equal(on(2023, 4, 20)?.type, 'hybrid');
  share(on(2017, 8, 21).widthKm, 115, 0.03, 'track of August 2017, km');
  const red = on(2025, 3, 14); assert.equal(red?.type, 'total');
  near(red.seconds / 60, 65, 1, 'totality of March 2025, minutes'); near(red.mag, 1.178, 0.005, 'its magnitude');
  const century = E.syzygies(E.jdOf(2001, 1, 1), E.jdOf(2100, 12, 31)).filter((e) => e.eclipse?.body === 'sun').map((e) => e.eclipse.type);
  assert.equal(century.filter((t) => t === 'total').length, 68, 'total solar eclipses, 2001 to 2100');
});

test('lifetimes follow the published models, and heavier is always shorter', async () => {
  const { hydrogenLife: life } = await load('data/lifetimes.js');
  for (const [m, years] of [[0.5, 7.2e10], [1, 8.5e9], [3, 3.21e8], [9, 2.6e7], [25, 6.3e6]]) share(life(m), years, 0.03, `hydrogen life at ${m} Suns`);
  for (let m = 0.08; m < 119; m *= 1.05) assert.ok(life(m * 1.05) <= life(m), `a star of ${m} Suns should outlive a heavier one`);
});

test('cluster turnoffs', async () => {
  const C = await load('cluster/model.js');
  for (const [id, m] of [['hyades', 2.4], ['m67', 1.3], ['47tuc', 0.87], ['m13', 0.78]]) { const r = C.REAL.find((x) => x.id === id); share(C.turnoffMass(r.age, C.metalZ(r.feh)), m, 0.03, `turnoff of ${id}`); }
  assert.equal(C.turnoff(2e9, 0).cls, 'F');
});

test('remnant sizes and limits', async () => {
  const R = await load('data/remnants.js');
  assert.equal(R.CHANDRASEKHAR, 1.44);
  // The formula is for a cold white dwarf; Sirius B is hot, so a few percent wider.
  share(R.whiteDwarfRadius(1.018), 0.0081, 0.08, 'Sirius B, in Suns'); share(R.horizonKm(1), 2.953, 0.01, 'horizon of one Sun, km');
  assert.ok(R.whiteDwarfRadius(1.2) < R.whiteDwarfRadius(0.6), 'a heavier white dwarf is smaller');
});

test('the Milky Way turns at 233 km/s here', async () => {
  const G = await load('galaxy/model.js'); near(G.speeds(G.R0_KPC).total, 233, 2, 'speed at the Sun');
});

test('real active galaxies get the class astronomers give them', async () => {
  const A = await load('active/model.js');
  const want = { sgra: 'quiet', m87: 'radio', cena: 'radio', n4151: 'seyfert1', n1068: 'seyfert2', '3c273': 'rlq', cyga: 'nlrg', mrk421: 'bllac', ton618: 'rlq' };
  assert.deepEqual(Object.fromEntries(A.REAL.map((r) => [r.id, A.classify(A.nucleus(r), r.tilt)])), want);
});

test('pole stars, now and in 2830 BC', async () => {
  const { Y, sky } = await loadSky(); const pole = (year) => Y.poleStar(sky, Y.frames({ day: 14, hour: 22, lat: 40, year }), 40);
  assert.equal(pole(2026)[0], 'Polaris'); near(pole(2026)[1], 0.63, 0.02, 'Polaris from the pole now');
  assert.equal(pole(-2829)[0], 'Thuban'); near(pole(-2829)[1], 0.2, 0.05, 'Thuban from the pole in 2830 BC');
  assert.equal(sky.cons.length, 88);
});

test('the Sun is what it should be today', async () => {
  const { STARS } = await load('data/index.js'); const sun = STARS.find((s) => s.id === 'sun'), now = sun.stateAt(sun.nowU);
  share(now.R, 1, 0.01, 'radius'); share(now.L, 1, 0.02, 'light'); near(now.Teff, 5772, 15, 'surface, K'); share(now.M, 1, 0.01, 'mass');
});
