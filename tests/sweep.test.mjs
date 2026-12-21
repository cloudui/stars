// Every model, pushed across the whole range of its sliders: no NaN, no "undefined" in a sentence, no crash.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, loadSky, steps, logSteps, sweep } from './help.mjs';

test('stars: every moment of every timeline', async () => {
  const { STARS } = await load('data/index.js'); const s = sweep();
  for (const star of STARS) for (const u of steps(0, 1, 201)) s.see({ star: star.id, u }, () => star.stateAt(u));
  s.done(assert);
});

test('star birth and star death: every mass', async () => {
  const B = await load('birth/model.js'), D = await load('death/fates.js'), L = await load('data/lifetimes.js'); const s = sweep();
  for (const m of logSteps(B.M_LO, B.M_HI, 300)) s.see({ birth: m }, () => B.outcome(m));
  for (const m of logSteps(D.M_LO, D.M_HI, 300)) s.see({ death: m }, () => [D.outcome(m), L.hydrogenLife(m), L.heliumLife(m)]);
  s.done(assert);
});

test('binaries: kinds, masses, gaps and swelling', async () => {
  const B = await load('binary/model.js'); const s = sweep(); const kinds = Object.entries(B.KINDS);
  for (const p of B.PAIRS) s.see({ pair: p.id }, () => B.solve({ ...p, w: 1 }));
  for (const [k1, K1] of kinds) for (const [k2, K2] of kinds) for (const m1 of [K1.lo, K1.hi]) for (const m2 of [K2.lo, K2.hi]) for (const a of logSteps(B.A_LO, B.A_HI, 8)) for (const w of k1 === 'ms' ? [1, 40] : [1]) {
    const set = { k1, m1, k2, m2, a, w }; s.see(set, () => B.solve(set));
  }
  s.done(assert);
});

test('Type Ia: both routes, every mass', async () => {
  const T = await load('typeia/model.js'); const s = sweep();
  for (const [route, r] of Object.entries(T.ROUTES)) for (const m of steps(r.lo, r.hi, 60)) for (const p of steps(0, 1, 11)) s.see({ route, m, p }, () => T.outcome(route, m, p));
  s.done(assert);
});

test('nebulae: star, distance and age', async () => {
  const N = await load('nebula/model.js'); const s = sweep();
  for (const T of logSteps(N.T_LO, N.T_HI, 40)) for (const d of steps(0, N.D_HI, 40)) s.see({ T, d }, () => N.cloud(T, d));
  for (const age of logSteps(...N.AGE.planetary, 100)) s.see({ planetary: age }, () => N.planetary(age));
  for (const age of logSteps(...N.AGE.remnant, 100)) s.see({ remnant: age }, () => N.remnant(age));
  s.done(assert);
});

test('clusters: every star at every age', async () => {
  const C = await load('cluster/model.js'); const s = sweep();
  for (const [kind, feh] of [['open', 0], ['globular', -1.5]]) {
    const stars = C.cluster(kind, feh).stars.filter((_, i, all) => i % 25 === 0 || i > all.length - 40);
    for (const age of logSteps(C.AGE_LO, C.AGE_HI, 30)) {
      s.see({ kind, age }, () => C.turnoffMass(age, C.metalZ(feh)));
      stars.forEach((star, i) => s.see({ kind, age, i, m: star.m }, () => C.evolve(star, age, {})));
    }
  }
  s.done(assert);
});

test('remnants: every mass, age and spin', async () => {
  const R = await load('remnants/model.js'); const s = sweep();
  for (const [kind, [lo, hi]] of Object.entries(R.RANGE)) for (const m of logSteps(lo, hi, 25)) for (const flavor of kind === 'ns' ? Object.keys(R.FLAVORS) : ['pulsar'])
    for (const t of [0, ...logSteps(1, 1e14, 25)]) for (const a of kind === 'bh' ? [0, 0.5, 0.998] : [0]) {
      const set = { kind, m, t, a, flavor }; s.see(set, () => [R.remnant(set), R.describe(R.remnant(set))]);
    }
  s.done(assert);
});

test('kinds of galaxy: the whole fork', async () => {
  const G = await load('galaxies/model.js'); const s = sweep();
  for (const p of steps(0, G.S_MAX, 131)) for (const bar of [0, 0.5, 1]) s.see({ s: p, bar }, () => [G.recipe(p, bar), G.classOf(p, bar), G.trends(p)]);
  s.done(assert);
});

test('active galaxies: mass, feeding, angle and jets', async () => {
  const A = await load('active/model.js'); const s = sweep();
  for (const m of logSteps(A.M_LO, A.M_HI, 13)) for (const lam of logSteps(A.LAM_LO, A.LAM_HI, 19)) for (const jet of [false, true]) for (const tilt of [0, 5, 30, 60, 90])
    s.see({ m, lam, jet, tilt }, () => { const n = A.nucleus({ m, lam, jet }), parts = A.parts(n); return [n, parts, A.classify(n, tilt), A.reasons(n, tilt), A.vitals(n), parts.map((p) => A.caption(p.id, n, tilt))]; });
  s.done(assert);
});

test('mergers: ratios, passes and spins', async () => {
  const S = await load('mergers/sim.js'), M = await load('mergers/model.js'); const s = sweep();
  for (const q of [M.Q_MIN, 0.25, 1]) for (const rp of [M.RP_MIN, 1.2, M.RP_MAX]) for (const i1 of [0, 90, 180]) {
    const set = { q, rp, i1, i2: 0 }, sim = S.simulate({ ...set, n: 120 });
    s.see(set, () => [sim.passes, [...sim.sep], [...sim.speed], M.outcome(sim, set), [...M.starbirth(sim, set)]]);
    for (const t of steps(0, M.T_END, 34)) s.see({ ...set, t }, () => [M.stageAt(sim, set, t), M.vitals(sim, set, t, 0)]);
  }
  s.done(assert);
});

test('the Sun: every cycle strength and time', async () => {
  const S = await load('sun/model.js'); const s = sweep();
  for (const P of [S.P_LO, 20, 80, 160, 285, S.P_HI]) for (const t of steps(0, S.T_MAX, 89)) s.see({ P, t }, () => {
    const now = S.sunAt(t, P);
    return [now, S.status(now), S.vitals(now), S.FEATURES.map((f) => S.VIEWS.map((v) => S.caption(f.id, now, v.id)))];
  });
  s.done(assert);
});

test('Sun, Earth and Moon: dates from 1900 to 2100', async () => {
  const M = await load('moon/model.js'); const s = sweep();
  // The step is not a whole number of days or months, so the dates fall at every hour and phase.
  for (let jd = M.JD_LO + 1; jd < M.JD_HI - 1; jd += 73.37) s.see({ jd }, () => { const m = M.moment(jd); return [m, M.status(m), M.vitals(m), M.FEATURES.map((f) => M.caption(f.id, m))]; });
  for (const r of M.REAL) s.see({ real: r.id }, () => { const m = M.moment(r.jd); return [m, M.vitals(m), M.caption(r.feature, m)]; });
  s.done(assert);
});

test('constellations: captions from the poles to the equator, 13,000 BC to AD 15,000', async () => {
  const { Y, sky } = await loadSky(); const s = sweep(); let i = 0;
  for (const lat of [-90, -45, 0, 40, 66, 90]) for (const year of [Y.YEAR_LO, -2829, 0, 2026, Y.YEAR_HI]) for (const day of [14, 172, 340]) for (const hour of [12.5, 21, 30]) {
    const f = Y.FEATURES[i % Y.FEATURES.length].id, c = sky.cons[(i * 7) % sky.cons.length]; i++;
    const set = { day, hour, lat, year, away: f === 'depth' ? 400 : 0, kyr: f === 'motion' ? 50 : 0, feature: f };
    const eye = [set.away / 3.26156, 0, 0]; // off to one side of the Sun, in parsecs
    s.see({ ...set, con: c.id }, () => { const fr = Y.frames(set); return [Y.caption(sky, set, fr, c, { eye, bodies: year === Y.NOW_YEAR ? Y.bodiesAt(sky, set, fr) : null }), Y.vitals(sky, set, fr), Y.conNow(sky, c, set, fr), Y.conFacts(sky, c, set), Y.sunCon(sky, fr)]; });
  }
  s.done(assert);
});
