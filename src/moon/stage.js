// The Sun, Earth and Moon page's picture: the two bodies at their real sizes and distance, lit by a Sun in its real
// direction, in the same renderer as the sky. Each body is a ball wearing NASA's map of it; its shader works out, for
// every point, how much of the Sun's disk the other body hides from there, which is all an eclipse is. The same file
// draws the names, rings and rulers over the picture, and the panel's two charts.

import * as THREE from 'three';
import { RM, RS, RE_KM, SYNODIC, at, syzygies, dateOf, jdOf, clamp } from './ephem.js';
import { moonTurn } from './model.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
/** Ecliptic coordinates (z north) to the scene's (y up). */
export const toScene = (v, out = new THREE.Vector3()) => out.set(v[0], v[2], -v[1]);

// How much of the Sun's disk still shows from the point p when a ball of radius ro at occ is in the way: two disks
// on the sky, and the area of their overlap.
const SHARE = /* glsl */ `
float sunShare(vec3 p, vec3 sunP, float rs, vec3 occ, float ro){
  vec3 ds = sunP - p, dq = occ - p; float ls = length(ds), lq = length(dq);
  if(dot(ds, dq) <= 0.) return 1.;
  float a = rs/ls, b = ro/lq, d = length(cross(ds/ls, dq/lq));
  if(d >= a + b) return 1.;
  if(d <= abs(a - b)) return b >= a ? 0. : 1. - (b*b)/(a*a);
  float x = clamp((d*d + a*a - b*b)/(2.*d*a), -1., 1.), y = clamp((d*d + b*b - a*a)/(2.*d*b), -1., 1.);
  float area = a*a*acos(x) + b*b*acos(y) - .5*sqrt(max(0., (-d + a + b)*(d + a - b)*(d - a + b)*(d + a + b)));
  return clamp(1. - area/(3.14159265*a*a), 0., 1.);
}`;
const BODY_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vW, vN;
void main(){
  vUv = uv; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
const EARTH_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uDay, uNight; uniform vec3 uSun, uMoon; uniform float uRS, uRM;
varying vec2 vUv; varying vec3 vW, vN;
${SHARE}
void main(){
  vec3 n = normalize(vN), L = normalize(uSun - vW), V = normalize(cameraPosition - vW);
  float c = dot(n, L), lit = smoothstep(-.06, .2, c)*(.28 + .72*clamp(c, 0., 1.));
  float share = sunShare(vW, uSun, uRS, uMoon, uRM);
  vec3 day = texture2D(uDay, vUv).rgb, night = texture2D(uNight, vUv).rgb;
  vec3 col = pow(day, vec3(.86))*1.35*lit*share;
  // City lights on the night side.
  float lamp = max(0., max(night.r, night.g) - .16);
  col += vec3(1., .82, .5)*lamp*lamp*5.*(1. - smoothstep(-.14, .0, c));
  // The air: a blue rim on the daylit edge.
  float rim = pow(1. - max(dot(n, V), 0.), 2.6);
  col += vec3(.3, .55, 1.)*rim*.75*smoothstep(-.1, .3, c)*share;
  gl_FragColor = vec4(col, 1.);
}`;
const MOON_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap; uniform vec3 uSun, uSky; uniform float uRS, uEarthshine, uGain;
varying vec2 vUv; varying vec3 vW, vN;
${SHARE}
void main(){
  vec3 n = normalize(vN), ds = uSun - vW, L = normalize(ds);
  // The Moon's dusty ground sends light back the way it came, so the full Moon is nearly as bright at its edge as
  // in its middle: flatter than a smooth ball would be.
  float c = dot(n, L), lit = smoothstep(0., .07, c)*(.72 + .28*sqrt(clamp(c, 0., 1.)));
  float share = sunShare(vW, uSun, uRS, vec3(0.), 1.0127);
  // Deep in Earth's shadow: red light bent through Earth's air, fainter toward the shadow's middle.
  float a = uRS/length(ds), b = 1.0127/length(vW), d = length(cross(L, normalize(-vW)));
  float depth = clamp(1. - d/max(1e-6, b - a), 0., 1.);
  vec3 red = vec3(.62, .2, .08)*(1. - .7*depth)*step(0., dot(ds, -vW))*smoothstep(.3, 0., share)*.55;
  vec3 map = texture2D(uMap, vUv).rgb;
  vec3 col = map*uGain*lit*(vec3(pow(share, .65)) + red);
  col += map*vec3(.055, .07, .095)*uEarthshine*(1. - lit);
  // Against a daytime sky the unlit Moon is the color of the sky in front of it.
  gl_FragColor = vec4(col + uSky*(1. - lit*share), 1.);
}`;
const SUN_FRAG = /* glsl */ `
precision highp float;
varying vec3 vW, vN;
void main(){
  float mu = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.);
  gl_FragColor = vec4(vec3(1.25, 1.2, 1.1)*(.42 + .58*pow(mu, .55)), 1.);
}`;
// The corona, on a sheet that faces the camera: only when the Sun's disk is covered.
const CORONA_FRAG = /* glsl */ `
precision highp float;
uniform float uK, uGlare; varying vec2 vQ;
float hash(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float r = length(vQ), th = atan(vQ.y, vQ.x);
  float rays = 0.;
  for(int i = 0; i < 9; i++){ float fi = float(i); rays += (.5 + .5*hash(fi*3.1))*pow(.5 + .5*cos((th - hash(fi)*6.2832)*(2. + floor(hash(fi*7.7)*4.))), 3.); }
  float fall = pow(max(r, 1.), -3.2)*(.55 + .2*rays) + pow(max(r, 1.), -7.)*1.6;
  vec3 col = vec3(.93, .96, 1.)*fall*uK*smoothstep(.985, 1.01, r);
  // The uncovered Sun's glare.
  col += vec3(1., .95, .85)*uGlare*pow(max(r, 1.), -2.6)*.5*smoothstep(.98, 1.02, r);
  gl_FragColor = vec4(col, 1.);
}`;
const TIDE_VERT = /* glsl */ `
uniform mat3 uTide; uniform float uAmp; varying float vH; varying vec3 vW, vN;
void main(){
  vec3 n = normalize(position); vH = dot(n, uTide*n);
  vec3 p = n*(1.02 + uAmp*vH); vW = p; vN = n;
  gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const TIDE_FRAG = /* glsl */ `
precision highp float;
uniform float uShow; varying float vH; varying vec3 vW, vN;
void main(){
  float rim = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.6);
  vec3 col = mix(vec3(.08, .25, .6), vec3(.45, .8, 1.), smoothstep(-.5, 1.3, vH));
  gl_FragColor = vec4(col*(.06 + .55*rim + .12*max(vH, 0.))*uShow, 1.);
}`;

function loadMap(url, onLoad) {
  const t = new THREE.TextureLoader().load(url, onLoad);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Share of the Sun's disk showing from p (a THREE.Vector3) with a ball of radius ro at occ in the way. */
export function sunShare(p, sun, occ, ro) {
  const ds = sun.clone().sub(p), dq = occ.clone().sub(p), ls = ds.length(), lq = dq.length();
  if (ds.dot(dq) <= 0) return 1;
  const a = RS / ls, b = ro / lq, d = ds.clone().divideScalar(ls).cross(dq.divideScalar(lq)).length();
  if (d >= a + b) return 1;
  if (d <= Math.abs(a - b)) return b >= a ? 0 : 1 - (b * b) / (a * a);
  const x = clamp((d * d + a * a - b * b) / (2 * d * a), -1, 1), y = clamp((d * d + b * b - a * a) / (2 * d * b), -1, 1);
  const area = a * a * Math.acos(x) + b * b * Math.acos(y) - 0.5 * Math.sqrt(Math.max(0, (-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)));
  return clamp(1 - area / (Math.PI * a * a));
}

export function buildSystem(scene, onLoad) {
  const U = {
    uSun: { value: new THREE.Vector3(1, 0, 0) }, uMoon: { value: new THREE.Vector3() }, uRS: { value: RS }, uRM: { value: RM },
    uDay: { value: loadMap('/maps/earth.jpg', onLoad) }, uNight: { value: loadMap('/maps/earth-night.jpg', onLoad) },
  };
  const MU = { uSun: U.uSun, uRS: U.uRS, uMap: { value: loadMap('/maps/moon.jpg', onLoad) }, uSky: { value: new THREE.Vector3() }, uEarthshine: { value: 0 }, uGain: { value: 1.55 } };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.ShaderMaterial({ uniforms: U, vertexShader: BODY_VERT, fragmentShader: EARTH_FRAG }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(RM, 128, 64), new THREE.ShaderMaterial({ uniforms: MU, vertexShader: BODY_VERT, fragmentShader: MOON_FRAG }));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(RS, 64, 32), new THREE.ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: SUN_FRAG }));
  for (const b of [earth, moon]) b.matrixAutoUpdate = false;
  const CU = { uK: { value: 0 }, uGlare: { value: 1 } };
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: CU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vQ; void main(){ vQ = position.xy*9.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*9.*${RS.toFixed(3)}, 1.); }`,
    fragmentShader: CORONA_FRAG,
  }));
  corona.renderOrder = -1;
  // The daytime sky, for the view from the ground: one sheet over the whole window, behind everything.
  const SK = { uColor: { value: new THREE.Vector4() }, uAt: { value: new THREE.Vector3(0, 0, 1) } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: SK, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform vec4 uColor; uniform vec3 uAt; void main(){ float d = distance(gl_FragCoord.xy, uAt.xy)/uAt.z; gl_FragColor = vec4(uColor.rgb, uColor.a*(1. - smoothstep(.55, 1., d))); }',
  }));
  sky.renderOrder = -2; sky.frustumCulled = false;
  const TU = { uTide: { value: new THREE.Matrix3() }, uAmp: { value: 0.15 }, uShow: { value: 0 } };
  const tide = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({ uniforms: TU, vertexShader: TIDE_VERT, fragmentShader: TIDE_FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  tide.frustumCulled = false;

  // The Moon's path over one trip round, the plane of Earth's orbit, and the line where the two cross.
  const N = 240, pathPos = new Float32Array((N + 1) * 3), pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.BufferAttribute(pathPos, 3));
  const line = (geo, color, opacity) => new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  const path = line(pathGeo, 0xefe8d8, 0.5);
  path.frustumCulled = false;
  const ringPts = []; for (let i = 0; i <= 180; i++) ringPts.push(new THREE.Vector3(Math.cos(i / 180 * TAU) * 68, 0, Math.sin(i / 180 * TAU) * 68));
  const plane = new THREE.Mesh(new THREE.CircleGeometry(68, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6f8fd0, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  const planeEdge = line(new THREE.BufferGeometry().setFromPoints(ringPts), 0x8db4ff, 0.3);
  const nodes = line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-68, 0, 0), new THREE.Vector3(68, 0, 0)]), 0xffc65c, 0.55);
  // The two dark shadows, as cones that end in a point. Faint: a shadow in empty space has nothing to fall on.
  const coneMat = () => new THREE.MeshBasicMaterial({ color: 0x8792b0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  const cone = (r) => { const g = new THREE.ConeGeometry(r, 1, 40, 1, true); g.translate(0, 0.5, 0); return new THREE.Mesh(g, coneMat()); };
  const earthCone = cone(1), moonCone = cone(RM);
  const guides = new THREE.Group(); guides.add(path, plane, planeEdge, nodes, earthCone, moonCone);
  scene.add(sky, corona, sun, earth, moon, tide, guides);

  const sunV = new THREE.Vector3(), moonV = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let pathKey = -1;
  /**
   * m: the moment (model.js). v: { camera, inside (seen from Earth: hide Earth and the guides), ground (0..1: a
   * daytime sky), tides (0..1), guides (0..1) }. Returns what the overlay needs.
   */
  function update(m, v) {
    toScene(m.sun, sunV); toScene(m.moon, moonV);
    U.uSun.value.copy(sunV); U.uMoon.value.copy(moonV);
    sun.position.copy(sunV); corona.position.copy(sunV); corona.quaternion.copy(v.camera.quaternion);
    // Earth: its pole leans 23.4 degrees, and it has turned by the sidereal time.
    const eps = m.obliquity * RAD, th = m.gmst * RAD;
    toScene([Math.cos(th), Math.sin(th) * Math.cos(eps), -Math.sin(th) * Math.sin(eps)], X); toScene([0, Math.sin(eps), Math.cos(eps)], Y); Z.crossVectors(X, Y);
    earth.matrix.makeBasis(X, Y, Z); earth.matrixWorldNeedsUpdate = true;
    const t = moonTurn(m);
    toScene(t.g, X); toScene(t.pole, Y); Z.crossVectors(X, Y);
    moon.matrix.makeBasis(X, Y, Z).setPosition(moonV); moon.matrixWorldNeedsUpdate = true;
    earth.visible = !v.inside; sun.visible = corona.visible = v.inside; tide.visible = !v.inside && v.tides > 0.01; guides.visible = !v.inside && v.guides > 0.01;

    // What the camera's own place sees of the Sun: sets the sky's color and whether the corona shows.
    const light = v.inside ? sunShare(v.camera.position, sunV, moonV, RM) : 1;
    const g = v.ground;
    const dayness = light ** 0.3, dark = clamp((0.012 - light) / 0.012);
    SK.uColor.value.set(lerp(0.012, 0.22, dayness), lerp(0.02, 0.42, dayness), lerp(0.07, 0.78, dayness), g * (1 - 0.3 * dark));
    sky.visible = g > 0.01; corona.material.depthTest = g < 0.5; if (v.sky) SK.uAt.value.set(v.sky.x, v.sky.y, v.sky.r);
    MU.uSky.value.set(SK.uColor.value.x, SK.uColor.value.y, SK.uColor.value.z).multiplyScalar(g * (1 - 0.3 * dark));
    CU.uK.value = clamp((0.004 - light) / 0.004) * 1.1; CU.uGlare.value = light ** 0.5 * (0.35 + 0.65 * g);
    // Earthshine: Earth is nearly full in the Moon's sky when the Moon is a thin crescent in ours.
    MU.uEarthshine.value = (1 - m.lit) * (1 - g);

    // The stretch the Moon and the Sun put on Earth: along the line to each, squeezed around the middle.
    if (tide.visible) {
      const k1 = (384400 / m.distKm) ** 3, k2 = 0.458 * (149597870.7 / m.sunKm) ** 3, a = moonV.clone().normalize(), b = sunV.clone().normalize(), e = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e.push(k1 * (1.5 * a.getComponent(i) * a.getComponent(j) - (i === j ? 0.5 : 0)) + k2 * (1.5 * b.getComponent(i) * b.getComponent(j) - (i === j ? 0.5 : 0)));
      TU.uTide.value.fromArray(e); TU.uShow.value = v.tides;
    }
    if (guides.visible) {
      for (const o of [path, planeEdge, nodes]) o.material.opacity = o.userData.o * v.guides;
      plane.material.opacity = 0.05 * v.guides;
      // The path is the real one for the two weeks either side of now; redone when the date has moved by an hour.
      const key = Math.round(m.jd * 24);
      if (key !== pathKey) {
        pathKey = key;
        for (let i = 0; i <= N; i++) { const p = at(m.jd + (i / N - 0.5) * 27.32166).moon; pathPos[i * 3] = p[0]; pathPos[i * 3 + 1] = p[2]; pathPos[i * 3 + 2] = -p[1]; }
        pathGeo.attributes.position.needsUpdate = true;
      }
      nodes.rotation.y = m.node * RAD;
      const away = sunV.clone().normalize().negate();
      const sd = sunV.length();
      earthCone.quaternion.setFromUnitVectors(up, away); earthCone.scale.set(1, sd / (RS - 1), 1);
      moonCone.position.copy(moonV); moonCone.quaternion.setFromUnitVectors(up, moonV.clone().sub(sunV).normalize()); moonCone.scale.set(1, RM * moonV.distanceTo(sunV) / (RS - RM), 1);
      earthCone.material.opacity = moonCone.material.opacity = 0.12 * v.guides;
    }
    return { light, sunV, moonV };
  }
  path.userData.o = 0.5; planeEdge.userData.o = 0.3; nodes.userData.o = 0.55;
  return { update, earth, moon, sun, uniforms: U };
}
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- over the picture ----------

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
const BONE = (a) => `rgba(239,232,216,${a})`, GOLD = (a) => `rgba(255,198,92,${a})`;
/** A small moon at its phase, as seen from Earth with north up: the lit side toward the Sun. */
export function phaseDisc(g, x, y, r, elong, alpha = 1) {
  const k = Math.cos(elong * RAD), waxing = ((elong % 360) + 360) % 360 < 180;
  g.save(); g.translate(x, y);
  g.fillStyle = `rgba(40,44,58,${alpha})`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = `rgba(239,232,216,${alpha})`;
  g.beginPath();
  // The lit limb is on the right while waxing (seen from the north), then the terminator: half an ellipse.
  g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, !waxing);
  g.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, waxing ? k > 0 : k < 0);
  g.fill(); g.restore();
}

/**
 * v: { box, W, H, m, feature, inside, project(Vector3) -> {x, y, ok}, pxPerUnit (outside: px per Earth radius at the
 * middle; inside: px per degree), sunV, moonV, spot: {lat, lon} | null, light, phone }.
 */
export function drawOverlay(g, v) {
  const { box, m, project } = v, f = v.feature;
  g.save();
  g.font = `12px ${FONT}`; g.textBaseline = 'middle'; g.lineWidth = 1;
  const plate = (px, py, pw, ph) => { g.fillStyle = 'rgba(3,4,10,0.55)'; g.beginPath(); g.roundRect(px, py, pw, ph, 7); g.fill(); };
  const label = (text, x, y, color = BONE(0.85), align = 'left') => {
    const w = g.measureText(text).width, lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const cx = clamp(lx, box.x0 + 4, Math.max(box.x0 + 4, box.x1 - w - 4));
    plate(cx - 5, y - 9, w + 10, 18); g.fillStyle = color; g.textAlign = 'left'; g.fillText(text, cx, y);
  };
  const rx = box.x0 + 18, ry = box.bottom - 4;
  if (!v.inside) {
    // Names, with a ring round a body too small to find.
    const pe = project(new THREE.Vector3()), pm = project(v.moonV), er = v.pxPerUnit, mr = RM * v.pxPerUnit;
    g.strokeStyle = BONE(0.45);
    if (pe.ok) { if (er < 7) { g.beginPath(); g.arc(pe.x, pe.y, 9, 0, TAU); g.stroke(); } if (er < 120 && f !== 'tides') label('Earth', pe.x + Math.max(er, 9) + 6, pe.y - Math.max(er, 9) * 0.5); }
    const close = pe.ok && pm.ok && Math.hypot(pm.x - pe.x, pm.y - pe.y) < 130 ? 26 : 0;
    if (pm.ok) { if (mr < 7) { g.beginPath(); g.arc(pm.x, pm.y, 9, 0, TAU); g.stroke(); } if (mr < 120 && f !== 'tides') label(`The Moon · ${Math.round(m.distKm).toLocaleString('en-US')} km`, pm.x + Math.max(mr, 9) + 6, pm.y - Math.max(mr, 9) * 0.5 + close); }
    // Which way the sunlight comes from.
    const a = project(v.sunV.clone().normalize().multiplyScalar(-1e-3)), b = project(v.sunV.clone().normalize().multiplyScalar(1e-3));
    const dx = b.x - a.x, dy = b.y - a.y, dl = Math.hypot(dx, dy);
    if (dl > 1e-6 && v.pxPerUnit < 40) {
      const ux = dx / dl, uy = dy / dl, R = Math.min(box.x1 - box.x0, box.bottom - box.top) / 2 - 26, cx = box.cx + ux * R, cy = box.cy + uy * R;
      g.strokeStyle = GOLD(0.8); g.fillStyle = GOLD(0.9); g.lineWidth = 1.5;
      for (const o of [-14, 0, 14]) {
        const ox = -uy * o, oy = ux * o;
        g.beginPath(); g.moveTo(cx + ox + ux * 8, cy + oy + uy * 8); g.lineTo(cx + ox - ux * 22, cy + oy - uy * 22); g.stroke();
        g.beginPath(); g.moveTo(cx + ox - ux * 28, cy + oy - uy * 28); g.lineTo(cx + ox - ux * 20 - uy * 4, cy + oy - uy * 20 + ux * 4); g.lineTo(cx + ox - ux * 20 + uy * 4, cy + oy - uy * 20 - ux * 4); g.fill();
      }
      g.lineWidth = 1;
      label('Sunlight', cx - ux * 44 - 22, cy - uy * 44 + (Math.abs(uy) > 0.5 ? 0 : -30), GOLD(0.95));
    }
    if (f === 'tilt' || f === null) {
      const n1 = project(toScene([Math.cos(m.node * RAD) * 68, Math.sin(m.node * RAD) * 68, 0]));
      if (n1.ok && v.pxPerUnit < 12) label(f === 'tilt' ? 'The plane of Earth’s orbit, edge-on' : 'Where the Moon’s path crosses Earth’s orbit plane', n1.x + 8, n1.y + (f === 'tilt' ? 34 : 14), GOLD(0.9));
    }
    if (f === 'tides' && pe.ok) {
      // Earth's true outline, and the two directions the stretch follows.
      g.strokeStyle = BONE(0.5); g.setLineDash([4, 5]); g.beginPath(); g.arc(pe.x, pe.y, er * 1.02, 0, TAU); g.stroke(); g.setLineDash([]);
      for (const [to, name, col] of [[v.moonV, 'to the Moon', BONE(0.9)], [v.sunV, 'to the Sun', GOLD(0.95)]]) {
        const q = project(to.clone().normalize().multiplyScalar(1.5)), dx = q.x - pe.x, dy = q.y - pe.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
        const a0 = er * 1.32, a1 = er * 1.32 + 34, hx = pe.x + ux * a1, hy = pe.y + uy * a1;
        g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(pe.x + ux * a0, pe.y + uy * a0); g.lineTo(hx, hy); g.stroke();
        g.beginPath(); g.moveTo(hx + ux * 7, hy + uy * 7); g.lineTo(hx - uy * 4, hy + ux * 4); g.lineTo(hx + uy * 4, hy - ux * 4); g.fill(); g.lineWidth = 1;
        label(name, hx + ux * 14 + (ux < 0 ? -g.measureText(name).width : 0), hy + uy * 16 + (to === v.sunV ? 11 : -11), col);
      }
    }
    if (f === 'shadow' && m.solar && v.eye) {
      // The edge of the outer shadow where it meets the globe, and the dark spot in its middle.
      const u = m.ms.axis, foot = m.moon.map((c, i) => c + u[i] * m.ms.x0);
      let e1 = [u[1], -u[0], 0]; const l1 = Math.hypot(...e1) || 1; e1 = e1.map((c) => c / l1);
      const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
      const eye = v.eye.clone().normalize(), onGlobe = (q) => { const r2 = q[0] * q[0] + q[1] * q[1] + q[2] * q[2]; if (r2 >= 1) return null; const k = Math.sqrt(1 - r2), P = toScene(q.map((c, i) => c - u[i] * k)); return P.dot(eye) > 0.02 ? project(P) : null; };
      g.strokeStyle = BONE(0.55); g.setLineDash([3, 5]); g.beginPath();
      let pen = false, top = null;
      for (let i = 0; i <= 120; i++) {
        const a = i / 120 * TAU, P = onGlobe(foot.map((c, j) => c + m.ms.pen * (Math.cos(a) * e1[j] + Math.sin(a) * e2[j])));
        if (P) { if (pen) g.lineTo(P.x, P.y); else g.moveTo(P.x, P.y); if (!top || P.y < top.y) top = P; }
        pen = !!P;
      }
      g.stroke(); g.setLineDash([]);
      if (top) label('inside this line, part of the Sun is covered', top.x, top.y - 12, BONE(0.8), 'center');
      if (m.ms.hits) {
        const P = toScene(m.ms.spot);
        if (P.dot(eye) > 0.02) {
          const c = project(P), r = Math.max(6, Math.abs(m.ms.umbra) * v.pxPerUnit);
          g.strokeStyle = GOLD(0.95); g.lineWidth = 1.5; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.lineWidth = 1;
          if (v.phone) label(m.solar === 'total' ? 'the Sun is hidden here' : 'a ring of Sun is left here', c.x, c.y + r + 14, GOLD(0.95), 'center'); else label(m.solar === 'total' ? 'the dark spot: the Sun is hidden here' : 'here a ring of Sun is left', c.x + r + 8, c.y, GOLD(0.95));
        }
      }
    }
    // The ruler: a round number of kilometers, about a fifth of the view.
    const want = (box.x1 - box.x0) / v.pxPerUnit * RE_KM * 0.2, p10 = 10 ** Math.floor(Math.log10(want)), step = [1, 2, 5, 10].map((q) => q * p10).reduce((p, q) => (Math.abs(q - want) < Math.abs(p - want) ? q : p));
    const len = step / RE_KM * v.pxPerUnit, text = `${Math.round(step).toLocaleString('en-US')} km`;
    plate(rx - 8, ry - 13, len + 24 + g.measureText(text).width, 22);
    g.strokeStyle = BONE(0.7); g.beginPath(); g.moveTo(rx, ry - 4); g.lineTo(rx, ry); g.lineTo(rx + len, ry); g.lineTo(rx + len, ry - 4); g.stroke();
    g.fillStyle = BONE(0.85); g.textAlign = 'left'; g.fillText(text, rx + len + 8, ry - 1);
  } else {
    const ppd = v.pxPerUnit, pm = project(v.moonV);
    if (f === 'size' && pm.ok) {
      g.setLineDash([5, 5]);
      for (const [deg, name, col] of [[0.5586, 'at its nearest', GOLD(0.8)], [0.4895, 'at its farthest', 'rgba(141,180,255,0.85)']]) {
        g.strokeStyle = col; g.beginPath(); g.arc(pm.x, pm.y, deg / 2 * ppd, 0, TAU); g.stroke();
        label(name, pm.x + Math.cos(deg > 0.5 ? -0.6 : 0.6) * deg / 2 * ppd + 8, pm.y + Math.sin(deg > 0.5 ? -0.6 : 0.6) * deg / 2 * ppd, col);
      }
      g.setLineDash([]);
    }
    if (f === 'face' && pm.ok) {
      const t = moonTurn(m), c = project(v.moonV.clone().add(toScene(t.g).multiplyScalar(RM)));
      g.strokeStyle = GOLD(0.95); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(c.x - 9, c.y); g.lineTo(c.x + 9, c.y); g.moveTo(c.x, c.y - 9); g.lineTo(c.x, c.y + 9); g.stroke();
      g.strokeStyle = BONE(0.4); g.lineWidth = 1; g.beginPath(); g.arc(pm.x, pm.y, 3, 0, TAU); g.stroke();
      label('middle of the near side', c.x + 14, c.y - 12, GOLD(0.95));
    }
    if (f === 'lunar') {
      // Earth's two shadows where the Moon is: circles round the point opposite the Sun.
      const axis = v.sunV.clone().normalize().negate(), depth = v.moonV.dot(axis), c = project(axis.clone().multiplyScalar(depth));
      const perDeg = Math.atan(1 / depth) / RAD;
      if (c.ok && depth > 0) {
        for (const [rad, name, col] of [[m.es.umbra, 'dark shadow (umbra)', 'rgba(255,120,90,0.8)'], [m.es.pen, 'outer shadow (penumbra)', BONE(0.4)]]) {
          const r = rad * perDeg * ppd;
          g.strokeStyle = col; g.setLineDash([4, 5]); g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.setLineDash([]);
          if (c.y - r > box.top - 30) label(name, c.x, c.y - r - 12, col, 'center');
        }
      }
    }
    if (f === 'ground' && v.spot) {
      const where = `Seen from ${Math.abs(v.spot.lat).toFixed(1)}°${v.spot.lat >= 0 ? 'N' : 'S'}, ${Math.abs(v.spot.lon).toFixed(1)}°${v.spot.lon >= 0 ? 'E' : 'W'}, where this eclipse is deepest`;
      label(where, box.cx, box.top + 22, BONE(0.9), 'center');
      label(v.spot.down ? 'The Sun is below the horizon here now' : v.light < 0.004 ? 'The Sun is covered' : v.light > 0.9995 ? 'None of the Sun is covered yet' : `${(Math.floor((1 - v.light) * 1000) / 10).toFixed(v.light < 0.1 ? 1 : 0)}% of the Sun is covered`, box.cx, box.top + 46, GOLD(0.95), 'center');
    }
    // From above: where the Moon is in its orbit, sunlight from the left.
    if (f !== 'ground') {
      const R = 30, cx = box.x1 - R - 22, cy = box.bottom - R - 30;
      plate(cx - R - 16, cy - R - 26, 2 * R + 32, 2 * R + 46);
      g.fillStyle = BONE(0.6); g.textAlign = 'center'; g.font = `11px ${FONT}`; g.fillText('From above', cx, cy - R - 13); g.font = `12px ${FONT}`;
      g.strokeStyle = BONE(0.3); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
      g.strokeStyle = GOLD(0.8); for (const o of [-10, 0, 10]) { g.beginPath(); g.moveTo(cx - R - 12, cy + o); g.lineTo(cx - R - 3, cy + o); g.stroke(); }
      g.fillStyle = 'rgba(90,140,230,0.95)'; g.beginPath(); g.arc(cx, cy, 4.5, 0, TAU); g.fill();
      // Sun to the left: new moon on the left, and the Moon goes round counterclockwise.
      const a = (180 - m.elong) * RAD, mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * R;
      g.fillStyle = 'rgba(40,44,58,1)'; g.beginPath(); g.arc(mx, my, 4, 0, TAU); g.fill();
      g.fillStyle = BONE(0.95); g.beginPath(); g.arc(mx, my, 4, Math.PI / 2, -Math.PI / 2); g.fill();
    }
    // The ruler, in degrees.
    const deg = [0.1, 0.25, 0.5, 1, 2].reduce((p, q) => (Math.abs(q * ppd - 90) < Math.abs(p * ppd - 90) ? q : p)), len = deg * ppd, text = `${deg}° of sky`;
    plate(rx - 8, ry - 13, len + 24 + g.measureText(text).width, 22);
    g.strokeStyle = BONE(0.7); g.beginPath(); g.moveTo(rx, ry - 4); g.lineTo(rx, ry); g.lineTo(rx + len, ry); g.lineTo(rx + len, ry - 4); g.stroke();
    g.fillStyle = BONE(0.85); g.textAlign = 'left'; g.fillText(text, rx + len + 8, ry - 1);
  }
  g.restore();
}

// ---------- the charts ----------

/** Three calendar years around a date: the chart keeps still while the date moves inside the middle one. */
export function seasonFrame(w, h, jd) {
  const y = dateOf(jd).y, t0 = jdOf(y - 1, 1, 1), t1 = jdOf(y + 2, 1, 1), x0 = 30, x1 = w - 8, top = 16, bot = h - 20;
  return { y, t0, t1, x0, x1, top, bot, tx: (t) => x0 + (x1 - x0) * (t - t0) / (t1 - t0), tAt: (x) => t0 + (t1 - t0) * clamp((x - x0) / (x1 - x0)), ly: (lat) => (top + bot) / 2 - lat / 5.6 * (bot - top) / 2 };
}
let seasonCache = null, seasonKey = '';
export function drawSeasons(g, w, h, jd, dpr, mark = jd) {
  const f = seasonFrame(w, h, jd), key = `${Math.round(w)}x${Math.round(h)}x${dpr}:${f.y}`;
  g.clearRect(0, 0, w, h);
  if (key !== seasonKey) {
    seasonKey = key;
    seasonCache = seasonCache || document.createElement('canvas');
    seasonCache.width = Math.round(w * dpr); seasonCache.height = Math.round(h * dpr);
    const b = seasonCache.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.font = `11px ${FONT}`; b.textBaseline = 'middle';
    // The band a new or full moon must fall in for the shadows to meet.
    b.fillStyle = 'rgba(255,198,92,0.1)'; b.fillRect(f.x0, f.ly(1.5), f.x1 - f.x0, f.ly(-1.5) - f.ly(1.5));
    b.strokeStyle = 'rgba(190,205,240,0.16)'; b.lineWidth = 1;
    for (const lat of [-5, 0, 5]) { b.beginPath(); b.moveTo(f.x0, f.ly(lat)); b.lineTo(f.x1, f.ly(lat)); b.stroke(); }
    b.fillStyle = BONE(0.55); b.textAlign = 'right';
    for (const lat of [-5, 0, 5]) b.fillText(`${lat > 0 ? '+' : ''}${lat}°`, f.x0 - 5, f.ly(lat));
    b.textAlign = 'center';
    for (let yy = f.y - 1; yy <= f.y + 1; yy++) { const x = f.tx(jdOf(yy, 1, 1)); b.strokeStyle = 'rgba(190,205,240,0.16)'; b.beginPath(); b.moveTo(x, f.top); b.lineTo(x, f.bot); b.stroke(); b.fillText(String(yy), f.tx(jdOf(yy, 7, 1)), h - 7); }
    for (const e of syzygies(f.t0, f.t1)) {
      const x = f.tx(e.jd), y = f.ly(e.lat), ec = e.eclipse;
      if (!ec) { b.fillStyle = e.kind === 'full' ? BONE(0.5) : 'rgba(239,232,216,0)'; b.strokeStyle = BONE(0.45); b.beginPath(); b.arc(x, y, 2, 0, TAU); b.fill(); b.stroke(); continue; }
      const big = ec.type === 'total' || ec.type === 'annular' || ec.type === 'hybrid', col = ec.body === 'sun' ? '#ffc65c' : '#ff7a5a';
      b.fillStyle = col; b.strokeStyle = col; b.lineWidth = 1.5;
      b.beginPath(); b.arc(x, y, big ? 4.5 : 3, 0, TAU);
      if (ec.type === 'annular' || ec.type === 'penumbral') b.stroke(); else b.fill();
      b.lineWidth = 1;
    }
    b.fillStyle = BONE(0.55); b.textAlign = 'left';
    b.fillText('the Moon’s height above Earth’s orbit plane', f.x0 + 2, 7);
  }
  g.drawImage(seasonCache, 0, 0, w, h);
  const x = f.tx(mark);
  g.strokeStyle = '#ffc65c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, f.top); g.lineTo(x, f.bot); g.stroke();
}

/** This lunation: the Moon's distance from new moon to new moon, with its phases along the bottom. */
export function monthFrame(w, h, m) {
  const t0 = m.lastNew ? m.lastNew.jd : m.jd - SYNODIC / 2, t1 = m.nextNew ? m.nextNew.jd : t0 + SYNODIC, x0 = 30, x1 = w - 8, top = 16, bot = h - 36;
  return { t0, t1, x0, x1, top, bot, tx: (t) => x0 + (x1 - x0) * (t - t0) / (t1 - t0), tAt: (x) => t0 + (t1 - t0) * clamp((x - x0) / (x1 - x0)), dy: (km) => bot - (bot - top) * (km - 354000) / (408000 - 354000) };
}
export function drawMonth(g, w, h, m) {
  const f = monthFrame(w, h, m);
  g.clearRect(0, 0, w, h);
  g.font = `11px ${FONT}`; g.textBaseline = 'middle';
  g.strokeStyle = 'rgba(190,205,240,0.16)'; g.lineWidth = 1; g.fillStyle = BONE(0.55); g.textAlign = 'right';
  for (const km of [360000, 384400, 405000]) { g.beginPath(); g.moveTo(f.x0, f.dy(km)); g.lineTo(f.x1, f.dy(km)); g.stroke(); g.fillText(String(Math.round(km / 1000)), f.x0 - 5, f.dy(km)); }
  g.textAlign = 'left'; g.fillText('distance, thousands of km', f.x0 + 2, 7);
  g.beginPath();
  for (let i = 0; i <= 120; i++) { const t = f.t0 + (f.t1 - f.t0) * i / 120, y = f.dy(at(t).distKm); if (i) g.lineTo(f.tx(t), y); else g.moveTo(f.tx(t), y); }
  g.strokeStyle = BONE(0.8); g.lineWidth = 1.5; g.stroke();
  for (let i = 0; i <= 8; i++) { const t = f.t0 + (f.t1 - f.t0) * i / 8; phaseDisc(g, f.tx(t) + (i === 0 ? 7 : i === 8 ? -7 : 0), h - 20, 7, at(t).elong); }
  g.fillStyle = BONE(0.55); g.textAlign = 'center';
  const d0 = dateOf(f.t0), d1 = dateOf(f.t1), mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  g.textAlign = 'left'; g.fillText(`${d0.d} ${mon[d0.m - 1]}`, f.x0, h - 5); g.textAlign = 'right'; g.fillText(`${d1.d} ${mon[d1.m - 1]} ${d1.y}`, f.x1, h - 5);
  const x = f.tx(m.jd);
  g.strokeStyle = '#ffc65c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, f.top); g.lineTo(x, f.bot + 4); g.stroke();
  g.fillStyle = '#ffc65c'; g.beginPath(); g.arc(x, f.dy(m.distKm), 3.5, 0, TAU); g.fill();
}
