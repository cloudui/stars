// The constellations page's picture. The sky is drawn in the page's WebGL renderer: one sheet behind everything
// (the Milky Way, the air's glow by day and at twilight, the ground) and the catalog's stars as soft points. Both
// work in the chart's own projection (stereographic, astro.js) in their shaders, so nothing is rebuilt as the
// view turns, time runs, or the viewpoint leaves the Sun. The figure lines, borders, names and markers go on the
// 2D canvas over it, and are redrawn only when something changed. The panel's two charts are here too.

import * as THREE from 'three';
import * as A from './astro.js';
import { blackbody } from '../scene/color.js';
import { daylight, placeNow, sunPath, poleStar, LIMIT, NOW_YEAR, two } from './model.js';

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
const SERIF = '"Fraunces Variable", Georgia, serif';
const BONE = (a) => `rgba(239,232,216,${a})`, GOLD = (a) => `rgba(255,198,92,${a})`, BLUE = (a) => `rgba(170,190,235,${a})`;
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = A.clamp;

/** A star's color from its B−V color index (Ballesteros 2012 for the temperature), a little stronger than life. */
export function starColor(bv) {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)), c = blackbody(T), m = (c[0] + c[1] + c[2]) / 3;
  return c.map((v) => clamp(m + (v - m) * 1.7, 0, 1));
}

const BACK_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uCenter; uniform float uScale, uGround, uDay, uTwilight, uGain;
uniform mat3 uV2H, uV2G; uniform vec3 uSunH; uniform sampler2D uMW;
void main(){
  vec2 X = (gl_FragCoord.xy - uCenter)/uScale; float q = dot(X, X);
  vec3 v = vec3(4.*X, 4. - q)/(4. + q);
  vec3 g = uV2G*v;
  vec2 uv = vec2(.5 - atan(g.y, g.x)/6.2831853, .5 + asin(clamp(g.z, -1., 1.))/3.14159265);
  vec3 mw = texture2D(uMW, uv).rgb;
  vec3 col = vec3(.011, .014, .034) + pow(mw, vec3(1.12))*uGain;
  if (uGround > 0.) {
    vec3 h = uV2H*v;
    float low = exp(-max(h.z, 0.)*5.);                  // 1 at the horizon, fading upward
    vec2 hs = normalize(uSunH.xy + vec2(1e-5, 0.));
    float toward = .5 + .5*dot(normalize(h.xy + vec2(1e-5, 0.)), hs);
    vec3 day = mix(vec3(.07, .17, .40), vec3(.30, .44, .66), low);
    day += vec3(.5, .45, .3)*pow(max(dot(h, uSunH), 0.), 24.)*.5;
    vec3 dusk = mix(vec3(.03, .05, .16), vec3(.62, .27, .10), low*pow(toward, 3.))*(.35 + .65*low);
    col = mix(col, day, uDay) + dusk*uTwilight;
    col += vec3(.02, .028, .045)*low*(1. - uDay);        // the air is never quite dark near the horizon
    float under = smoothstep(.004, -.012, h.z);
    col = mix(col, vec3(.006, .008, .016) + vec3(.02, .03, .04)*uDay + col*.1, under*uGround);
  }
  gl_FragColor = vec4(col, 1.);
}`;

const STAR_VERT = /* glsl */ `
attribute vec3 aPos, aVel, aCol; attribute float aMag, aD0, aSeed, aCon;
uniform vec3 uEye; uniform float uT, uScale, uPx, uLimit, uGround, uTime, uZoom, uTwinkle, uFocus;
uniform vec2 uCenter, uRes; uniform mat3 uM, uMH;
varying vec3 vCol;
void main(){
  vec3 p = aPos + aVel*uT - uEye; float d = max(length(p), 1e-6); vec3 dir = p/d;
  float mag = aMag + 2.171472*log(d/aD0);
  vec3 v = uM*dir;
  float hz = (uMH*dir).z;
  // Near the horizon starlight crosses more air and dims; under it, the ground is in the way.
  mag += uGround*min(.22*(1./max(hz, .05) - 1.), 3.2)*step(0., hz);
  float seen = smoothstep(uLimit + .5, uLimit - 1.3, mag);
  float under = uGround*smoothstep(.004, -.012, hz);
  float f = pow(2.512, -(mag - 2.));
  // Twinkling is the air's doing: slight overhead, stronger toward the horizon, and none without a ground to stand on.
  float low = 1. - clamp(hz, 0., 1.);
  float tw = 1. + uTwinkle*uGround*(.02 + .13*low*low*low)*sin(uTime*(1.6 + fract(aSeed)*2.2) + aSeed*37.);
  // Faint stars are kept well under the bright ones, so the figures' stars stand out from the crowd.
  // With one constellation opened on its own, the stars of the others step back.
  float others = uFocus < 0. ? 1. : mix(.42, 1., step(abs(aCon - uFocus), .5));
  vCol = aCol*clamp(.14 + 1.1*pow(f, .4), 0., 1.9)*seen*(1. - .84*under)*tw*others;
  gl_PointSize = uPx*uZoom*(1.5 + 3.5*pow(f, .31));
  vec2 xy = uCenter + 2.*v.xy/(1. + v.z)*uScale;
  gl_Position = v.z > -.97 && seen > .004 ? vec4(xy/uRes*2. - 1., 0., 1.) : vec4(3., 3., 3., 1.);
}`;
const STAR_FRAG = /* glsl */ `
precision highp float;
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - .5)*2., a = max(1. - d, 0.);
  float l = max(vCol.r, max(vCol.g, vCol.b));
  gl_FragColor = vec4(vCol*a*a*1.5 + vec3(l)*pow(a, 7.)*.7, 1.);
}`;

const m3 = (a) => new THREE.Matrix3().set(...a);

/** Builds the sky in a scene. `update(v)` sets it for a frame. */
export function buildSky(scene, sky, onLoad) {
  const { S, n } = sky;
  const tex = new THREE.TextureLoader().load('skydata/milkyway.jpg', onLoad);
  tex.wrapS = THREE.RepeatWrapping; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace;
  const U = {
    uCenter: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) }, uScale: { value: 1 }, uPx: { value: 1 }, uZoom: { value: 1 },
    uM: { value: new THREE.Matrix3() }, uMH: { value: new THREE.Matrix3() }, uV2H: { value: new THREE.Matrix3() }, uV2G: { value: new THREE.Matrix3() },
    uEye: { value: new THREE.Vector3() }, uT: { value: 0 }, uGround: { value: 1 }, uDay: { value: 0 }, uTwilight: { value: 0 }, uLimit: { value: LIMIT },
    uSunH: { value: new THREE.Vector3(0, 0, -1) }, uTime: { value: 0 }, uTwinkle: { value: 1 }, uFocus: { value: -1 }, uMW: { value: tex }, uGain: { value: 1 },
  };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: BACK_FRAG,
  }));
  sheet.frustumCulled = false; sheet.renderOrder = 0;
  scene.add(sheet);

  const col = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { col.set(starColor(S.bv[i]), i * 3); seed[i] = (i * 0.61803398875) % 1 * 100; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aPos', new THREE.BufferAttribute(S.pos, 3));
  geo.setAttribute('aVel', new THREE.BufferAttribute(S.vel, 3));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aMag', new THREE.BufferAttribute(S.mag, 1));
  geo.setAttribute('aD0', new THREE.BufferAttribute(S.dist, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aCon', new THREE.BufferAttribute(Float32Array.from(S.con), 1));
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false; points.renderOrder = 1;
  scene.add(points);

  return {
    points, uniforms: U,
    /** v: { M, JH (J2000 to view, to horizon), V (frame to view), cx, cy, scale (CSS pixels), W, H, dpr, fov, ground, eye, kyr, sunH, day, twilight, limit, time } */
    update(v) {
      U.uCenter.value.set(v.cx * v.dpr, (v.H - v.cy) * v.dpr); U.uRes.value.set(v.W * v.dpr, v.H * v.dpr);
      U.uScale.value = v.scale * v.dpr; U.uPx.value = v.dpr; U.uZoom.value = clamp((95 / v.fov) ** 0.3, 0.85, 1.7);
      U.uM.value.set(...v.M); U.uMH.value.set(...v.JH);
      U.uV2H.value.set(...A.transpose(v.V));
      U.uV2G.value.set(...A.mul(A.TO_GALACTIC, A.transpose(v.M)));
      U.uEye.value.set(...v.eye); U.uT.value = v.kyr; U.uGround.value = v.ground;
      U.uDay.value = v.day; U.uTwilight.value = v.twilight; U.uLimit.value = v.limit; U.uSunH.value.set(...v.sunH);
      U.uTime.value = v.time; U.uTwinkle.value = v.twinkle ?? 1; U.uFocus.value = v.focus ?? -1; U.uGain.value = 1.15 * (1 - 0.3 * clamp((v.fov - 120) / 100));
    },
  };
}
export { m3 };

// ---------- the overlay: lines, borders, names ----------

const NAMES_AT = [[150, 1.2], [110, 1.7], [80, 2.2], [55, 2.7], [38, 3.5], [0, 4.6]]; // view width -> faintest star named
const RULERS = [[1, 'two widths of the Moon'], [5, 'three fingers at arm’s length'], [10, 'a fist at arm’s length'], [20, 'a spread hand at arm’s length']];
const ECLIPTIC = Array.from({ length: 181 }, (_, i) => A.apply(A.transpose(A.TO_ECLIPTIC), A.unit(i * 2, 0)));
const ECL_POLE = A.apply(A.transpose(A.TO_ECLIPTIC), [0, 0, 1]);
const GLYPH = { Alp: 'α', Bet: 'β', Gam: 'γ', Del: 'δ', Eps: 'ε', Zet: 'ζ', Eta: 'η', The: 'θ', Iot: 'ι', Kap: 'κ', Lam: 'λ', Mu: 'μ', Nu: 'ν', Xi: 'ξ', Omi: 'ο', Pi: 'π', Rho: 'ρ', Sig: 'σ', Tau: 'τ', Ups: 'υ', Phi: 'φ', Chi: 'χ', Psi: 'ψ', Ome: 'ω' };
/** A Bayer letter as written on a chart: 'Pi-3' is π³. */
const glyph = (bayer) => { const [l, n] = bayer.split('-'); return GLYPH[l] ? GLYPH[l] + (n ? '⁰¹²³⁴⁵⁶⁷⁸⁹'[+n] ?? '' : '') : ''; };
const CARDINALS = [[0, 'north'], [45, 'northeast'], [90, 'east'], [135, 'southeast'], [180, 'south'], [225, 'southwest'], [270, 'west'], [315, 'northwest']];

/**
 * Draws everything over the stars. o: { W, H, box, sky, s (the page's state), fr (its frames), M, JH, scale, fov,
 * ground, eye, kyr, moved, sel, hover, star (picked), dayAmt, phone, fade, bodies (the Moon and planets, or
 * null), limit (the faintest magnitude showing), plate (one constellation opened on its own), keep (rectangles
 * that names stay out of) }
 */
export function drawOverlay(g, o) {
  const { sky, s, fr, box, M } = o, { S } = sky, moved = o.moved;
  const far = Math.max(o.W, o.H) * 0.75;
  const P = (d) => {
    const v = A.apply(M, d);
    if (v[2] < -0.96) return null;
    const k = 2 * o.scale / (1 + v[2]);
    return [box.cx + v[0] * k, box.cy - v[1] * k];
  };
  const onScreen = (p, pad = 40) => p && p[0] > -pad && p[0] < o.W + pad && p[1] > -pad && p[1] < o.H + pad;
  const starDir = moved ? (i) => A.seen(S, i, o.eye, o.kyr)[0] : sky.dir;
  // Under the ground, things are drawn faintly.
  const up = (d) => (o.ground ? A.apply(o.JH, d)[2] > -0.01 : true);
  const path = (dirs, closed) => {
    g.beginPath();
    let last = null, first = null;
    for (const d of dirs) {
      const p = P(d);
      if (p && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < far) g.lineTo(p[0], p[1]); else if (p) g.moveTo(p[0], p[1]);
      last = p; first ??= p;
    }
    if (closed && last && first && Math.hypot(first[0] - last[0], first[1] - last[1]) < far) g.lineTo(first[0], first[1]);
    g.stroke();
  };
  // Labels keep out of each other's way: first come, first placed.
  const taken = [];
  const free = (x, y, w, h) => !taken.some((t) => x < t[0] + t[2] && x + w > t[0] && y < t[1] + t[3] && y + h > t[1]);
  const label = (text, x, y, color, opt = {}) => {
    g.font = opt.font ?? `12px ${FONT}`;
    const h = 14, w = g.measureText(text).width;
    let lx = opt.center ? x - w / 2 : x;
    // A forced label that would run under the panel is written on the other side of its point.
    if (opt.force && !opt.center && lx + w > box.x1 - 4) lx = x - w - (opt.back ?? 18);
    if (!opt.force && (lx < box.x0 - 30 || lx + w > box.x1 + 30 || y < box.top - 6 || y > box.bottom + 14)) return false;
    if (!opt.force && !free(lx - 3, y - h / 2 - 1, w + 6, h + 2)) return false;
    taken.push([lx - 3, y - h / 2 - 1, w + 6, h + 2]);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = 'rgba(3,4,10,0.75)'; g.lineJoin = 'round'; g.strokeText(text, lx, y);
    g.fillStyle = color; g.fillText(text, lx, y);
    return true;
  };

  // A star's name beside it: up and to the right if that is free, else one of the other three corners.
  const beside = (text, p, color, font, r = 7) => {
    g.font = font;
    const w = g.measureText(text).width;
    return label(text, p[0] + r, p[1] - r - 1, color, { font }) || label(text, p[0] + r, p[1] + r + 3, color, { font })
      || label(text, p[0] - r - w, p[1] - r - 1, color, { font }) || label(text, p[0] - r - w, p[1] + r + 3, color, { font });
  };

  g.save();
  g.lineCap = 'round';
  // The ruler's place is kept clear of names; it is drawn last.
  const showRuler = !o.phone || o.fov < 200;
  const [rulerDeg, rulerWords] = RULERS.slice().reverse().find(([d]) => d * RAD * o.scale < (o.phone ? 110 : 170)) ?? RULERS[0];
  const rulerLen = rulerDeg * RAD * o.scale, rulerX = box.x0 + (o.phone ? 14 : 22), rulerY = box.bottom - (o.phone ? 4 : 2);
  // Where there is no room for the words, the angle alone.
  g.font = `12px ${FONT}`;
  const rulerText = rulerX + rulerLen + 12 + g.measureText(`${rulerDeg}°: ${rulerWords}`).width < box.x1 ? `${rulerDeg}°: ${rulerWords}` : `${rulerDeg}°`;
  for (const r of o.keep ?? []) taken.push(r);
  if (showRuler) taken.push([rulerX - 6, rulerY - 16, rulerLen + 20 + g.measureText(rulerText).width, 24]);
  const f = s.feature, sel = o.sel;
  // The wider the view, the more of everything is in it, so lines, rings and names step back as it widens.
  const wideness = clamp((o.fov - 70) / 80);
  const dim = 1 - 0.55 * o.dayAmt; // lines step back against a bright sky

  // The Sun's path, and in some views the sky's equator.
  const showEq = f === 'night' || f === 'lat' || f === 'pole';
  g.setLineDash([2, 5]); g.lineWidth = 1;
  g.strokeStyle = GOLD(f === 'zodiac' ? 0.55 : 0.26); path(ECLIPTIC, true);
  if (showEq) { g.strokeStyle = BLUE(0.34); path(Array.from({ length: 181 }, (_, i) => A.apply(A.transpose(fr.P), A.unit(i * 2, 0))), true); }
  g.setLineDash([]);

  // Borders: all of them faintly if asked for, and the chosen one's always.
  if (!moved) {
    if (s.borders) { g.strokeStyle = BLUE(0.17 * dim); g.lineWidth = 1; for (const c of sky.cons) if (c !== sel && A.dot(A.apply(M, c.center), [0, 0, 1]) > -0.5) for (const ring of c.paths) path(ring, true); }
    if (sel) { g.strokeStyle = GOLD(0.42); g.lineWidth = 1.2; g.setLineDash([5, 4]); for (const ring of sel.paths) path(ring, true); g.setLineDash([]); }
  }

  // The figures.
  const drawFigure = (c, style, width) => {
    g.strokeStyle = style; g.lineWidth = width; g.beginPath();
    for (const [a, b] of c.lines) {
      const da = starDir(a), db = starDir(b), pa = P(da), pb = P(db);
      if (!pa || !pb || Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > far) continue;
      // Stop the line short of each star, so the stars stay clean points.
      const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), gap = Math.min(5, L * 0.25), ux = (pb[0] - pa[0]) / (L || 1), uy = (pb[1] - pa[1]) / (L || 1);
      g.moveTo(pa[0] + ux * gap, pa[1] + uy * gap); g.lineTo(pb[0] - ux * gap, pb[1] - uy * gap);
    }
    g.stroke();
  };
  const onPath = f === 'zodiac' ? new Set(sunPath(sky, s.year).map((x) => x.id)) : null;
  if (s.lines) for (const c of sky.cons) if (c !== sel) drawFigure(c, c === o.hover ? BLUE(0.75) : onPath?.has(c.id) ? GOLD(0.6) : BLUE((o.plate ? 0.15 : moved ? 0.16 : onPath ? 0.24 : 0.38 - 0.15 * wideness) * dim), 1);
  if (sel) drawFigure(sel, BONE(0.92), o.plate ? 1.8 : 1.5);

  // The ground: a veil over everything under the horizon, so lines and borders there step back. On the chart the
  // horizon is a circle, and the sky is inside it whenever the view is tipped up.
  if (o.ground) {
    const ring = [];
    for (let az = 0; az < 360; az += 2) { const p = P(A.apply(A.transpose(o.JH), A.unit(az, 0))); if (p) ring.push(p); }
    if (ring.length > 2) {
      const tippedUp = A.apply(A.mul(M, A.transpose(o.JH)), [0, 0, 1])[2] > 0; // the view looks above the horizon
      g.beginPath();
      if (tippedUp) g.rect(-10, -10, o.W + 20, o.H + 20);
      ring.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
      g.fillStyle = 'rgba(3,4,10,0.82)'; g.fill('evenodd');
      g.strokeStyle = BONE(0.22); g.lineWidth = 1; g.beginPath();
      ring.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath(); g.stroke();
    }
  }

  // The pole of the sky, and in the pole view the circle it draws.
  if (!moved) {
    if (f === 'pole') {
      g.strokeStyle = GOLD(0.5); g.lineWidth = 1;
      path(Array.from({ length: 121 }, (_, i) => A.apply(A.transpose(A.precession(NOW_YEAR + i / 120 * A.PRECESSION_YEARS)), [0, 0, 1])), true);
      const pc = P(ECL_POLE);
      if (pc) { g.fillStyle = GOLD(0.7); g.beginPath(); g.arc(pc[0], pc[1], 2.2, 0, TAU); g.fill(); label('pole of Earth’s orbit', pc[0] + 8, pc[1], GOLD(0.8)); }
      for (let k = -6; k <= 7; k++) {
        const y = k * 2000 || 1;
        const p = P(A.apply(A.transpose(A.precession(y)), [0, 0, 1]));
        if (!p) continue;
        g.fillStyle = GOLD(0.85); g.beginPath(); g.arc(p[0], p[1], 2, 0, TAU); g.fill();
        if (Math.abs(y - s.year) > 700) label(A.yearText(y), p[0] + 7, p[1] - 9, GOLD(0.7), { font: `11px ${FONT}` });
      }
    }
    for (const sign of [1, -1]) {
      const p = P(fr.poleJ.map((v) => v * sign));
      if (!onScreen(p, 0)) continue;
      const big = f === 'pole' && sign === 1;
      g.strokeStyle = big ? GOLD(1) : BONE(0.7); g.lineWidth = big ? 1.8 : 1.2;
      g.beginPath(); g.moveTo(p[0] - 6, p[1]); g.lineTo(p[0] + 6, p[1]); g.moveTo(p[0], p[1] - 6); g.lineTo(p[0], p[1] + 6); g.stroke();
      if (big) { g.beginPath(); g.arc(p[0], p[1], 10, 0, TAU); g.stroke(); }
      label(big ? `the pole, ${A.yearText(s.year)}` : sign === 1 ? 'north pole of the sky' : 'south pole of the sky', p[0] + (big ? 15 : 10), p[1] + (big ? -12 : 11), big ? GOLD(1) : BONE(0.75), { force: big, back: 30 });
    }
  }

  // The horizon's compass points.
  if (o.ground) {
    for (const [az, name] of CARDINALS) {
      if (name.length > 5 && o.fov > 100) continue;
      const p = P(A.apply(A.transpose(o.JH), A.unit(90 - az, 0)));
      if (!onScreen(p, 0)) continue;
      g.strokeStyle = BONE(0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1] - 4); g.lineTo(p[0], p[1] + 4); g.stroke();
      label(name, p[0], p[1] + 15, BONE(name.length > 5 ? 0.55 : 0.85), { center: true, font: `500 12.5px ${FONT}` });
    }
  }

  // The Sun.
  const showSun = !moved && (!o.ground || fr.sunAlt > -18 || f === 'zodiac' || f === 'year');
  if (showSun) {
    const p = P(fr.sunJ);
    if (onScreen(p, 60)) {
      const below = o.ground && fr.sunAlt < 0, r = 7;
      const glow = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 6);
      glow.addColorStop(0, `rgba(255,236,190,${below ? 0.25 : 0.9})`); glow.addColorStop(0.16, `rgba(255,214,140,${below ? 0.14 : 0.55})`); glow.addColorStop(1, 'rgba(255,198,92,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(p[0], p[1], r * 6, 0, TAU); g.fill();
      g.fillStyle = below ? 'rgba(255,240,205,0.35)' : '#fff4d6'; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
      label('the Sun', p[0] + r + 7, p[1] - r - 4, GOLD(0.95), { force: true });
    }
    if (f === 'zodiac') {
      // Where the Sun is on the first of each month.
      for (let m = 0; m < 12; m++) {
        const d = A.apply(A.transpose(fr.P), A.sunEq(A.MONTH_STARTS[m])), p = P(d);
        if (!onScreen(p, 0)) continue;
        g.fillStyle = GOLD(0.9); g.beginPath(); g.arc(p[0], p[1], 2, 0, TAU); g.fill();
        label(`${A.MONTHS[m].slice(0, 3)} 1`, p[0] - 12, p[1] + 13, GOLD(0.75), { font: `11px ${FONT}` });
      }
    }
  }

  // The Sun as one more star, once the viewpoint has left it.
  if (Math.hypot(...o.eye) > 0.05) {
    const p = P(A.norm(o.eye.map((v) => -v)));
    if (onScreen(p)) {
      const mag = 4.83 + 5 * Math.log10(Math.hypot(...o.eye) / 10), r = clamp(3.2 - mag * 0.35, 0.8, 4);
      g.fillStyle = `rgba(255,236,190,${clamp(1.2 - mag / 8, 0.25, 1)})`; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
      g.strokeStyle = GOLD(0.9); g.lineWidth = 1.2; g.beginPath(); g.arc(p[0], p[1], 9, 0, TAU); g.stroke();
      label('the Sun', p[0] + 13, p[1], GOLD(0.95), { force: true });
    }
  }

  // The chosen star.
  if (o.star >= 0) {
    const p = P(starDir(o.star));
    if (p) { g.strokeStyle = BONE(0.9); g.lineWidth = 1.2; g.beginPath(); g.arc(p[0], p[1], 9, 0, TAU); g.stroke(); }
  }

  const labeled = new Set();
  // The site's own objects: a small gold ring each; named in the chosen constellation, or close in.
  for (const ob of sky.objects) {
    const d = sky.objectDir(ob, o.eye, o.kyr), p = P(d);
    ob._at = null;
    if (!onScreen(p, 0) || !sky.objectShown(ob, o.kyr)) continue;
    const mine = sel && ob.con === sel.id, shown = mine || ob === o.hoverObject;
    // Under the ground only the chosen constellation's are marked.
    if (!up(d) && !shown) continue;
    const a = (shown ? 1 : o.plate ? 0.25 : 0.55 - 0.3 * wideness) * (up(d) ? 1 : 0.4);
    g.strokeStyle = GOLD(a); g.lineWidth = mine ? 1.4 : 1; g.beginPath(); g.arc(p[0], p[1], mine ? 5.5 : 3.5 - wideness, 0, TAU); g.stroke();
    ob._at = p;
    if (!s.names || !(mine || o.fov < 42 || ob === o.hoverObject)) continue;
    // Opened on its own, the constellation's objects take whichever corner is free, and its stars fit in around them.
    if (o.plate && ob.i < 0 && ob !== o.hoverObject) { beside(ob.name, p, GOLD(mine ? 0.95 : 0.75), `12px ${FONT}`, 8); continue; }
    if (label(ob.name, p[0] + 9, p[1] + (ob.i >= 0 ? -9 : 0), GOLD(mine ? 0.95 : 0.75), { force: ob === o.hoverObject }) && ob.i >= 0) labeled.add(ob.i);
  }

  // The Moon and the planets: steady disks, always named.
  for (const b of o.bodies ?? []) {
    const p = P(b.dir), isUp = up(b.dir);
    b._at = null;
    if (!onScreen(p, 20) || (b.kind !== 'moon' && b.mag > o.limit)) continue;
    const k = isUp ? 1 : 0.3, rgb = b.color.join(',');
    if (b.kind === 'moon') {
      const r = Math.max(o.phone ? 6 : 7, b.deg / 2 * RAD * o.scale);
      // Which way the lit side faces on the chart: toward the Sun, along the shortest way round the sky.
      const q = P(A.norm(b.dir.map((v, j) => v + 0.02 * (fr.sunJ[j] - A.dot(fr.sunJ, b.dir) * v)))), turn = q ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0;
      const glow = g.createRadialGradient(p[0], p[1], r, p[0], p[1], r * 4.5);
      glow.addColorStop(0, `rgba(${rgb},${0.22 * b.lit * k})`); glow.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = glow; g.beginPath(); g.arc(p[0], p[1], r * 4.5, 0, TAU); g.fill();
      g.save(); g.translate(p[0], p[1]); g.rotate(turn);
      g.fillStyle = `rgba(38,42,56,${0.95 * k})`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      const rx = r * Math.abs(1 - 2 * b.lit);
      g.fillStyle = `rgba(${rgb},${k})`; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      if (b.lit < 0.5) g.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true); else g.ellipse(0, 0, rx, r, 0, Math.PI / 2, Math.PI * 1.5);
      g.fill(); g.restore();
      b._at = p; b._r = r + 5;
      if (s.names && (isUp || b === o.hoverBody)) label('the Moon', p[0] + r + 7, p[1] - r - 2, BONE(0.95), { force: true, font: `500 12.5px ${FONT}` });
    } else {
      const r = clamp(3.3 - b.mag * 0.3, 2.3, 4.4);
      const glow = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3.2);
      glow.addColorStop(0, `rgba(${rgb},${0.5 * k})`); glow.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = glow; g.beginPath(); g.arc(p[0], p[1], r * 3.2, 0, TAU); g.fill();
      g.fillStyle = `rgba(${rgb},${k})`; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
      b._at = p; b._r = 12;
      if (s.names && (isUp || b === o.hoverBody)) label(b.name, p[0] + r + 6, p[1] - r - 5, BONE(0.95), { force: true, font: `500 12.5px ${FONT}` });
    }
  }

  if (s.names) {
    // The chosen constellation's name and stars first, then the brightest stars, then the other names.
    const nameOf = (c, where, color, font) => {
      const p = P(where);
      if (onScreen(p, 0)) label(c.name, p[0], p[1], color, { center: true, font });
    };
    const centroid = (c) => A.norm(c.stars.map(starDir).reduce((t, v) => [t[0] + v[0], t[1] + v[1], t[2] + v[2]], [0, 0, 0]));
    // Opened on its own, its name is the page's title and its named stars are written in first, all of them.
    if (sel && !o.plate) for (const d of (moved ? [centroid(sel)] : sel.labels)) nameOf(sel, d, GOLD(0.95), `500 15px ${SERIF}`);
    if (onPath && !moved) for (const c of sky.cons) if (c !== sel && onPath.has(c.id)) for (const d of c.labels) nameOf(c, d, GOLD(0.85), `12.5px ${SERIF}`);
    // In the pole view, the star nearest the pole is always named.
    if (f === 'pole' && !moved) { const [name, , i] = poleStar(sky, fr, 90); const p = P(sky.dir(i)); if (p && !labeled.has(i)) { label(name, p[0] + 8, p[1] + 14, BONE(0.95), { force: true }); labeled.add(i); } }
    const limit = NAMES_AT.find(([w]) => o.fov >= w)[1];
    for (const [i, s2] of sky.named) {
      if (!s2.proper || labeled.has(i)) continue;
      const mine = sel && S.con[i] === sel.k;
      // Opened on its own, a constellation has every one of its named stars written in.
      if (S.mag[i] > (mine ? (o.plate ? 99 : Math.max(limit, 4.3)) : limit)) continue;
      const d = starDir(i), p = P(d);
      if (!onScreen(p, 0) || !up(d)) continue;
      if (o.plate && mine) beside(s2.proper, p, BONE(0.92), `12.5px ${FONT}`);
      else label(s2.proper, p[0] + 7, p[1] - 8, BONE(mine ? 0.92 : o.plate ? 0.42 : 0.7 * dim + 0.1), { font: `${mine ? 12 : 11.5}px ${FONT}` });
    }
    // And the Greek letters of the figure's other stars, as on an atlas.
    if (o.plate && sel) for (const i of sel.stars) {
      const nm = sky.named.get(i);
      if (!nm || nm.proper || !nm.bayer || !glyph(nm.bayer)) continue;
      const p = P(starDir(i));
      if (onScreen(p, 0)) beside(glyph(nm.bayer), p, BLUE(0.85), `italic 13.5px ${SERIF}`, 5);
    }
    if (!moved) for (const c of sky.cons) {
      // A wide view names the larger constellations only, and none of those under the ground.
      if (c === sel || (c !== o.hover && !o.plate && c.rank > 88 - 56 * wideness)) continue;
      for (const d of c.labels) if (up(d) || !o.ground) nameOf(c, d, c === o.hover ? BONE(0.95) : onPath?.has(c.id) ? GOLD(0.85) : BLUE(o.plate ? 0.4 : 0.62 * dim + 0.1), `12.5px ${SERIF}`);
    }
  }

  // Lines and names step back behind the page's own text.
  if (o.phone) {
    const v = g.createLinearGradient(0, 0, 0, box.top + 10);
    v.addColorStop(0, 'rgba(3,4,10,0.8)'); v.addColorStop(0.75, 'rgba(3,4,10,0.6)'); v.addColorStop(1, 'rgba(3,4,10,0)');
    g.fillStyle = v; g.fillRect(0, 0, o.W, box.top + 10);
  } else {
    const v = g.createLinearGradient(0, 0, box.x0, 0), k = Math.max(0.05, (o.textRight ?? box.x0 - 170) / box.x0);
    v.addColorStop(0, 'rgba(3,4,10,0.74)'); v.addColorStop(k, 'rgba(3,4,10,0.7)'); v.addColorStop(1, 'rgba(3,4,10,0)');
    g.fillStyle = v; g.fillRect(0, 0, box.x0, o.H);
  }

  // A ruler: an angle on the sky with something to hold up against it.
  if (showRuler) {
    const len = rulerLen, x = rulerX, y = rulerY;
    g.strokeStyle = BONE(0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y); g.lineTo(x + len, y); g.lineTo(x + len, y - 5); g.stroke();
    g.font = `12px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = 'rgba(3,4,10,0.75)'; g.strokeText(rulerText, x + len + 8, y - 3);
    g.fillStyle = BONE(0.8); g.fillText(rulerText, x + len + 8, y - 3);
  }
  g.restore();
}

// ---------- the panel's charts ----------

const upCache = { key: '', canvas: null };
/** The frame of the "when it is up" chart: where a day and an hour fall, and back. */
export function upFrame(w, h) {
  const l = 58, r = 8, t = 6, b = 20, pw = w - l - r, ph = h - t - b;
  return {
    l, t, pw, ph,
    x: (day) => l + (day + 0.5) / 365 * pw, y: (hour) => t + (hour - 12) / 24 * ph,
    dayAt: (x) => clamp(Math.floor((x - l) / pw * 365), 0, 364), hourAt: (y) => clamp(12 + (y - t) / ph * 24, 12, 35.99),
  };
}
/**
 * When a constellation is up, through the year (across) and through the night (down, noon to noon). The ground
 * is the Sun: blue by day, dark at night. Gold is the constellation above the horizon, stronger the higher it is.
 */
export function drawUp(g, w, h, dpr, sky, c, s) {
  const F = upFrame(w, h), key = `${c.id}|${s.lat}|${Math.round(s.year / 20)}|${w}x${h}x${dpr}`;
  if (upCache.key !== key) {
    upCache.key = key;
    const cv = (upCache.canvas ??= document.createElement('canvas')), nx = 122, ny = 72;
    cv.width = nx; cv.height = ny;
    const cg = cv.getContext('2d'), img = cg.createImageData(nx, ny);
    const P = A.precession(s.year), [ra, dec] = A.lonLat(A.apply(P, c.center));
    const sl = Math.sin(s.lat * RAD), cl = Math.cos(s.lat * RAD), sd = Math.sin(dec * RAD), cd = Math.cos(dec * RAD);
    for (let ix = 0; ix < nx; ix++) {
      const day = (ix + 0.5) / nx * 365;
      for (let iy = 0; iy < ny; iy++) {
        const hour = 12 + (iy + 0.5) / ny * 24, sun = A.sunEq(day + hour / 24), [sra, sdec] = A.lonLat(sun);
        const lst = sra + (hour - 12) * 15;
        const sunAlt = Math.asin(sl * sun[2] + cl * Math.cos(sdec * RAD) * Math.cos((lst - sra) * RAD)) / RAD;
        const alt = Math.asin(clamp(sl * sd + cl * cd * Math.cos((lst - ra) * RAD), -1, 1)) / RAD;
        const d = daylight(sunAlt), k = (iy * nx + ix) * 4, upness = clamp(alt / 12) * (0.45 + 0.55 * clamp(alt / 70));
        const night = [10, 14, 30], dayc = [58, 92, 150], dusk = [70, 55, 80];
        let col = night.map((v, j) => v + (dayc[j] - v) * d.day + (dusk[j] - v) * d.twilight * 0.6);
        // Up at night: gold. Up by day: a faint wash, since it cannot be seen.
        const show = upness * (1 - d.day) * (1 - 0.6 * d.twilight);
        col = col.map((v, j) => v + ([255, 198, 92][j] - v) * (show * 0.85 + upness * d.day * 0.16));
        img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
      }
    }
    cg.putImageData(img, 0, 0);
  }
  g.clearRect(0, 0, w, h);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.save(); g.beginPath(); g.roundRect(F.l, F.t, F.pw, F.ph, 5); g.clip(); g.drawImage(upCache.canvas, F.l, F.t, F.pw, F.ph); g.restore();
  g.font = `11px ${FONT}`; g.fillStyle = 'rgba(169,176,196,0.95)'; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const [hour, name] of [[12, 'noon'], [18, '6 pm'], [24, 'midnight'], [30, '6 am'], [36, 'noon']]) g.fillText(name, F.l - 6, clamp(F.y(hour), F.t + 6, F.t + F.ph - 6));
  g.textAlign = 'center';
  for (let m = 0; m < 12; m++) {
    const x = F.l + A.MONTH_STARTS[m] / 365 * F.pw;
    if (m) { g.strokeStyle = 'rgba(190,205,240,0.14)'; g.beginPath(); g.moveTo(x, F.t); g.lineTo(x, F.t + F.ph); g.stroke(); }
    g.fillText(A.MONTHS[m].slice(0, w < 300 ? 1 : 3), x + F.pw / 24, F.t + F.ph + 11);
  }
  // 9 pm, the usual hour for "evening".
  g.strokeStyle = 'rgba(239,232,216,0.28)'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(F.l, F.y(21)); g.lineTo(F.l + F.pw, F.y(21)); g.stroke(); g.setLineDash([]);
  const x = F.x(((Math.floor(s.day) % 365) + 365) % 365), y = F.y(s.hour);
  g.strokeStyle = 'rgba(239,232,216,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, F.t); g.lineTo(x, F.t + F.ph); g.moveTo(F.l, y); g.lineTo(F.l + F.pw, y); g.stroke();
  g.fillStyle = '#ffc65c'; g.strokeStyle = '#03040a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.stroke();
}

/** How far the stars of a figure are: one dot each on a scale of distance, the brightest named. */
export function drawDepth(g, w, h, sky, c, eye) {
  const { S } = sky, l = 10, r = 12, t = 8, b = 22, pw = w - l - r, ph = h - t - b;
  const lo = Math.log10(3), hi = Math.log10(6000), x = (ly) => l + (Math.log10(clamp(ly, 3, 6000)) - lo) / (hi - lo) * pw;
  g.clearRect(0, 0, w, h);
  g.font = `11px ${FONT}`; g.textBaseline = 'middle';
  g.strokeStyle = 'rgba(190,205,240,0.16)'; g.fillStyle = 'rgba(169,176,196,0.95)'; g.textAlign = 'center'; g.lineWidth = 1;
  for (const ly of [10, 100, 1000]) {
    g.beginPath(); g.moveTo(x(ly), t); g.lineTo(x(ly), t + ph); g.stroke();
    g.fillText(`${ly.toLocaleString('en-US')} light-years`, clamp(x(ly), l + 40, w - 46), t + ph + 11);
  }
  g.strokeStyle = 'rgba(190,205,240,0.3)'; g.beginPath(); g.moveTo(l, t + ph); g.lineTo(l + pw, t + ph); g.stroke();
  const stars = c.stars.filter((i) => !S.far[i]).sort((a, b2) => S.mag[a] - S.mag[b2]);
  // Down the chart in the order the stars run across the figure, so neighbors in the sky sit near each other.
  const order = stars.slice().sort((a, b2) => A.dot(sky.dir(b2), ORDER_AXIS(c)) - A.dot(sky.dir(a), ORDER_AXIS(c)));
  const yOf = new Map(order.map((i, k) => [i, t + 8 + (ph - 16) * (order.length > 1 ? k / (order.length - 1) : 0.5)]));
  const placed = [];
  for (const i of stars) {
    const ly = (eye ? A.seen(S, i, eye, 0)[2] : S.dist[i]) * A.LY, px = x(ly), py = yOf.get(i), rad = clamp(4.6 - S.mag[i] * 0.75, 1.3, 5.5);
    const col = starColor(S.bv[i]).map((v) => Math.round(v * 255));
    g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(px, py, rad, 0, TAU); g.fill();
    const name = sky.named.get(i)?.proper;
    if (!name || placed.length >= 7) continue;
    const tw = g.measureText(name).width, left = px + rad + 5 + tw > w - 2, lx = left ? px - rad - 5 - tw : px + rad + 5;
    if (placed.some((q) => Math.abs(q[1] - py) < 12 && lx < q[0] + q[2] + 4 && lx + tw > q[0] - 4)) continue;
    placed.push([lx, py, tw]);
    g.fillStyle = 'rgba(239,232,216,0.9)'; g.textAlign = 'left'; g.fillText(name, lx, py);
  }
}
const ORDER_AXIS = (c) => A.norm(A.cross(A.cross(c.center, [0, 0, 1]), c.center)); // north on the sky at the figure
export { sunPath, placeNow, two };
