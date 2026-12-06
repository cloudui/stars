// The encounter itself, computed. Pure arithmetic: it runs in the page, in a worker and in Node.
//
// The method is Toomre & Toomre's (1972, ApJ 178, 623), the paper that showed tails and bridges are tides:
// each galaxy is one rigid lump of gravity, and its disk is a few thousand stars that feel both lumps but not
// each other ("test particles"). What is added here, and is NOT in their method:
//   - each lump is an extended halo with a flat rotation curve (they used point masses);
//   - a drag on the two centers where the halos overlap, standing in for dynamical friction, the effect that
//     really makes galaxies merge (Chandrasekhar 1943). Its strength is set by hand so that an equal pair
//     merges about one to one and a half billion years after a first pass at one disk radius, the range full
//     simulations give (e.g. Jiang et al. 2008; Boylan-Kolchin et al. 2008); a nearly head-on equal pair takes
//     0.7 to 0.9 billion and a wide one (2.5 radii) about 3. It is weaker for a lighter companion, as it is in
//     nature. The stars' paths are computed; the timing of the merger is fitted. One wrinkle: companions under
//     1 to 4 start on a bound orbit (see orbit), with less energy to lose, so close to head-on a 1-to-10 pair
//     can finish slightly sooner than a 1-to-4 one.
// The halos are light and compact: each galaxy's rotation curve stays flat to 3.5 disk radii (175,000 light-years),
// which makes it about 600 billion Suns in all, on the low side for a galaxy this size. Heavier, wider halos were
// tried first (8 radii, 1.4 trillion Suns) and gave passes too fast to throw real tails: under 5% of stars, and
// no difference between a disk turning with the orbit and one against it. That fits the published work, though
// the cause was argued over: long tails need a potential that is not too deep near the disk, an escape speed
// under about 2.5 times the rotation speed (Dubinski, Mihos & Hernquist 1996, 1999); a heavy halo can still
// make them if it is not compact (Springel & White 1999).
// What the method cannot do: the stars' own gravity (so no bars or spiral waves of their own, and the remnant
// is scrambled less than a real one), gas, or new stars.
//
// Units: length 50,000 light-years (the larger disk's radius), speed 220 km/s (its rotation speed), so time is
// 68 million years. The orbit lies in the x–y plane and turns counterclockwise; first pass is on the +x side.

export const LY = 50000, KMS = 220, MYR = 68.2;
export const T_END = 66, T_PASS = 10;          // the whole run, and when first pass falls (units of time)
export const DT = 0.02, SNAP = 10;              // step, and steps between stored frames
export const FRAMES = Math.round(T_END / DT / SNAP) + 1;
export const Q = 2000;                          // stored positions are whole numbers of 1/Q units (±16 units)

const HALO = 3.5, CORE = 0.05, SOFT = 1;        // halo edge, core of the rotation curve, softening between the two halos
const DRAG = 0.3, DRAG_R = 2.5;                // dynamical-friction stand-in: strength and reach

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** The two galaxies for a mass ratio q (companion over main, 0.05 to 1). Speed goes as mass^1/4 (the
 * Tully–Fisher relation, roughly) and size as mass^1/2, so mass = speed² × size holds. */
export function pair(q) {
  const g = (m) => ({ m, v: m ** 0.25, edge: HALO * Math.sqrt(m), disk: Math.sqrt(m), core: CORE * Math.sqrt(m) });
  return [g(1), g(q)];
}

/** The share of a disk's light a star that starts at distance d (in disk radii) stands for, 1 at most: an
 * exponential disk with a scale length of 0.3 radii, sampled evenly in d. */
export const diskLight = (d) => d * Math.exp(-d / 0.3) / 0.1104;

/** Pull toward a galaxy's center at distance² r2, divided by distance: multiply by the offset to get the acceleration. */
function pull(g, r2) {
  const r = Math.sqrt(r2);
  return g.v * g.v / (r2 + g.core * g.core) * (r > g.edge ? g.edge / r : 1);
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The path of the two centers: separation vector (2 relative to 1) at every step, and what happened. */
function orbit(q, rp) {
  const GM = HALO * (1 + q), steps = Math.round(T_END / DT);
  const acc = (x, y, vx, vy, drag) => {
    const r2 = x * x + y * y, k = -GM / (r2 + SOFT * SOFT) ** 1.5;
    let ax = k * x, ay = k * y;
    if (drag) {
      // Strongest where the halos overlap, weaker for a fast pass and for a light companion.
      const v2 = vx * vx + vy * vy, f = DRAG * (4 * q / (1 + q) ** 2) ** 1.3 / (1 + r2 / (DRAG_R * DRAG_R)) ** 2 / (1 + v2 / (3 * (1 + q))) ** 1.5 * (1 + 3 / (1 + r2 / 0.6));
      ax -= f * vx; ay -= f * vy;
    }
    return [ax, ay];
  };
  // Back from first pass with no drag, to find where to start. A well-matched pair is on the orbit that only
  // just escapes: two galaxies falling together for the first time. A light companion is already a satellite, so
  // it is given a bound orbit (down to 0.82 of escape speed at 1 to 20) and starts from its farthest point.
  const bound = 1 - 0.18 * (1 - clamp((q - 0.05) / 0.2));
  let x = rp, y = 0, vx = 0, vy = bound * Math.sqrt(2 * GM / Math.sqrt(rp * rp + SOFT * SOFT));
  const back = Math.round(T_PASS / DT);
  { let [ax, ay] = acc(x, y, 0, 0, false), was = 0;
    for (let i = 0; i < back; i++) {
      vx -= ax * DT / 2; vy -= ay * DT / 2; x -= vx * DT; y -= vy * DT;
      [ax, ay] = acc(x, y, 0, 0, false); vx -= ax * DT / 2; vy -= ay * DT / 2;
      const r = x * x + y * y;
      if (r < was) break;
      was = r;
    } }
  const path = new Float32Array((steps + 1) * 2), vel = new Float32Array((steps + 1) * 2);
  let merged = -1, passes = [], prev = Infinity, falling = true, farthest = 0;
  for (let i = 0; i <= steps; i++) {
    path[i * 2] = x; path[i * 2 + 1] = y; vel[i * 2] = vx; vel[i * 2 + 1] = vy;
    const r = Math.hypot(x, y);
    if (merged < 0) {
      farthest = Math.max(farthest, r);
      // A close pass: the separation stops shrinking, well inside the farthest it has been.
      if (falling && r > prev) { if (prev < 0.8 * farthest) passes.push((i - 1) * DT); falling = false; } else if (!falling && r < prev) falling = true;
      prev = r;
      // Bound tightly at the middle: from here the two centers are one.
      if (r < 0.12 && vx * vx + vy * vy < 2.2 && passes.length) merged = i * DT;
    }
    if (merged >= 0) { x *= 0.97; y *= 0.97; vx *= 0.97; vy *= 0.97; continue; }
    let [ax, ay] = acc(x, y, vx, vy, true);
    vx += ax * DT / 2; vy += ay * DT / 2; x += vx * DT; y += vy * DT;
    [ax, ay] = acc(x, y, vx, vy, true); vx += ax * DT / 2; vy += ay * DT / 2;
  }
  return { path, vel, steps, passes, merged };
}

/**
 * Run an encounter. q: mass ratio (0.05..1). rp: how close the centers come on first pass (units of the main
 * disk's radius). i1, i2: each disk's tilt to the orbit in degrees (0 turns with the orbit, 180 against it, 90
 * stands across the companion's path). n: stars in all. Returns stored frames of every star's position.
 */
export function simulate({ q = 1, rp = 1.2, i1 = 0, i2 = 0, n = 6000 } = {}) {
  q = clamp(q, 0.05, 1); rp = clamp(rp, 0.05, 3);
  const G = pair(q), o = orbit(q, rp), { path, steps } = o;
  const f1 = q / (1 + q), f2 = 1 / (1 + q);     // center 1 sits at -f1 × separation, center 2 at +f2 ×
  // Stars: two in three belong to the main galaxy for an equal pair, more for a light companion.
  const n2 = Math.max(60, Math.round(n * (0.14 + 0.36 * q))), n1 = n - n2;
  const pos = new Int16Array(FRAMES * n * 3), owner = new Uint8Array(n), start = new Float32Array(n);
  const r = rng(11);
  for (let p = 0; p < n; p++) {
    const gi = p % Math.round(n / n2) === 0 && p / Math.round(n / n2) < n2 ? 1 : 0, g = G[gi], inc = (gi ? i2 : i1) * Math.PI / 180;
    owner[p] = gi;
    // A thin disk out to its edge, on circular orbits with a little random motion. The stars are spread evenly in
    // distance from the middle, which puts far more of them in the outer disk than a real disk has: that is where
    // tails come from, and they need the numbers to draw as streams. The picture makes up for it by drawing each
    // star as bright as the share of a real disk's light it stands for (diskLight below).
    let d = 0.03 + 0.97 * r();
    start[p] = d; d *= g.disk;
    const a = r() * Math.PI * 2, vc = Math.sqrt(pull(g, d * d)) * d, jit = 0.04 * g.v;
    const lx = d * Math.cos(a), ly = d * Math.sin(a), lz = (r() - 0.5) * 0.05 * g.disk;
    const lvx = -vc * Math.sin(a) + (r() - 0.5) * jit, lvy = vc * Math.cos(a) + (r() - 0.5) * jit, lvz = (r() - 0.5) * jit;
    // Tip the disk about the x axis by its tilt.
    const c = Math.cos(inc), s = Math.sin(inc), sgn = gi ? f2 : -f1;
    let x = lx + sgn * path[0], y = ly * c - lz * s + sgn * path[1], z = ly * s + lz * c;
    let vx = lvx + sgn * o.vel[0], vy = lvy * c - lvz * s + sgn * o.vel[1], vz = lvy * s + lvz * c;
    // Leapfrog, written out flat: this loop runs some twenty million times.
    const v1s = G[0].v * G[0].v, c1s = G[0].core * G[0].core, e1 = G[0].edge, v2s = G[1].v * G[1].v, c2s = G[1].core * G[1].core, e2 = G[1].edge;
    let ax = 0, ay = 0, az = 0;
    for (let i = 0; i <= steps; i++) {
      const sx = path[i * 2], sy = path[i * 2 + 1];
      const x1 = x + f1 * sx, y1 = y + f1 * sy, x2 = x - f2 * sx, y2 = y - f2 * sy;
      const d1 = x1 * x1 + y1 * y1 + z * z, d2 = x2 * x2 + y2 * y2 + z * z;
      let k1 = v1s / (d1 + c1s), k2 = v2s / (d2 + c2s);
      if (d1 > e1 * e1) k1 *= e1 / Math.sqrt(d1);
      if (d2 > e2 * e2) k2 *= e2 / Math.sqrt(d2);
      const nx = -(k1 * x1 + k2 * x2), ny = -(k1 * y1 + k2 * y2), nz = -(k1 + k2) * z;
      if (i > 0) { vx += nx * DT / 2; vy += ny * DT / 2; vz += nz * DT / 2; }
      ax = nx; ay = ny; az = nz;
      if (i % SNAP === 0) {
        const k = (i / SNAP * n + p) * 3;
        pos[k] = clamp(Math.round(x * Q), -32767, 32767); pos[k + 1] = clamp(Math.round(y * Q), -32767, 32767); pos[k + 2] = clamp(Math.round(z * Q), -32767, 32767);
      }
      if (i === steps) break;
      vx += ax * DT / 2; vy += ay * DT / 2; vz += az * DT / 2;
      x += vx * DT; y += vy * DT; z += vz * DT;
    }
  }
  // The centers and their separation and speed at each stored frame.
  const c1 = new Float32Array(FRAMES * 2), c2 = new Float32Array(FRAMES * 2), sep = new Float32Array(FRAMES), speed = new Float32Array(FRAMES);
  for (let f = 0; f < FRAMES; f++) {
    const i = f * SNAP, sx = path[i * 2], sy = path[i * 2 + 1];
    c1[f * 2] = -f1 * sx; c1[f * 2 + 1] = -f1 * sy; c2[f * 2] = f2 * sx; c2[f * 2 + 1] = f2 * sy;
    sep[f] = Math.hypot(sx, sy); speed[f] = Math.hypot(o.vel[i * 2], o.vel[i * 2 + 1]);
  }
  return { q, rp, i1, i2, n, n1, n2, pos, owner, start, c1, c2, sep, speed, passes: o.passes, merged: o.merged, galaxies: G };
}
