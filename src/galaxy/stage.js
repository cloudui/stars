// Draws the Milky Way. The galaxy itself is a few hundred thousand soft points
// in three.js, in layers that can be dimmed one by one (bar, thin disk, thick
// disk, arms, halo, globular clusters, dust, dark matter). Names, markers, the
// Sun's orbit and the ruler are drawn over it on a 2D canvas, and the rotation
// curve on another.

import * as THREE from 'three';
import { BONE, DIM, FAINT, GOLD, font, clamp, lerp } from '../compare/common.js';
import { fbm } from '../nebula/stage.js';
import { KPC, R0, R0_KPC, ARMS, BAR, GLOBS, NEIGHBORS, MEASURED, armRadius, onPlane, speeds } from './model.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * 0.999999)) * Math.cos(TAU * r());

/**
 * How strongly a point in the plane belongs to an arm, 0 to 1: among young stars, among old stars (the two
 * main arms only), and in the dust lane that runs along an arm's inner edge.
 */
function armField(x, y, out) {
  const R = Math.hypot(x, y), b = Math.atan2(-x, -y) / RAD;
  let young = 0, old = 0, dust = 0;
  for (const a of ARMS) {
    const n = a.nodes, b1 = n[0][0], b0 = n[n.length - 1][0];
    for (let turn = -2; turn <= 1; turn++) {
      const bb = b + turn * 360, Ra = armRadius(a, bb);
      if (!Ra) continue;
      // An arm fades in and out at its two ends.
      const ends = clamp((bb - b0) / 35) * clamp((b1 - bb) / 16) * a.weight;
      const s = a.width * 1.5 * (0.6 + 0.4 * Ra / R0), d = (R - Ra) / s, e = (R - Ra + 0.9 * s) / (0.5 * s);
      young = Math.max(young, ends * Math.exp(-0.5 * d * d));
      if (a.old) old = Math.max(old, ends * Math.exp(-0.5 * d * d / 2.6));
      dust = Math.max(dust, ends * Math.exp(-0.5 * e * e));
    }
  }
  out[0] = young; out[1] = old; out[2] = dust;
  return out;
}

// ---------- the layers of points ----------

const VERT = /* glsl */ `
attribute vec3 color; attribute float aSize; attribute float aAlpha;
uniform float uScale, uMin, uMax, uDim, uSolo, uFade;
varying vec3 vCol; varying float vA;
void main(){
  vec4 mv = modelViewMatrix*vec4(position,1.);
  float px = aSize*uScale/max(-mv.z, 1e-3);
  float a = aAlpha*uDim;
  // Too small to draw: keep it one dot wide and fainter, so the light is the same.
  a *= min(1., px*px/(uMin*uMin));
  // Zoomed in so far that the dots stand apart: they stop growing and sharpen into single stars.
  a = mix(a, min(1., a*uSolo), smoothstep(uMax, uMax*3., px));
  // Soft glows fade away instead.
  a *= 1. - uFade*smoothstep(uMax*.5, uMax, px);
  gl_PointSize = clamp(px, uMin, uMax);
  vCol = color; vA = a;
  gl_Position = projectionMatrix*mv;
}`;
const FRAG = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){
  float d = length(gl_PointCoord-.5)*2.;
  float f = smoothstep(1., 0., d); f *= f;
  gl_FragColor = vec4(vCol*f*vA, 1.);
}`;
const FRAG_DUST = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){
  float d = length(gl_PointCoord-.5)*2.;
  float f = smoothstep(1., 0., d);
  gl_FragColor = vec4(0., 0., 0., f*vA);
}`;

export function layer(points, { min = 1.1, max = 2.8, solo = 3, fade = 0, dust = false } = {}) {
  const n = points.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  points.forEach((p, i) => { pos.set([p[0], p[1], p[2]], i * 3); col.set(p[3], i * 3); size[i] = p[4]; alpha[i] = p[5]; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  const uniforms = { uScale: { value: 1 }, uMin: { value: min }, uMax: { value: max }, uDim: { value: 1 }, uSolo: { value: solo }, uFade: { value: fade } };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: dust ? FRAG_DUST : FRAG, transparent: true, depthTest: false, depthWrite: false,
    // Light adds up; dust only takes light away, whatever is behind it.
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: dust ? THREE.ZeroFactor : THREE.OneFactor, blendDst: dust ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
  });
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms, min, max };
}

// ---------- the smooth light of the disk ----------
//
// Under the dots lies one flat sheet, painted by a shader: the old stars' glow, the young blue light of the
// arms, and the dust lanes. Where the arms run comes from a small map made once from the same spirals as the
// dots; the fine grain is noise worked out for every pixel, so it stays sharp at any zoom.

const SPAN = 66000; // the sheet reaches this far from the center, light-years
function armMap(N = 640) {
  const data = new Uint8Array(N * N * 4), f = [0, 0, 0];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      armField(((i + 0.5) / N * 2 - 1) * SPAN, ((j + 0.5) / N * 2 - 1) * SPAN, f);
      data.set([255 * Math.min(1, f[0]), 255 * Math.min(1, f[1]), 255 * Math.min(1, f[2]), 255], (j * N + i) * 4);
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const SHEET_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uArms; uniform vec2 uBar;
uniform float uYoung, uOld, uBulge, uDust, uAll;
varying vec2 vP;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03+17.1; a *= .5; } return s; }
void main(){
  vec2 p = vP; float R = length(p)/3261.56;
  vec3 t = texture2D(uArms, p/(2.*${SPAN.toFixed(1)})+.5).rgb;
  float n1 = fbm(p/7000.+3.), n2 = fbm(p/2300.+11.), n3 = fbm(p/620.+29.);
  // Old stars: the disk thinning outward, a little brighter in the two main arms, and the bar.
  float u = dot(p, uBar)/3261.56, v = (p.x*uBar.y - p.y*uBar.x)/3261.56;
  float bulge = exp(-(u*u/2.2 + v*v/0.8)), bar = exp(-(pow(abs(u)/4.5, 4.) + v*v/0.3));
  vec3 col = uOld * vec3(1., .84, .64) * exp(-R/3.1) * (.5 + .7*t.g) * (.65 + .7*n1) * .55;
  col += uBulge * vec3(1., .76, .47) * (.6*bulge + .26*bar);
  // Young stars: blue, in clumps along every arm.
  float clump = smoothstep(.22, .72, n2) * (.45 + 1.1*n3);
  col += uYoung * vec3(.5, .7, 1.) * t.r * clump * exp(-R/7.) * 1.5;
  col += uYoung * vec3(.42, .5, .8) * exp(-R/5.) * (1. - t.r) * n1 * n2 * .16;
  // Dust: along the inner edge of each arm, and in wisps between.
  float d = t.b * smoothstep(.3, .68, fbm(p/1500.+41.)) + .3 * smoothstep(.55, .8, fbm(p/3100.+53.)) * smoothstep(1.5, 4., R);
  d = clamp(d * uDust, 0., 1.);
  col *= 1. - .8*d; col.b *= 1. - .25*d;
  col *= (1. - smoothstep(12., 19.5, R)) * uAll;
  gl_FragColor = vec4(col, 1.);
}`;
function sheet() {
  const uniforms = {
    uArms: { value: armMap() }, uBar: { value: new THREE.Vector2(-Math.sin(BAR.angle * RAD), -Math.cos(BAR.angle * RAD)) },
    uYoung: { value: 1 }, uOld: { value: 1 }, uBulge: { value: 1 }, uDust: { value: 1 }, uAll: { value: 1 },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * SPAN, 2 * SPAN), new THREE.ShaderMaterial({
    uniforms, fragmentShader: SHEET_FRAG, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const WARM = [1, 0.8, 0.56], CREAM = [1, 0.9, 0.74], BLUE = [0.62, 0.76, 1], WHITE = [0.9, 0.93, 1], PINK = [1, 0.36, 0.5];

/** Build every layer. The same galaxy every visit: the random numbers start from fixed seeds. */
export function buildGalaxy() {
  const group = new THREE.Group(), L = {};
  const bx = -Math.sin(BAR.angle * RAD), by = -Math.cos(BAR.angle * RAD); // unit vector along the bar, toward its near end
  let r;
  const f3 = [0, 0, 0];

  // The bulge and bar: old stars. A fat middle, and a long thin bar through it.
  r = rng(11);
  const bar = [];
  for (let i = 0; i < 46000; i++) {
    let u, v, z;
    if (r() < 0.6) { u = gauss(r) * 3600; v = gauss(r) * 1900; z = gauss(r) * 1500 * (0.75 + 0.5 * Math.min(1, Math.abs(u) / 4000)); }
    else { u = (r() + r() + r() - 1.5) / 1.5 * BAR.half * 1.02; v = gauss(r) * 1500; z = gauss(r) * 520; }
    const t = r();
    bar.push([u * bx - v * by, u * by + v * bx, z, mix3(WARM, CREAM, t), 420 + 380 * r(), 0.05]);
  }
  L.bar = layer(bar);

  // The thin disk: thinning outward, a little thicker in the two main arms, patchy.
  r = rng(23);
  const thin = [];
  while (thin.length < 90000) {
    const R = -2.6 * KPC * Math.log((1 - r()) * (1 - r())) * 1.25, a = r() * TAU;
    if (R > 62000 || R < 3000 * r()) continue;
    const x = R * Math.cos(a), y = R * Math.sin(a);
    const keep = (0.5 + 0.5 * armField(x, y, f3)[1]) * (0.55 + 0.9 * fbm(x / 9000 + 40, y / 9000, 3, 71)) * clamp((62000 - R) / 14000);
    if (r() > keep) continue;
    const z = gauss(r) * 620 * (0.8 + 0.4 * R / R0);
    thin.push([x, y, z, mix3(CREAM, WHITE, clamp(R / 45000)), 380 + 380 * r(), 0.06]);
  }
  L.thin = layer(thin);

  // The thick disk: older, deeper, more concentrated toward the middle.
  r = rng(37);
  const thick = [];
  while (thick.length < 22000) {
    const R = -2.0 * KPC * Math.log((1 - r()) * (1 - r())) * 1.2, a = r() * TAU;
    if (R > 55000) continue;
    thick.push([R * Math.cos(a), R * Math.sin(a), gauss(r) * 2900, WARM, 800 + 500 * r(), 0.035]);
  }
  L.thick = layer(thick);

  // The arms: young blue stars strung along each spiral, with pink knots where gas glows around the newest.
  r = rng(41);
  const arms = [], dust = [];
  const total = ARMS.reduce((s, a) => s + a.weight * (a.nodes[0][0] - a.nodes[a.nodes.length - 1][0]), 0);
  for (const a of ARMS) {
    const b1 = a.nodes[0][0], b0 = a.nodes[a.nodes.length - 1][0], share = a.weight * (b1 - b0) / total;
    const want = Math.round(118000 * share);
    let made = 0, tries = 0;
    while (made < want && tries++ < want * 40) {
      const b = b0 + r() * (b1 - b0), Ra = armRadius(a, b);
      // Fewer young stars far out and at the arm's two ends.
      const ends = clamp((b - b0) / 35) * clamp((b1 - b) / 16);
      if (r() > Math.exp(-Ra / (4.2 * KPC)) * (Ra / (4.2 * KPC)) * 2.72 * (0.25 + 0.75 * ends)) continue;
      const s = a.width * 1.5 * (0.6 + 0.4 * Ra / R0), off = gauss(r), R = Ra + off * s;
      const [x, y] = onPlane(b, R);
      const clump = fbm(x / 3800 + 9, y / 3800, 4, 53);
      if (r() > 0.3 + 1.2 * clump * clump) continue;
      made++;
      const knot = r() < 0.009 && Math.abs(off) < 0.8;
      if (knot) arms.push([x, y, gauss(r) * 150, PINK, 900 + 700 * r(), 0.34]);
      else arms.push([x, y, gauss(r) * 260, mix3(BLUE, WHITE, r() * 0.6), 300 + 340 * r(), 0.1]);
      // Dust lies along the inner edge of an arm, where the gas is squeezed.
      if (r() < 0.24 && Ra > 9000) {
        const Rd = Ra - s * (0.75 + 0.45 * gauss(r)), [dx, dy] = onPlane(b + gauss(r) * 0.6, Rd);
        if (fbm(dx / 2600, dy / 2600 + 5, 3, 97) > 0.42) dust.push([dx, dy, gauss(r) * 170, [0, 0, 0], 900 + 1200 * r(), 0.06]);
      }
    }
  }
  L.arms = layer(arms);
  // A thin sheet of dust through the whole disk as well: the dark lane seen from the side.
  r = rng(59);
  while (dust.length < 34000) {
    const R = 6000 + r() * 40000, a = r() * TAU, x = R * Math.cos(a), y = R * Math.sin(a);
    if (fbm(x / 5200, y / 5200, 3, 131) < 0.47) continue;
    dust.push([x, y, gauss(r) * 190, [0, 0, 0], 1100 + 1300 * r(), 0.035]);
  }
  L.dust = layer(dust, { dust: true, max: 60, solo: 0, fade: 1 });

  // The halo of old stars: sparse, a little flattened, thinning fast with distance.
  r = rng(67);
  const halo = [];
  while (halo.length < 11000) {
    // Density falling as radius^-3.5, from 2 to 100 kiloparsecs.
    const rad = 2 * KPC * Math.pow(1 - r() * (1 - Math.pow(50, -0.5)), -2), ct = r() * 2 - 1, st = Math.sqrt(1 - ct * ct), a = r() * TAU;
    halo.push([rad * st * Math.cos(a), rad * st * Math.sin(a), rad * ct * 0.7, [0.95, 0.88, 0.76], 1100 + 900 * r(), 0.07]);
  }
  L.halo = layer(halo);

  // The globular clusters, each where it has been measured.
  L.glob = layer(GLOBS.map((c) => [...c.pos, [1, 0.88, 0.62], 1000, 0.95]), { min: 3, max: 7, solo: 1 });

  // A soft glow for the bulge, which the flat sheet cannot give when the galaxy is seen from the side.
  r = rng(71);
  const glow = [];
  for (let i = 0; i < 900; i++) { const u = gauss(r) * 3600, v = gauss(r) * 1900; glow.push([u * bx - v * by, u * by + v * bx, gauss(r) * 1300, WARM, 4800, 0.016]); }
  L.glow = layer(glow, { max: 260, solo: 0, fade: 1 });

  // Dark matter cannot be seen. This haze shows where the model puts it, and only when it is asked for: one
  // great ball, densest toward the middle, fading to nothing at 280 kiloparsecs.
  const darkU = { uDim: { value: 0 }, uScale: { value: 1 }, uMin: { value: 1 }, uMax: { value: 1 } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(280 * KPC, 48, 32), new THREE.ShaderMaterial({
    uniforms: darkU, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uDim; varying vec3 vW;
      float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      void main(){
        // How close this line of sight passes to the center, as a share of the ball's radius.
        vec3 ray = normalize(vW - cameraPosition);
        float b = length(cross(cameraPosition, ray)) / ${(280 * KPC).toFixed(1)};
        float glow = (1. / (1. + pow(b / .16, 1.2))) * pow(max(1. - b, 0.), 1.5);
        vec3 col = vec3(.34, .38, 1.) * glow * 1.1 * uDim;
        // A little grain hides the steps a smooth, faint gradient would show.
        col += (hash(gl_FragCoord.xy) - .5) / 255.;
        gl_FragColor = vec4(max(col, 0.), 1.);
      }`,
  }));
  ball.frustumCulled = false;
  L.dark = { mesh: ball, uniforms: darkU, min: 1, max: 1 };

  // The neighbors: the two Magellanic Clouds, and the Andromeda galaxy far off.
  r = rng(89);
  const far = [];
  for (const nb of NEIGHBORS) {
    const flat = nb.id === 'm31';
    for (let i = 0; i < (flat ? 1800 : 700); i++) {
      let x = gauss(r) * nb.size, y = gauss(r) * nb.size * (flat ? 1 : 0.6), z = gauss(r) * nb.size * (flat ? 0.12 : 0.45);
      if (flat) { const c = Math.cos(1.1), s = Math.sin(1.1); [y, z] = [y * c - z * s, y * s + z * c]; }
      far.push([nb.pos[0] + x, nb.pos[1] + y, nb.pos[2] + z, flat ? mix3(CREAM, BLUE, clamp(Math.hypot(x, y) / (2.2 * nb.size))) : WHITE, nb.size * (flat ? 0.5 : 0.8), flat ? 0.1 : 0.07]);
    }
  }
  L.far = layer(far, { min: 1.2, max: 90, solo: 0 });

  // Near the Sun the galaxy's own dots are light-years apart, so two closer crowds stand in for the real
  // neighbors: one out to 1,500 light-years, one out to 33. Placed at random, at about the true numbers for
  // the nearer one.
  r = rng(97);
  const near = [], tints = [[1, 0.62, 0.42], [1, 0.72, 0.5], [1, 0.85, 0.66], [1, 0.95, 0.86], [0.8, 0.87, 1]];
  for (const [n, reach, size] of [[2600, 1500, 14], [340, 33, 0.3]]) {
    for (let i = 0; i < n; i++) {
      const rad = reach * Math.cbrt(r()), ct = r() * 2 - 1, st = Math.sqrt(1 - ct * ct), a = r() * TAU;
      if (rad < reach * 0.12) { i--; continue; }
      near.push([rad * st * Math.cos(a), -R0 + rad * st * Math.sin(a), rad * ct, tints[Math.floor(Math.pow(r(), 1.7) * tints.length)], size * (0.7 + 0.8 * r()), 0.75]);
    }
  }
  L.near = layer(near, { min: 1.2, max: 2.8, solo: 1 });

  // The same for the middle: a crowd standing in for the star cluster packed around Sagittarius A*, thinning
  // outward about as the real one does (density falling as distance to the power 1.8).
  const core = [];
  for (let i = 0; i < 4200; i++) {
    const rad = 320 * Math.pow(r(), 1 / 1.2), ct = r() * 2 - 1, st = Math.sqrt(1 - ct * ct), a = r() * TAU;
    if (rad < 0.4) { i--; continue; }
    core.push([rad * st * Math.cos(a), rad * st * Math.sin(a), rad * ct * 0.7, tints[Math.floor(Math.pow(r(), 1.3) * 4)], 2.5 * (0.7 + 0.8 * r()), 0.9]);
  }
  L.core = layer(core, { min: 1.3, max: 4.6, solo: 1.5 });

  const flat = sheet();
  group.add(flat.mesh);
  for (const k of ['glow', 'halo', 'thick', 'thin', 'bar', 'arms', 'dust', 'glob', 'far', 'near', 'core', 'dark']) group.add(L[k].mesh);
  return { group, layers: L, sheet: flat };
}

// ---------- names and markers, drawn over the galaxy ----------

const tx = (g, text, x, y, color, size = 12, align = 'left', weight = 400, italic = false) => {
  g.font = `${italic ? 'italic ' : ''}${font(size, weight)}`; g.textAlign = align;
  g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(3,4,10,.72)'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};

function path(g, pts) {
  g.beginPath();
  let pen = false;
  for (const p of pts) { if (!p) { pen = false; continue; } if (pen) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); pen = true; }
}

function ruler(g, cx, y, pxPerLy, maxPx) {
  const want = maxPx / pxPerLy, e = 10 ** Math.floor(Math.log10(want)), m = want / e;
  const len = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = len * pxPerLy;
  g.strokeStyle = BONE; g.lineWidth = 1; g.beginPath();
  const x0 = Math.round(cx - px / 2) + 0.5, x1 = Math.round(cx + px / 2) + 0.5, yy = Math.round(y) + 0.5;
  g.moveTo(x0, yy - 6); g.lineTo(x0, yy); g.lineTo(x1, yy); g.lineTo(x1, yy - 6); g.stroke();
  const text = len >= 1e6 ? `${len / 1e6} million light-years` : `${len.toLocaleString('en-US')} light-year${len === 1 ? '' : 's'}`;
  tx(g, text, cx, y + 17, BONE, 12.5, 'center', 500);
}

// Where each arm's name goes: the azimuth of its middle. The name is written along the arm, as on a map.
const ARM_LABEL = { perseus: 68, scutum: -125, sagittarius: 100, norma: -178, outer: -412, local: 12 };

/** Write `text` along an arm, centered at azimuth `mid`, each letter turned to follow the curve. */
function along(g, v, a, mid, text, color, taken, clear = false) {
  g.font = `italic ${font(12)}`;
  const widths = [...text].map((ch) => g.measureText(ch).width + 0.9), total = widths.reduce((x, y) => x + y, 0);
  const at = (b) => { const R = armRadius(a, b); if (!R) return null; const [x, y] = onPlane(b, R); return v.project([x, y, 0]); };
  const degPerPx = 1 / (v.pxPerLy * armRadius(a, mid) * RAD);
  if (clear) {
    // The Local arm's name starts clear of the Sun's marker, and is left out where the arm is too short for that.
    mid = Math.max(mid, (total / 2 + 20) * degPerPx);
    if (mid + total / 2 * degPerPx > a.nodes[0][0]) return;
  }
  // Read from left to right, whichever way the arm runs across the screen.
  const p0 = at(mid - 2), p1 = at(mid + 2);
  if (!p0 || !p1) return;
  const dir = p1[0] >= p0[0] ? 1 : -1;
  let b = mid - dir * total / 2 * degPerPx;
  g.textAlign = 'center'; g.lineJoin = 'round';
  for (let i = 0; i < widths.length; i++) {
    const bc = b + dir * widths[i] / 2 * degPerPx, p = at(bc), q = at(bc + dir * 0.6);
    b += dir * widths[i] * degPerPx;
    if (!p || !q) continue;
    taken.push([p[0] - 6, p[1] - 8, p[0] + 6, p[1] + 8]);
    g.save();
    g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(3,4,10,.7)'; g.strokeText(text[i], 0, 4);
    g.fillStyle = color; g.fillText(text[i], 0, 4);
    g.restore();
  }
}

/**
 * `v`: project(point) -> [x, y] or null; w (view width, light-years); pxPerLy at the middle of the view;
 * tilt (0 face-on to 1 edge-on); part; objects (each with pos, and the function fills o.sx, o.sy, o.shown);
 * sel, hover (ids); sun {pos, moved, label}; ringR (light-years, or 0); box {cx, cy, U, bottom}; names (0..1).
 */
export function drawOverlay(g, v) {
  const { project, w, part } = v;
  const fadeBetween = (lo, hi) => clamp(Math.log(w / lo) / Math.log(1.6)) * clamp(Math.log(hi / w) / Math.log(1.6));
  // Rectangles already written on, so that names do not land on each other; and a name kept inside the free
  // part of the window, clear of the panels.
  const taken = [];
  const hits = (r) => taken.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
  const width = (text, size, weight = 400, italic = false) => { g.font = `${italic ? 'italic ' : ''}${font(size, weight)}`; return g.measureText(text).width; };
  const inside = (x, half) => clamp(x, Math.min(v.box.x0 + half + 8, v.box.cx), Math.max(v.box.x1 - half - 8, v.box.cx));
  const sunAt = project(v.sun.pos);
  if (sunAt) taken.push([sunAt[0] - 8, sunAt[1] - 20, sunAt[0] + 14 + width(v.sun.label, 12.5, 600), sunAt[1] + 8]);
  const circle = (R, n = 160) => Array.from({ length: n + 1 }, (_, i) => project([R * Math.cos(i / n * TAU), R * Math.sin(i / n * TAU), 0]));

  // The Sun's orbit, and the ring chosen on the rotation chart.
  const ringA = clamp(Math.log(w / 9000) / Math.log(3)) * clamp(Math.log(3e6 / w));
  if (ringA > 0.01) {
    g.lineWidth = 1;
    g.strokeStyle = `rgba(255,198,92,${0.42 * ringA})`; path(g, circle(R0)); g.stroke();
    if (v.ringR && Math.abs(v.ringR - R0) > R0 * 0.012) {
      g.strokeStyle = `rgba(239,232,216,${0.55 * ringA})`; g.setLineDash([2, 4]); path(g, circle(v.ringR)); g.stroke(); g.setLineDash([]);
    }
    if (v.sun.moved) {
      // The stretch of orbit covered since (or until) today.
      const n = 60, pts = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = onPlane(v.sun.beta * i / n, R0); return project([x, y, 0]); });
      g.strokeStyle = `rgba(255,198,92,${0.95 * ringA})`; g.lineWidth = 2; path(g, pts); g.stroke();
    }
  }

  // The arms' names, and the stretches of them that have been measured.
  const armA = (part === 'whole' || part === 'arms' ? 1 : 0) * fadeBetween(28000, 520000) * v.names;
  if (armA > 0.01) {
    for (const a of ARMS) {
      if (part === 'arms') {
        const [b0, b1] = a.measured, n = 40;
        const pts = Array.from({ length: n + 1 }, (_, i) => { const b = b0 + (b1 - b0) * i / n, [x, y] = onPlane(b, armRadius(a, b)); return project([x, y, 0]); });
        g.strokeStyle = `rgba(239,232,216,${0.6 * armA})`; g.lineWidth = 1.1; path(g, pts); g.stroke();
      }
      along(g, v, a, ARM_LABEL[a.id], a.name, `rgba(214,225,250,${0.95 * armA})`, taken, a.id === 'local');
    }
  }
  const barA = (part === 'whole' || part === 'bar' || part === 'center' ? 1 : 0) * fadeBetween(28000, 400000) * v.names;
  if (barA > 0.01) {
    const p = project([-Math.sin(BAR.angle * RAD) * -BAR.half * 0.92, -Math.cos(BAR.angle * RAD) * -BAR.half * 0.92, 0]);
    if (p) { tx(g, 'bar', p[0] + 9, p[1] - 7, `rgba(255,224,180,${0.95 * barA})`, 12, 'left', 400, true); taken.push([p[0] + 7, p[1] - 19, p[0] + 32, p[1] - 3]); }
  }
  // The neighbors, when the view is wide enough to hold them.
  for (const nb of NEIGHBORS) {
    // From far enough out the two Clouds share one name.
    const both = clamp(Math.log(w / 9e5) / Math.log(1.3));
    const a = clamp(Math.log(w / (nb.from * 0.55)) / Math.log(1.5)) * (nb.id === 'smc' ? 1 - both : 1), p = a > 0.01 && project(nb.pos);
    if (p) {
      const text = nb.id === 'lmc' && both > 0.5 ? 'Magellanic Clouds' : nb.name, half = width(text, 12, 400, true) / 2;
      const x = inside(p[0], half), y = p[1] + 20 + nb.size * v.pxPerLy * 1.5;
      tx(g, text, x, y, `rgba(200,214,245,${0.95 * a})`, 12, 'center', 400, true);
      taken.push([x - half, y - 12, x + half, y + 4]);
    }
  }
  if (part === 'dark' && w > 4e5) {
    const p = project([0, 280 * KPC * 0.72, 0]);
    if (p) tx(g, 'dark matter: drawn, never seen', p[0], p[1], 'rgba(170,180,255,.9)', 12, 'center', 400, true);
  }

  // The site's own objects. Each shows once the view is close enough to tell it from its neighbors.
  const shown = [];
  for (const o of v.objects) {
    const chosen = o.id === v.sel, near = clamp(Math.log(o.zoom * 9 / w) / Math.log(1.8)), far = o.kind === 'hole' ? 1 : clamp(Math.log(w / (o.d * 0.05)) / Math.log(1.5));
    const a = chosen ? 1 : near * far, p = a > 0.02 ? project(o.pos) : null;
    o.shown = !!p;
    if (!p) continue;
    o.sx = p[0]; o.sy = p[1];
    shown.push([o, a, p, chosen]);
    taken.push([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6]);
    if (chosen && v.tilt > 0.12 && Math.abs(o.pos[2]) > 0.03 * w) {
      // How far above or below the disk it is: a fine line down to the plane.
      const foot = project([o.pos[0], o.pos[1], 0]);
      if (foot) {
        const gr = g.createLinearGradient(p[0], p[1], foot[0], foot[1]);
        gr.addColorStop(0, 'rgba(255,198,92,.7)'); gr.addColorStop(1, 'rgba(255,198,92,.15)');
        g.strokeStyle = gr; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(foot[0], foot[1]); g.stroke();
        g.fillStyle = 'rgba(255,198,92,.5)'; g.beginPath(); g.arc(foot[0], foot[1], 1.6, 0, TAU); g.fill();
      }
    }
    g.globalAlpha = a;
    g.fillStyle = 'rgba(3,4,10,.85)'; g.beginPath(); g.arc(p[0], p[1], 4.6, 0, TAU); g.fill();
    g.fillStyle = o.color; g.beginPath(); g.arc(p[0], p[1], 3, 0, TAU); g.fill();
    if (chosen || o.id === v.hover) { g.strokeStyle = chosen ? GOLD : 'rgba(239,232,216,.8)'; g.lineWidth = chosen ? 1.6 : 1; g.beginPath(); g.arc(p[0], p[1], 8.5, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }
  // Their names, the chosen one first. A name goes on its usual side of the marker unless something is already
  // written there; then the other side, then above or below; and it keeps the place it had last time while that
  // is still free, so names do not hop about as the view turns.
  shown.sort((p, q) => (q[3] || q[0].id === v.hover) - (p[3] || p[0].id === v.hover));
  for (const [o, a, p, chosen] of shown) {
    const lit = chosen || o.id === v.hover;
    // Seen from the side, everything in the disk lands on one line: only what stands clear of it keeps its name.
    const clear = Math.max(1 - clamp((v.tilt - 0.6) / 0.25), clamp(Math.abs(o.pos[2]) * v.pxPerLy / 26 - 0.6));
    const named = lit ? 1 : clamp(Math.log(o.zoom * 2.6 / w) / Math.log(1.5)) * v.names * clear;
    if (named <= 0.02) continue;
    const text = o.label || o.name, tw = width(text, 12.5, chosen ? 600 : 400), usual = o.side === 'left' ? 'left' : 'right';
    const spot = (where) => {
      const x = where === 'right' ? p[0] + 12 : where === 'left' ? p[0] - 12 - tw : p[0] - tw / 2;
      const y = where === 'above' ? p[1] - 13 : where === 'below' ? p[1] + 21 : p[1] + 4 + (o.dy || 0);
      return { where, x, y, r: [x - 2, y - 12, x + tw + 2, y + 4] };
    };
    const free = (c) => !hits(c.r) && c.r[0] > v.box.x0 && c.r[2] < v.box.x1 && c.r[3] < v.box.bottom + 26;
    const order = [o.spot, usual, usual === 'left' ? 'right' : 'left', 'above', 'below'].filter(Boolean).map(spot);
    const c = order.find(free) || (lit ? order.find((k) => k.r[0] > v.box.x0 && k.r[2] < v.box.x1) || spot(usual) : null);
    if (!c) continue;
    o.spot = c.where;
    taken.push(c.r);
    g.globalAlpha = a * named;
    tx(g, text, c.x, c.y, chosen ? GOLD : BONE, 12.5, 'left', chosen ? 600 : 400);
    g.globalAlpha = 1;
  }

  // The Sun.
  const today = project([0, -R0, 0]);
  if (v.sun.moved && today) {
    g.strokeStyle = 'rgba(255,198,92,.75)'; g.lineWidth = 1.2; g.beginPath(); g.arc(today[0], today[1], 4.5, 0, TAU); g.stroke();
    tx(g, 'today', today[0] + 10, today[1] + 16, 'rgba(255,198,92,.8)', 11.5);
  }
  const s = sunAt;
  v.sun.sx = s ? s[0] : -99; v.sun.sy = s ? s[1] : -99;
  if (s) {
    const gr = g.createRadialGradient(s[0], s[1], 0, s[0], s[1], 11);
    gr.addColorStop(0, 'rgba(255,198,92,.55)'); gr.addColorStop(1, 'rgba(255,198,92,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(s[0], s[1], 11, 0, TAU); g.fill();
    g.fillStyle = 'rgba(3,4,10,.85)'; g.beginPath(); g.arc(s[0], s[1], 4.6, 0, TAU); g.fill();
    g.fillStyle = GOLD; g.beginPath(); g.arc(s[0], s[1], 3.2, 0, TAU); g.fill();
    tx(g, v.sun.label, s[0] + 11, s[1] - 7, GOLD, 12.5, 'left', 600);
  }
  ruler(g, v.box.cx, v.box.bottom, v.pxPerLy, Math.min(220, v.box.U * 0.9));
}

// ---------- the rotation curve ----------

const KLY = KPC / 1000, X_MAX = 100, Y_MAX = 300; // thousands of light-years, km/s

export function curveFrame(w, h) {
  const x0 = 38, x1 = w - 10, y0 = 10, y1 = h - 34;
  return { x0, x1, y0, y1, px: (kly) => x0 + kly / X_MAX * (x1 - x0), py: (kms) => y1 - kms / Y_MAX * (y1 - y0), kly: (x) => clamp((x - x0) / (x1 - x0)) * X_MAX };
}

/** `ringKly`: the radius chosen, in thousands of light-years. `dark`: whether to stress the dark matter's share. */
export function drawCurve(g, w, h, ringKly, dark) {
  const f = curveFrame(w, h), { x0, x1, y0, y1, px, py } = f;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(3,4,10,.35)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.lineWidth = 1; g.strokeStyle = 'rgba(190,205,240,.07)';
  const t = (text, x, y, color = FAINT, size = 10, align = 'left', weight = 400) => { g.font = font(size, weight); g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y); };
  for (const v of [100, 200, 300]) { g.beginPath(); g.moveTo(x0, Math.round(py(v)) + 0.5); g.lineTo(x1, Math.round(py(v)) + 0.5); g.stroke(); t(String(v), x0 - 5, py(v) + 3.5, FAINT, 10, 'right'); }
  for (const k of [0, 25, 50, 75, 100]) { g.beginPath(); g.moveTo(Math.round(px(k)) + 0.5, y0); g.lineTo(Math.round(px(k)) + 0.5, y1); g.stroke(); t(k ? `${k},000` : '0', px(k), y1 + 14, FAINT, 10, k === 100 ? 'right' : k ? 'center' : 'left'); }
  t('light-years from the center', (x0 + x1) / 2, y1 + 29, DIM, 10.5, 'center');
  g.save(); g.translate(10, (y0 + y1) / 2); g.rotate(-Math.PI / 2); t('orbital speed, km/s', 0, 0, DIM, 10.5, 'center'); g.restore();
  g.strokeStyle = 'rgba(190,205,240,.16)'; g.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);

  // What has been measured, with its uncertainty.
  g.beginPath();
  for (let R = MEASURED.from; R <= MEASURED.to + 0.01; R += 1) g.lineTo(px(R * KLY), py(MEASURED.at(R) * (1 + MEASURED.spread)));
  for (let R = MEASURED.to; R >= MEASURED.from - 0.01; R -= 1) g.lineTo(px(R * KLY), py(MEASURED.at(R) * (1 - MEASURED.spread)));
  g.closePath(); g.fillStyle = 'rgba(255,198,92,.26)'; g.fill();

  const line = (key, from = 0.3) => { g.beginPath(); for (let k = from; k <= X_MAX; k += 0.5) { const y = py(speeds(k / KLY)[key]); if (k === from) g.moveTo(px(k), y); else g.lineTo(px(k), y); } };
  g.lineJoin = 'round';
  g.strokeStyle = `rgba(150,160,255,${dark ? 0.95 : 0.5})`; g.lineWidth = dark ? 1.6 : 1; g.setLineDash([1.5, 3]); line('dark'); g.stroke();
  g.strokeStyle = 'rgba(141,180,255,.95)'; g.lineWidth = 1.4; g.setLineDash([5, 4]); line('visible'); g.stroke(); g.setLineDash([]);
  g.strokeStyle = BONE; g.lineWidth = 1.7; line('total'); g.stroke();

  t('measured', px(52), py(MEASURED.at(52 / KLY)) - 12, 'rgba(255,198,92,.95)', 10.5, 'center', 500);
  t('all the mass (model)', x1 - 6, py(speeds(X_MAX / KLY).total) + 16, BONE, 10.5, 'right');
  t('stars and gas alone', x1 - 6, py(speeds(X_MAX / KLY).visible) + 16, 'rgba(141,180,255,.95)', 10.5, 'right');
  t('dark matter alone', px(66), py(speeds(66 / KLY).dark) + 15, 'rgba(160,170,255,.9)', 10.5, 'center');

  // The Sun, and the radius chosen.
  const sx = Math.round(px(R0_KPC * KLY)) + 0.5;
  g.strokeStyle = 'rgba(255,198,92,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx, y1); g.lineTo(sx, y1 - 7); g.stroke();
  t('Sun', sx, y1 - 10, GOLD, 10.5, 'center', 600);
  const s = speeds(ringKly / KLY), rx = px(ringKly);
  g.strokeStyle = 'rgba(239,232,216,.5)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(Math.round(rx) + 0.5, y0); g.lineTo(Math.round(rx) + 0.5, y1 - (Math.abs(rx - sx) < 14 ? 24 : 0)); g.stroke(); g.setLineDash([]);
  for (const [key, color] of [['visible', '#8db4ff'], ['total', BONE]]) {
    g.fillStyle = 'rgba(3,4,10,.9)'; g.beginPath(); g.arc(rx, py(s[key]), 4.6, 0, TAU); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(rx, py(s[key]), 3, 0, TAU); g.fill();
  }
}
