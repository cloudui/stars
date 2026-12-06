// Draws an active galaxy's center at any zoom, from the black hole's horizon to the radio lobes.
//
// Everything shares one center, so the scene is rebuilt around the view: the world is one unit wide, and each
// part is a group scaled by (its size in light-years) / (the view's width in light-years). A part far too small
// to see or far too large to fit is switched off. That keeps ten powers of ten inside the numbers a graphics
// card can hold.
//
// The parts, from the inside out:
//   the black hole and inner disk: the remnants page's ray-traced hole (src/remnants/hole.js), with a wider disk;
//   the rest of the disk: a flat sheet painted by a shader, colored by the computed temperature at each radius;
//   hot thin gas (when fed slowly), fast clouds, the dust ring (clumps that glow, and clumps that only darken),
//   slow clouds in two cones, jets and lobes: soft points, using the Milky Way page's point shader;
//   the galaxy: the kinds-of-galaxy page's drawing.
// The 2D canvas over it carries the names and the ruler; the chart and the spectrum are on canvases of their own.

import * as THREE from 'three';
import { BONE, DIM, FAINT, GOLD, font } from '../compare/common.js';
import { blackbody } from '../scene/color.js';
import { layer } from '../galaxy/stage.js';
import { buildGalaxy } from '../galaxies/stage.js';
import { recipe } from '../galaxies/model.js';
import { createHole } from '../remnants/hole.js';
import { GEO, CLASSES, KNOWN, WL, BLAZAR_DEG, TORUS_DEG, LAM_LO, clamp, classify, nucleus, jetRatio, fmtLen } from './model.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const FOV = 30, HALF = Math.tan(FOV / 2 * RAD);
const HOLE_OUT = 30, HOLE_BOUND = 40; // GM/c²: where the ray-traced disk hands over to the painted one

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => (r() + r() + r() - 1.5) * 1.63;

// ---------- the painted disk ----------

// Black-body color from 1,000 K to 50,000 K, evenly in log temperature.
function ramp() {
  const N = 64, data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const c = blackbody(10 ** (3 + 1.7 * i / (N - 1))); data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], i * 4); }
  const tex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
const DISK_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRamp; uniform vec3 uCam;
uniform float uOut, uIsco, uTstar, uTime, uAlpha, uSide, uPx;
varying vec3 vL;
const float TAU = 6.2831853;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }
// Long, faint streaks around one ring, going around at that ring's own rate. Rings are spaced evenly in log
// radius. They are kept few and low in contrast: strong lumps with dark gaps between made the disk look like the
// iris of an eye, and a real disk this far out would look smooth.
float ring(float i, float phi, float t) {
  float r = exp((i + 0.5) / 12.0), w = 1.6 / pow(max(r / uIsco, 0.2), 1.5);
  float m = floor(3.0 + 4.0 * hash(i));
  float x = (phi / TAU + hash(i + 17.0) - w * t / TAU) * m, c = floor(x), f = fract(x);
  return mix(hash2(mod(c, m), i), hash2(mod(c + 1.0, m), i), smoothstep(0.0, 1.0, f));
}
void main() {
  float r = length(vL.xz);
  if (r > uOut || r < 12.0) discard;
  // The near half is drawn after the black hole and the far half before it.
  if (dot(vL, uCam) * uSide < 0.0) discard;
  float x = max(r / uIsco, 1.02);
  float T = uTstar * pow(x, -0.75) * pow(max(1.0 - sqrt(1.0 / x), 1e-4), 0.25);
  vec3 k = texture2D(uRamp, vec2(clamp((log(max(T, 1.0)) / 2.302585 - 3.0) / 1.7, 0.0, 1.0), 0.5)).rgb;
  float s = log(r) * 12.0, i0 = floor(s), phi = atan(vL.z, vL.x);
  float st = mix(ring(i0, phi, uTime), ring(i0 + 1.0, phi, uTime), smoothstep(0.0, 1.0, s - i0));
  // Rings are spaced by a twelfth of their radius, so toward the middle they crowd together without end. Where
  // they would be under a few pixels apart (uPx: pixels per GM/c²) the streaks give way to an even glow.
  st = mix(0.5, st, smoothstep(2.5, 9.0, r * uPx / 12.0));
  // The same shift of the light as in the ray-traced part: brighter on the side turning toward the eye.
  vec3 rd = normalize(vL - uCam);
  float ly = vL.z * rd.x - vL.x * rd.z;
  float g = sqrt(max(1.0 - 3.0 / r, 0.03)) / max(1.0 - pow(r, -1.5) * ly, 0.25);
  float boost = clamp(1.7 * g * g * g, 0.04, 2.4);
  // Hotter is brighter, much compressed: the true range from inner edge to outer is millions to one.
  float bright = 0.1 + 0.9 * pow(clamp(T / 20000.0, 0.0, 1.0), 0.55);
  float xin = (r - uIsco) / (${HOLE_OUT.toFixed(1)} - uIsco);
  float a = smoothstep(0.55, 1.0, xin) * (1.0 - smoothstep(0.72, 1.0, r / uOut)) * (0.9 + 0.1 * st) * uAlpha;
  gl_FragColor = vec4(k * (0.86 + 0.16 * st) * boost * bright * a, a);
}`;
function paintedDisk(side, tex) {
  const uniforms = {
    uRamp: { value: tex }, uCam: { value: new THREE.Vector3() }, uOut: { value: 1000 }, uIsco: { value: GEO.isco },
    uTstar: { value: 1e5 }, uTime: { value: 0 }, uAlpha: { value: 1 }, uSide: { value: side }, uPx: { value: 1 },
  };
  const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms, fragmentShader: DISK_FRAG,
    vertexShader: 'uniform float uOut; varying vec3 vL; void main(){ vL = position*uOut; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ---------- the parts made of points ----------
// Each is built once, in units of its own size (a radius of 1), from fixed seeds: the same every visit.

function hotGas() {
  const r = rng(3), pts = [];
  for (let i = 0; i < 700; i++) {
    const d = r() ** 0.8, ct = r() * 2 - 1, st = Math.sqrt(1 - ct * ct), ph = r() * TAU;
    const hot = 1 - d;
    pts.push([d * st * Math.cos(ph), d * ct * 0.55, d * st * Math.sin(ph), [1, 0.5 + 0.35 * hot, 0.25 + 0.5 * hot], 0.2 + 0.3 * d, 0.05 * (0.3 + hot)]);
  }
  return layer(pts, { min: 1.5, max: 220, solo: 1, fade: 0 });
}

const PINK = [1, 0.45, 0.6], ICE = [0.78, 0.86, 1];
function fastClouds(band, seed) {
  const r = rng(seed), pts = [], [r0, r1] = band;
  // Many small clouds in a thick, flattened swarm, thinning outward.
  for (let i = 0; i < 2600; i++) {
    const d = r0 + (r1 - r0) * r(), a = r() * TAU, h = gauss(r) * 0.2 * d, thin = 1.7 - d;
    pts.push([d * Math.cos(a), h, d * Math.sin(a), r() < 0.65 ? PINK : ICE, 0.011 + 0.02 * r() * r(), (0.3 + 0.55 * r()) * clamp(thin)]);
  }
  return layer(pts, { min: 1.1, max: 9, solo: 1.3, fade: 0 });
}

// The dust ring: clumps between the nearest place dust survives (1) and twelve times that, within 35 degrees of
// the plane. Each clump is a handful of dabs that darken what is behind them and a few that glow, brightest and
// hottest on the inner wall, which faces the disk.
function dustRing() {
  const r = rng(17), g2 = rng(19), dark = [], glow = [], grain = [];
  for (let c = 0; c < 650; c++) {
    // Crowded toward the inner wall, thinning outward.
    const R = 1 + 9 * r() ** 2, az = r() * TAU, lat = (r() * 2 - 1) * (90 - TORUS_DEG - 5) * RAD * (0.5 + 0.5 * Math.min(1, (R - 1) / 2));
    const cx = R * Math.cos(az), cz = R * Math.sin(az), cy = R * Math.tan(lat), size = (0.13 + 0.2 * r()) * (0.6 + 0.4 * R);
    const warm = clamp(1.5 / R) ** 2;
    for (let i = 0; i < 10; i++) dark.push([cx + gauss(r) * size, cy + gauss(r) * size * 0.8, cz + gauss(r) * size, [0, 0, 0], size * (0.8 + 0.9 * r()), 0.1 + 0.12 * r()]);
    for (let i = 0; i < 9; i++) glow.push([cx + gauss(r) * size * 0.8, cy + gauss(r) * size * 0.6, cz + gauss(r) * size * 0.8, [1, 0.36 + 0.28 * warm, 0.13 + 0.15 * warm], size * (0.8 + 1.1 * r()), (0.022 + 0.1 * warm) * (0.5 + r())]);
    // Fine knots inside each clump: too small to see from the ring's own view, they give it an edge up close,
    // where the soft dabs alone are a blur.
    for (let i = 0; i < 34; i++) {
      const k = g2() < 0.5 ? 0.45 : 0.9;
      grain.push([cx + gauss(g2) * size * k, cy + gauss(g2) * size * k * 0.75, cz + gauss(g2) * size * k, [1, 0.42 + 0.3 * warm, 0.16 + 0.2 * warm], size * (0.05 + 0.13 * g2() * g2()), (0.05 + 0.2 * warm) * (0.4 + g2())]);
    }
  }
  return { grain: layer(grain, { min: 1.2, max: 16, solo: 1, fade: 0 }), dark: layer(dark, { dust: true, min: 1.5, max: 110, solo: 1, fade: 0 }), glow: layer(glow, { min: 1.5, max: 90, solo: 1, fade: 0 }) };
}

const GREEN = [0.36, 1, 0.72], ROSE = [1, 0.5, 0.56];
function slowClouds(cones, seed) {
  const r = rng(seed), g2 = rng(seed + 100), pts = [], grain = [];
  for (let c = 0; c < 520; c++) {
    const d = 0.02 + 0.98 * r() ** 1.5;
    // In cones: within 46 degrees of the axis, either way. Otherwise in every direction.
    const ct = cones ? (Math.cos(46 * RAD) + (1 - Math.cos(46 * RAD)) * r()) * (r() < 0.5 ? -1 : 1) : r() * 2 - 1;
    const st = Math.sqrt(1 - ct * ct), ph = r() * TAU, size = (0.03 + 0.06 * r()) * (0.25 + d);
    const col = cones ? (r() < 0.78 ? GREEN : ROSE) : (r() < 0.25 ? GREEN : ROSE);
    // Each cloud is a short streak pointing away from the center.
    const len = 1 + 0.12 * gauss(r);
    for (let i = 0; i < 12; i++) {
      const t = len + gauss(r) * 0.05;
      pts.push([d * t * st * Math.cos(ph) + gauss(r) * size, d * t * ct + gauss(r) * size, d * t * st * Math.sin(ph) + gauss(r) * size, col, size * (0.6 + 0.9 * r()), 0.1 * (1.1 - d) * (0.4 + r())]);
    }
    // Fine knots along each streak, for the close view (see the dust ring).
    for (let i = 0; i < 28; i++) {
      const t = len + gauss(g2) * 0.06, k = 0.7;
      grain.push([d * t * st * Math.cos(ph) + gauss(g2) * size * k, d * t * ct + gauss(g2) * size * k, d * t * st * Math.sin(ph) + gauss(g2) * size * k, col, size * (0.05 + 0.14 * g2() * g2()), 0.22 * (1.1 - d) * (0.4 + g2())]);
    }
  }
  return Object.assign(layer(pts, { min: 1.2, max: 60, solo: 0.8, fade: 0 }), { grain: layer(grain, { min: 1.2, max: 12, solo: 1, fade: 0 }) });
}

/** The slow clouds' inner reach: sparse clouds from just outside the dust ring (1 is the ring's outer edge) out to
 * 150 times that, spread evenly in log distance and each sized by its distance, so the stretch between the ring and
 * the main body of clouds is not empty when the view is between the two. */
function innerClouds(cones, seed) {
  const r = rng(seed), soft = [], grain = [];
  for (let c = 0; c < 420; c++) {
    const d = 1.2 * 125 ** r();
    const ct = cones ? (Math.cos(46 * RAD) + (1 - Math.cos(46 * RAD)) * r()) * (r() < 0.5 ? -1 : 1) : r() * 2 - 1;
    const st = Math.sqrt(1 - ct * ct), ph = r() * TAU, size = d * (0.035 + 0.05 * r());
    const col = cones ? (r() < 0.78 ? GREEN : ROSE) : (r() < 0.25 ? GREEN : ROSE), len = 1 + 0.12 * gauss(r);
    const at = (k) => { const t = len + gauss(r) * 0.05; return [d * t * st * Math.cos(ph) + gauss(r) * size * k, d * t * ct + gauss(r) * size * k, d * t * st * Math.sin(ph) + gauss(r) * size * k]; };
    for (let i = 0; i < 8; i++) soft.push([...at(1), col, size * (0.6 + 0.9 * r()), 0.07 * (0.4 + r())]);
    for (let i = 0; i < 18; i++) grain.push([...at(0.7), col, size * (0.05 + 0.14 * r() * r()), 0.2 * (0.4 + r())]);
  }
  return Object.assign(layer(soft, { min: 1.2, max: 60, solo: 0.8, fade: 0 }), { grain: layer(grain, { min: 1.2, max: 12, solo: 1, fade: 0 }) });
}

const JET = [0.72, 0.78, 1], LOBE = [0.72, 0.42, 1], SPOT = [0.95, 0.8, 1];
/** One jet, along +y. Its points are spread evenly in log distance, each as wide as the jet is there, so it looks
 * the same at every zoom. `lobes`: stays narrow to the end (true) or flares into a plume (false). */
function jet(lobes, seed) {
  const r = rng(seed), pts = [];
  for (let i = 0; i < 5200; i++) {
    const d = 10 ** (-13 * r()), flare = lobes ? 1 : 1 + 9 * clamp((d - 0.12) / 0.88) ** 1.5;
    const w = d * 0.022 * flare, fade = lobes ? 1 : 1 - clamp((d - 0.2) / 0.8) ** 0.7, knot = r() < 0.1;
    pts.push([gauss(r) * w, d, gauss(r) * w, JET, d * (knot ? 0.05 : 0.065) * flare, (knot ? 0.6 : 0.22) * fade]);
  }
  return layer(pts, { min: 1.2, max: 110, solo: 0, fade: 1 });
}
/** The radio-glowing gas at the ends: two lobes with hot spots (true), or two faint plumes. Drawn in a chosen color. */
function lobeGas(lobes, seed) {
  const r = rng(seed), pts = [];
  for (const s of [1, -1]) {
    for (let i = 0; i < 700; i++) {
      const y = lobes ? 0.7 + gauss(r) * 0.17 : 0.62 + gauss(r) * 0.2, w = lobes ? 0.2 * (0.45 + 0.8 * clamp(y)) : 0.3 * clamp(y + 0.1);
      pts.push([gauss(r) * w, s * y, gauss(r) * w, LOBE, 0.1 + 0.16 * r(), lobes ? 0.06 : 0.02]);
    }
    if (lobes) for (let i = 0; i < 26; i++) pts.push([gauss(r) * 0.02, s * (0.97 + gauss(r) * 0.015), gauss(r) * 0.02, SPOT, 0.03 + 0.05 * r(), 0.3]);
  }
  return layer(pts, { min: 1.2, max: 260, solo: 0.6, fade: 0 });
}

// ---------- the whole nucleus ----------

const HOST_REACH = (s) => (s < 7 ? 0.72 : s < 8 ? 0.72 + 0.28 * (s - 7) : 1);

export function buildNucleus(scene) {
  const tex = ramp(), tint = blackbody(40000);
  const back = paintedDisk(-1, tex), front = paintedDisk(1, tex);
  const hole = createHole(scene, { diskOut: HOLE_OUT, bound: HOLE_BOUND, tint });
  const P = {
    host: buildGalaxy(), hot: hotGas(), blr: [fastClouds([0.55, 0.9], 5), fastClouds([0.9, 1.25], 6), fastClouds([1.25, 1.65], 7)],
    glare: layer([[0, 0, 0, [1, 0.96, 0.9], 1, 1], [0, 0, 0, [0.8, 0.86, 1], 5, 0.3]], { min: 0, max: 4000, solo: 1 }),
    ring: dustRing(), cones: slowClouds(true, 23), haze: slowClouds(false, 29), conesIn: innerClouds(true, 31), hazeIn: innerClouds(false, 37),
    jetsII: [jet(true, 31), jet(true, 37)], jetsI: [jet(false, 41), jet(false, 43)], lobesII: lobeGas(true, 47), lobesI: lobeGas(false, 53),
  };
  // The galaxy's disk is not lined up with the black hole's: tipped well away from it.
  P.host.group.rotation.set(-Math.PI / 2 + 0.75, 0, 0.5);
  for (const j of [P.jetsII[1], P.jetsI[1]]) j.mesh.rotation.x = Math.PI;
  const order = [
    ...['soft', 'dust', 'sharp'].map((k) => P.host.layers[k].mesh), P.hot.mesh, back.mesh, hole.mesh, front.mesh, ...P.blr.map((l) => l.mesh),
    P.glare.mesh, P.ring.dark.mesh, P.ring.glow.mesh, P.ring.grain.mesh, P.conesIn.mesh, P.conesIn.grain.mesh, P.hazeIn.mesh, P.hazeIn.grain.mesh, P.cones.mesh, P.cones.grain.mesh, P.haze.mesh, P.haze.grain.mesh, P.lobesII.mesh, P.lobesI.mesh, ...P.jetsII.map((l) => l.mesh), ...P.jetsI.map((l) => l.mesh),
  ];
  order.forEach((m, i) => { m.renderOrder = i; });
  scene.add(P.host.group, back.mesh, front.mesh);
  for (const l of [P.hot, ...P.blr, P.glare, P.ring.glow, P.ring.grain, P.ring.dark, P.cones, P.cones.grain, P.haze, P.haze.grain, P.conesIn, P.conesIn.grain, P.hazeIn, P.hazeIn.grain, P.lobesII, P.lobesI, ...P.jetsII, ...P.jetsI]) scene.add(l.mesh);

  let hostKey = '';
  const cam = new THREE.Vector3();

  /** One layer of points: its size in view widths, and how bright. Switched off when out of range or dark. */
  function put(l, scale, v, dim = 1, lo = 0.004, hi = 60, ref = 0) {
    // Shrunk on screen, a part's light piles up into fewer pixels: it is turned down so it does not burn out to white.
    if (ref) dim *= clamp(scale / ref) ** 1.5;
    const on = dim > 0.004 && scale > lo && scale < hi;
    l.mesh.visible = on;
    if (!on) return;
    l.mesh.scale.setScalar(scale);
    l.uniforms.uScale.value = v.pxScale * scale;
    l.uniforms.uMin.value = l.min * v.dpr; l.uniforms.uMax.value = l.max * v.dpr;
    l.uniforms.uDim.value = dim;
  }

  return {
    parts: P, hole,
    /**
     * n: the nucleus (model.js). v: { W (view width, light-years), tilt (degrees from the axis), time, pxPerUnit,
     * pxScale (H·dpr / 2 / tan(fov/2)), dpr, camera, still }.
     */
    update(n, v) {
      const s = (ly) => ly / v.W, thin = n.thin, T = v.tilt;
      const hidden = thin * clamp((T - TORUS_DEG + 5) / 10), pole = n.jet ? 1 - clamp((T - BLAZAR_DEG + 3) / 6) : 0;
      // How bright a faint nucleus is drawn: a quiet one is nearly dark.
      const feed = clamp(0.3 + 0.7 * (Math.log10(n.lam) + 9) / 6);
      // Seen through the dust, the inner parts are drawn dimmed: in truth they would not show at all.
      const inner = 1 - 0.68 * hidden;

      // ---- the black hole and its disk ----
      const unit = s(n.rg), pxGM = unit * v.pxPerUnit;
      const holePx = pxGM * HOLE_BOUND;
      if (holePx > 1.5 && unit < 1.2) hole.draw({ a: 0.67, geo: GEO }, unit, inner, v.still ? 0 : v.time, 1, null, pxGM, thin, clamp((pxGM - 1.5) / 3));
      else hole.hide();
      const outR = n.diskOut / n.rg, dScale = s(n.diskOut), diskOn = thin > 0.01 && dScale * v.pxPerUnit > 1.5 && dScale < 40 && outR > HOLE_OUT + 2;
      cam.copy(v.camera.position).divideScalar(unit);
      for (const d of [back, front]) {
        d.mesh.visible = diskOn;
        if (!diskOn) continue;
        d.mesh.scale.setScalar(dScale);
        d.uniforms.uOut.value = outR; d.uniforms.uTstar.value = n.tStar; d.uniforms.uTime.value = v.still ? 0 : v.time;
        d.uniforms.uAlpha.value = thin * inner; d.uniforms.uPx.value = pxGM; d.uniforms.uCam.value.copy(cam);
      }
      put(P.hot, s(n.hot), v, (1 - thin) * feed * 1.4, 0.002, 30, 0.2);

      // ---- fast clouds: each band turns at its own rate ----
      P.blr.forEach((l, i) => {
        put(l, s(n.blr), v, thin * inner, 0.004, 25, 0.15);
        if (!v.still) l.mesh.rotation.y = -v.time * 0.16 / [0.72, 1.07, 1.45][i] ** 1.5 + i;
      });

      // ---- everything too small to see, as a point of light ----
      // It stands in for the disk once that is a few pixels wide. Brighter and wider the more it outshines its galaxy.
      const diskPx = (thin > 0.3 ? n.diskOut : n.hot) / v.W * v.pxPerUnit, small = 1 - clamp((diskPx - 5) / 14);
      const vs = Math.log10(Math.max(n.suns, 1) / 3e10), power = clamp(0.5 + vs / 5, 0.1, 1);
      const seen = (thin > 0.3 ? 1 : feed * 0.55) * (1 - 0.985 * hidden) * power + pole * 0.9;
      const gpx = (6 + 20 * power + 12 * pole) * (0.55 + 0.45 * clamp(Math.log10(v.W / n.diskOut) / 6));
      P.glare.mesh.visible = small * seen > 0.01;
      if (P.glare.mesh.visible) {
        P.glare.uniforms.uScale.value = 3 * gpx * v.dpr * v.camera.position.length();
        P.glare.uniforms.uDim.value = small * Math.min(seen * 1.5, 2);
      }

      // ---- the dust ring ----
      put(P.ring.dark, s(n.sub), v, thin, 0.0015, 6);
      put(P.ring.glow, s(n.sub), v, thin * 0.9, 0.0015, 6, 0.02);
      put(P.ring.grain, s(n.sub), v, thin * 0.9, 0.0015, 6, 0.02);

      // ---- slow clouds: in cones when a dust ring shades them, all around when not ----
      const lit = n.quiet ? 0 : 0.25 + 0.75 * feed;
      put(P.cones, s(n.nlr), v, thin * lit, 0.004, 14, 0.25);
      put(P.cones.grain, s(n.nlr), v, thin * lit, 0.004, 14, 0.25);
      put(P.haze, s(n.nlr), v, (1 - thin) * lit * 0.7, 0.004, 14, 0.25);
      put(P.haze.grain, s(n.nlr), v, (1 - thin) * lit * 0.7, 0.004, 14, 0.25);
      // Their inner reach, in units of the dust ring's outer edge (kept inside half the clouds' own reach).
      const inU = s(Math.min(n.torusOut, n.nlr / 300));
      for (const l of [P.conesIn, P.conesIn.grain]) put(l, inU, v, thin * lit, 0.0008, 4);
      for (const l of [P.hazeIn, P.hazeIn.grain]) put(l, inU, v, (1 - thin) * lit * 0.7, 0.0008, 4);

      // ---- jets: the one coming toward us is the brighter ----
      // Seen nearly end-on, a jet's whole length piles up on one spot; that light is the glare's job, so the jet is turned down.
      const end = Math.sin(T * RAD);
      const boost = jetRatio(T) ** 0.11, js = s(n.jetLy), II = n.lobes, jl = n.jet ? (0.35 + 0.65 * feed) * (0.12 + 0.88 * end) : 0;
      put(P.jetsII[0], js, v, II ? jl * boost : 0, 0.0005, 1e12);
      put(P.jetsII[1], js, v, II ? jl / boost : 0, 0.0005, 1e12);
      put(P.jetsI[0], js, v, II ? 0 : jl * boost, 0.0005, 1e12);
      put(P.jetsI[1], js, v, II ? 0 : jl / boost, 0.0005, 1e12);
      put(P.lobesII, js, v, II ? jl * (0.4 + 0.6 * end) : 0, 0.01, 30, 0.2);
      put(P.lobesI, js, v, II ? 0 : jl * (0.4 + 0.6 * end), 0.01, 30, 0.2);

      // ---- the galaxy ----
      const key = String(n.hostS);
      if (key !== hostKey) { hostKey = key; P.host.set(recipe(n.hostS, n.hostS >= 9 ? 0.5 : 0)); }
      const hs = s(n.hostLy / 2 / HOST_REACH(n.hostS)), g = P.host.group;
      g.visible = hs > 0.012 && hs < 400;
      if (g.visible) {
        g.scale.setScalar(hs);
        for (const k of ['soft', 'dust', 'sharp']) {
          const l = P.host.layers[k];
          // Zoomed in, the crowded middle would fill the view with white, and its wide soft dabs, thousands deep, are
          // the costliest thing on the page to draw. So the smooth light and the dust fade out by the time the view
          // is twice as close as the one that shows the whole galaxy, and it steps back to a field of single stars.
          const zoomed = hs * 2.9 * HOST_REACH(n.hostS), fade = k === 'sharp' ? clamp(0.5 / hs) ** 0.8 : clamp(0.5 / hs) ** 1.2 * clamp((2 - zoomed) / 0.8);
          l.mesh.visible = fade > 0.004;
          l.uniforms.uScale.value = v.pxScale * hs; l.uniforms.uMin.value = l.min * v.dpr; l.uniforms.uMax.value = l.max * v.dpr;
          l.uniforms.uDim.value = (k === 'dust' ? 1 : 0.9) * fade;
        }
      }
    },
  };
}

// ---------- names and the ruler ----------

const tx = (g, text, x, y, color, size = 12, align = 'center', weight = 400, italic = false) => {
  g.font = `${italic ? 'italic ' : ''}${font(size, weight)}`; g.textAlign = align;
  g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(3,4,10,.78)'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};
/** A round length at or under `want` light-years, in the unit fmtLen would write it in. */
function round(want) {
  const au = want * 9.4607e12 / 1.495979e8;
  const u = au < 0.2 ? 1 / 9.4607e12 : au < 150 ? 1.495979e8 / 9.4607e12 : want < 0.2 ? (want * 365.25 < 1.5 ? 1 / 8766 : 1 / 365.25) : 1;
  const x = want / u, e = 10 ** Math.floor(Math.log10(x)), m = x / e;
  return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e * u;
}

const anchor = new THREE.Vector3();
/**
 * v: { box {cx, cy, U, x0, x1, top, bottom}, W, pxPerUnit, camera, Wpx, Hpx }, n, tilt, focus (the rung in view).
 */
export function drawOverlay(g, v, n, tilt, names) {
  const { cx, U, bottom } = v.box, pxPerLy = v.pxPerUnit / v.W;
  // Names: each at a point on its part, shown while that part is a sensible size on screen.
  const cls = n.bright, sideways = Math.sin(tilt * RAD);
  const marks = [
    ['hole', 'Shadow of the black hole', [0, 0, 0], 2 * 5.2 * n.rg, -1],
    cls ? ['disk', 'Disk', [0.62 * n.diskOut, 0, 0], 2 * n.diskOut, 1] : ['disk', 'Hot gas', [0.5 * n.hot, 0.2 * n.hot, 0], 2 * n.hot, 1],
    cls && ['blr', 'Fast clouds', [-1.2 * n.blr, 0.1 * n.blr, 0.3 * n.blr], 2 * n.blr, -1],
    cls && ['torus', 'Dust ring', [3.4 * n.sub, 0.6 * n.sub, 0], 8 * n.sub, 1],
    !n.quiet && ['nlr', cls ? 'Slow clouds, lit in a cone' : 'Slow clouds', [-0.3 * n.nlr * (cls ? 1 : 1.6), 0.55 * n.nlr * (cls ? 1 : 0.4), 0], 2 * n.nlr, -1],
    n.jet && ['jets', 'Jet', [0, 0.42 * n.jetLy, 0], 0.9 * n.jetLy, 1],
    n.jet && sideways > 0.3 && ['jets', n.lobes ? 'Radio lobe' : 'Radio plume', [0.12 * n.jetLy, -0.7 * n.jetLy, 0], 1.6 * n.jetLy, 1],
    n.jet && n.lobes && sideways > 0.3 && ['jets', 'Hot spot', [0, 0.97 * n.jetLy, 0], 2 * n.jetLy, -1],
    ['galaxy', 'Its galaxy', [0.36 * n.hostLy, 0, 0.1 * n.hostLy], n.hostLy, 1],
  ].filter(Boolean);
  const taken = [];
  for (const [id, name, at, size, side] of marks) {
    const px = size * pxPerLy;
    if (px < 46 || px > U * 7) continue;
    anchor.set(at[0] / v.W, at[1] / v.W, at[2] / v.W).project(v.camera);
    const x = (anchor.x + 1) / 2 * v.Wpx, y = (1 - anchor.y) / 2 * v.Hpx;
    if (x < v.box.x0 + 30 || x > v.box.x1 - 30 || y < v.box.top + 20 || y > bottom - 34) continue;
    const text = names[id] && name === names[id].name ? `${name}: ${names[id].size}` : name;
    g.font = font(12, 500);
    const tw = g.measureText(text).width;
    const fitsR = x + 30 + tw <= v.box.x1, fitsL = x - 30 - tw >= v.box.x0;
    if (!fitsR && !fitsL) continue;
    const dir = side > 0 ? (fitsR ? 1 : -1) : (fitsL ? -1 : 1);
    const lx = x + dir * 26, ly = y - 20;
    if (taken.some(([ox, oy]) => Math.abs(ox - lx) < 120 && Math.abs(oy - ly) < 15)) continue;
    taken.push([lx, ly]);
    g.strokeStyle = 'rgba(239,232,216,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(lx - dir * 4, ly + 4); g.stroke();
    g.fillStyle = BONE; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill();
    tx(g, text, lx, ly, BONE, 12, dir > 0 ? 'left' : 'right', 500);
  }

  // The ruler, and something familiar of about the same size.
  const len = round(Math.min(230, U * 0.9) / pxPerLy), px = len * pxPerLy;
  const x0 = Math.round(cx - px / 2) + 0.5, x1 = Math.round(cx + px / 2) + 0.5, yy = Math.round(bottom) + 0.5;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  g.moveTo(x0, yy - 6); g.lineTo(x0, yy); g.lineTo(x1, yy); g.lineTo(x1, yy - 6); g.stroke();
  tx(g, fmtLen(len, 1), cx, bottom + 17, BONE, 12.5, 'center', 500);
  let known = null;
  for (const k of KNOWN) { const p = k[1] * pxPerLy; if (p >= 26 && p <= U * 1.5) known = k; }
  if (known) {
    const p = known[1] * pxPerLy, a = Math.round(cx - p / 2) + 0.5, b = Math.round(cx + p / 2) + 0.5, y2 = yy - 22;
    g.strokeStyle = 'rgba(255,198,92,.75)'; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(a, y2); g.lineTo(b, y2); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(a, y2 - 4); g.lineTo(a, y2 + 4); g.moveTo(b, y2 - 4); g.lineTo(b, y2 + 4); g.stroke();
    tx(g, `${known[0]}, at this scale`, cx, y2 - 8, 'rgba(255,198,92,.95)', 11.5, 'center', 400, true);
  }
}

// ---------- the chart: what it is called from each side, at each rate of feeding ----------

const COLS = 45, ROWS = 36, LOG_LO = Math.log10(LAM_LO);
export const chartAt = (fx, fy) => ({ tilt: clamp(fx) * 90, lam: 10 ** (LOG_LO * clamp(fy)) });
const PAD = { l: 44, r: 6, t: 6, b: 30 };
export function chartHit(x, y, w, h) { return chartAt((x - PAD.l) / (w - PAD.l - PAD.r), (y - PAD.t) / (h - PAD.t - PAD.b)); }

export function drawChart(g, w, h, state, tilt) {
  g.clearRect(0, 0, w, h);
  const pw = w - PAD.l - PAD.r, ph = h - PAD.t - PAD.b, cw = pw / COLS, ch = ph / ROWS;
  const sums = {};
  for (let j = 0; j < ROWS; j++) {
    const n = nucleus({ ...state, lam: chartAt(0, (j + 0.5) / ROWS).lam });
    for (let i = 0; i < COLS; i++) {
      const id = classify(n, (i + 0.5) / COLS * 90), c = CLASSES[id].color;
      const x0 = Math.round(PAD.l + i * cw), y0 = Math.round(PAD.t + j * ch);
      g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},.42)`;
      g.fillRect(x0, y0, Math.round(PAD.l + (i + 1) * cw) - x0, Math.round(PAD.t + (j + 1) * ch) - y0);
      const s = sums[id] || (sums[id] = [0, 0, 0, 1e9, -1e9]);
      s[0] += i + 0.5; s[1] += j + 0.5; s[2]++; s[3] = Math.min(s[3], i); s[4] = Math.max(s[4], i);
    }
  }
  g.strokeStyle = 'rgba(190,205,240,.25)'; g.lineWidth = 1; g.strokeRect(PAD.l + 0.5, PAD.t + 0.5, pw, ph);
  for (const [id, s] of Object.entries(sums)) {
    const x = PAD.l + s[0] / s[2] * cw, y = PAD.t + s[1] / s[2] * ch, wide = (s[4] - s[3] + 1) * cw, tall = s[2] / (s[4] - s[3] + 1) * ch;
    if (tall < 11) continue;
    const words = CLASSES[id].short.split(' ');
    g.font = font(10.5, 500); g.textAlign = 'center'; g.fillStyle = BONE;
    // A narrow strip (the view down a jet) gets its name written up it.
    if (wide < 34) { g.save(); g.translate(x + 3.5, y); g.rotate(-Math.PI / 2); g.fillText(CLASSES[id].short, 0, 0); g.restore(); continue; }
    const lines = [];
    for (const word of words) { const last = lines[lines.length - 1]; if (last && g.measureText(`${last} ${word}`).width < wide - 8) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word); }
    if (lines.length * 12 > tall) continue;
    lines.forEach((line, k) => g.fillText(line, x, y + 4 + (k - (lines.length - 1) / 2) * 12));
  }
  g.font = font(10); g.fillStyle = FAINT; g.textAlign = 'right';
  for (const [e, text] of [[0, 'limit'], [-2, '1%'], [-4, '0.01%'], [-6, '10⁻⁶'], [-9, '10⁻⁹']]) g.fillText(text, PAD.l - 5, PAD.t + ph * e / LOG_LO + (e === 0 ? 9 : e === -9 ? 0 : 3.5));
  g.save(); g.translate(9, PAD.t + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = DIM; g.fillText('how hard it is fed', 0, 0); g.restore();
  g.textAlign = 'left'; g.fillStyle = FAINT; g.fillText('down the axis', PAD.l, h - 16);
  g.textAlign = 'right'; g.fillText('from the side', w - PAD.r, h - 16);
  g.textAlign = 'center'; g.fillStyle = DIM; g.fillText('the angle we see it from', PAD.l + pw / 2, h - 3);
  const mx = PAD.l + pw * tilt / 90, my = PAD.t + ph * Math.log10(state.lam) / LOG_LO;
  g.strokeStyle = 'rgba(3,4,10,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(mx, my, 6, 0, TAU); g.stroke();
  g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 6, 0, TAU); g.stroke();
}

// ---------- the spectrum ----------

export function drawSpectrum(g, w, h, sp) {
  g.clearRect(0, 0, w, h);
  const l = 6, r = 6, t = 20, b = 26, pw = w - l - r, ph = h - t - b, X = (wl) => l + pw * (wl - WL[0]) / (WL[1] - WL[0]);
  // Under the axis: the colors of visible light, and a plain bar for the ultraviolet.
  const grad = g.createLinearGradient(X(3800), 0, X(7000), 0);
  for (const [at, c] of [[0, '#7a5cff'], [0.2, '#4f8dff'], [0.38, '#45d7c8'], [0.5, '#7ee05a'], [0.63, '#ffe14d'], [0.78, '#ff9a3c'], [1, '#ff4a3a']]) grad.addColorStop(at, c);
  g.fillStyle = grad; g.fillRect(X(3800), t + ph + 3, X(7000) - X(3800), 3);
  g.fillStyle = 'rgba(190,205,240,.3)'; g.fillRect(l, t + ph + 3, X(3800) - l, 3);
  g.font = font(10); g.fillStyle = FAINT; g.textAlign = 'center';
  g.fillText('ultraviolet', (l + X(3800)) / 2, h - 5); g.fillText('visible light', (X(3800) + X(7000)) / 2, h - 5);
  const N = sp.y.length;
  g.beginPath(); g.moveTo(l, t + ph);
  for (let i = 0; i < N; i++) g.lineTo(l + pw * i / (N - 1), t + ph * (1 - 0.96 * sp.y[i]));
  g.lineTo(l + pw, t + ph); g.closePath();
  g.fillStyle = 'rgba(190,205,240,.1)'; g.fill();
  g.beginPath();
  for (let i = 0; i < N; i++) { const x = l + pw * i / (N - 1), y = t + ph * (1 - 0.96 * sp.y[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.strokeStyle = BONE; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke();
  let lastX = -99, lastRow = 0;
  for (const [wl, name, kind] of [...sp.labels].sort((a, c) => a[0] - c[0])) {
    const x = X(wl), i = Math.round((wl - WL[0]) / (WL[1] - WL[0]) * (N - 1)), y = t + ph * (1 - 0.96 * sp.y[i]);
    const row = x - lastX < 30 ? 1 - lastRow : 0; lastX = x; lastRow = row;
    g.font = font(10, kind === 'broad' ? 600 : 400); g.textAlign = 'center';
    g.fillStyle = kind === 'broad' ? '#ffb7c8' : '#9be8c4';
    g.fillText(name, clamp(x, l + 12, w - r - 14), Math.max(9, Math.min(y - 5, t + 22) - row * 11));
  }
}
