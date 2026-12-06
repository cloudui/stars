// The active Sun, drawn. In the sky's renderer: a sheet behind the Sun for everything off its edge (the corona,
// the thin glow in ultraviolet, the red rim), the ball itself painted by one shader in whichever light is chosen,
// and one pool of soft points for the things that stand above the surface (loops, prominences, field lines,
// an eruption). On the 2D canvas over it: the ruler, Earth for scale, and the two charts.
//
// Nothing writes or reads depth. Whether a point is behind the ball, or in front of it, is worked out from the
// camera's line to it, which also lets a prominence show only where it stands against the sky.

import * as THREE from 'three';
import { MAX_REGIONS, MAX_HOLES, EARTH_R, R_KM, CYCLE, T_MAX, CYCLES, RECORD, clamp, lerp, onBall, sunspotNumber, polarField, groupsBetween, recordAt, fmtKm } from './model.js';

export const DIST = 40; // the camera stands this far off, in solar radii: far enough that the view is nearly flat
export const VIEW_IDS = ['visible', 'ha', 'euv', 'mag', 'corona'];
const MAX_FIL = 16, TAU = Math.PI * 2;

const COMMON = /* glsl */ `
precision highp float;
uniform int uView, uN, uFilN;
uniform float uFade, uTime, uPole, uHoleEdge, uBelt;
uniform vec4 uRegA[${MAX_REGIONS}], uRegB[${MAX_REGIONS}], uRegC[${MAX_REGIONS}];
uniform vec4 uFilA[${MAX_FIL}], uFilB[${MAX_FIL}], uHole[${MAX_HOLES}], uFlare;
float hash(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

// ---------- the ball ----------

const BALL_FRAG = /* glsl */ `
${COMMON}
uniform float uCell; // how many screen pixels one grain covers
varying vec3 vP;
vec3 hash3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
// Distance from the nearest cell wall: 0 in the lanes between grains, larger toward a grain's middle.
float cells(vec3 p){
  vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g = vec3(float(x),float(y),float(z)), r = g + hash3(i+g) - f; float d = dot(r,r);
    if(d < d1){ d2 = d1; d1 = d; } else if(d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
// One spot: x = how deep in the umbra (0..1), y = in the penumbra, z = the stripes of the penumbra.
vec3 spot(vec3 n, vec4 s, float seed, float ragged){
  if(s.w <= 0.0) return vec3(0.);
  vec3 v = n - s.xyz; float d = length(v);
  if(d > s.w*1.6) return vec3(0.);
  vec3 e1 = normalize(cross(s.xyz, vec3(0.,1.,0.01))), e2 = cross(s.xyz, e1);
  float ang = atan(dot(v,e1), dot(v,e2));
  float wob = noise(vec3(cos(ang), sin(ang), 0.)*2.2 + seed*37.) - .5;
  float rr = d/(s.w*(1. + ragged*wob));
  float um = 1. - smoothstep(.36, .46, rr), pen = 1. - smoothstep(.9, 1.02, rr);
  float stripe = noise(vec3(ang*26., rr*3., seed*11.));
  return vec3(um, pen, stripe);
}
void main(){
  vec3 n = normalize(vP);
  float mu = clamp(dot(n, normalize(cameraPosition - vP)), 0., 1.);
  // What the magnetic regions do here: dark, how close to a region's middle, and which way the field points.
  float um = 0., pen = 0., stripe = 0., near = 0., wide = 0., pol = 0.;
  for(int i=0;i<${MAX_REGIONS};i++){
    if(i >= uN) break;
    vec4 a = uRegA[i], b = uRegB[i], c = uRegC[i];
    vec3 mid = normalize(a.xyz + b.xyz); float dm = length(n - mid);
    if(dm > c.w*5.) continue;
    vec3 s1 = spot(n, a, c.z, .22), s2 = spot(n, b, c.z + .37, .5);
    um = max(um, max(s1.x, s2.x)); float p = max(s1.y, s2.y); if(p > pen){ pen = p; stripe = p == s1.y ? s1.z : s2.z; }
    near += c.y * exp(-dm*dm/(c.w*c.w*2.6));
    wide += c.y * exp(-dm*dm/(c.w*c.w*9.));
    float da = length(n - a.xyz), db = length(n - b.xyz);
    pol += c.x * c.y * (exp(-da*da/(a.w*a.w*1.7+1e-6)) - .8*exp(-db*db/(b.w*b.w*3.2+1e-6)));
  }
  // Coronal holes: one at each pole while the polar field is strong, and smaller ones lower down.
  float edge = abs(n.y) + .08*(fbm(n*4.5) - .5);
  float hole = smoothstep(uHoleEdge - .03, uHoleEdge + .05, edge) * smoothstep(.2, .6, abs(uPole));
  for(int i=0;i<${MAX_HOLES};i++){
    vec4 h = uHole[i]; if(h.w <= 0.) continue;
    float d = length(n - h.xyz) * (1. + .5*(fbm(n*6. + float(i)*3.) - .5));
    hole = max(hole, 1. - smoothstep(h.w*.75, h.w, d));
  }
  // Filaments: dark threads of cooler gas lying along the lines between outward and inward field.
  float fil = 0.;
  for(int i=0;i<${MAX_FIL};i++){
    if(i >= uFilN) break;
    vec4 a = uFilA[i], b = uFilB[i]; if(b.w <= 0.) continue;
    vec3 v = n - a.xyz; float along = dot(v, b.xyz), across = dot(v, cross(a.xyz, b.xyz));
    if(abs(along) > a.w*1.1 || abs(across) > a.w) continue;
    across += a.w*.16*sin(along/a.w*4. + float(i)*1.7) + a.w*.1*(noise(n*60.) - .5);
    float wd = a.w*.045*(1. + .6*noise(n*90. + 5.));
    fil = max(fil, b.w * exp(-across*across/(wd*wd)) * smoothstep(a.w, a.w*.75, abs(along)) * (.55 + .6*noise(n*130.)));
  }
  float flash = uFlare.w * exp(-dot(n - uFlare.xyz, n - uFlare.xyz)/.0022);

  vec3 col;
  if(uView == 0){
    // Ordinary light. The Sun is white; its edge is dimmer and warmer because there you see only its higher, cooler gas.
    float ld = 1. - .6*(1. - mu);
    col = vec3(1., .985, .955) * vec3(ld, pow(ld, 1.15), pow(ld, 1.42));
    float gv = smoothstep(1.6, 5., uCell);
    if(gv > 0.){
      float g = cells(n*700.), inSpot = max(um, pen*.8);
      col *= 1. + gv*(1. - inSpot)*(.26*smoothstep(0., .34, g) - .17);
    }
    col *= 1. + .035*(fbm(n*26.) - .5);
    col *= mix(1., .62 + .3*stripe, pen*(1. - um));
    col = mix(col, col*vec3(.2, .15, .11)*(.8 + .5*stripe), um);
    // Faculae: bright specks around the groups, seen best toward the edge.
    float fac = clamp(wide - near*.3, 0., 1.) * smoothstep(.5, .68, fbm(n*120.)) * pow(1. - mu, 1.2);
    col += vec3(.5, .47, .4)*fac*(1. - pen);
    col += vec3(1.)*flash*.5;
  } else if(uView == 1){
    // The red light of hydrogen: the chromosphere, combed into fibers.
    float m = fbm(n*13.), fine = noise(n*vec3(190., 70., 190.) + m*6.);
    col = vec3(1., .17, .07) * (.36 + .34*m + .2*fine) * (.6 + .4*mu);
    float pl = clamp(near*1.3 + wide*.35, 0., 1.4) * (.2 + 1.5*fbm(n*75.));
    col += vec3(1., .42, .2)*pl*.8;
    col *= 1. - .8*max(um, pen*.5);
    col *= 1. - .82*fil;
    col += vec3(1., .8, .7)*flash*2.;
  } else if(uView == 2){
    // Extreme ultraviolet: only the million-degree gas of the corona shines. Thin gas adds up along the line of
    // sight, so the edge is brighter, not dimmer.
    float moss = fbm(n*8. + uTime*.004), fine = fbm(n*46.);
    float I = .07 + .22*moss*moss*1.8 + .07*fine;
    I *= 1. + 1.1*pow(1. - mu, 3.);
    I *= 1. - .86*hole;
    I += (min(near, 1.)*1.1 + wide*.3) * (.4 + 1.2*fbm(n*64.));
    I *= 1. - .5*fil;
    I += flash*5.;
    col = vec3(1., .74, .26)*I + vec3(.9, .9, .8)*max(I - .9, 0.)*.9;
  } else if(uView == 3){
    // The magnetic map: white where the field points out, black where it points in.
    float g = .5;
    g += .3*(fbm(n*110.) - fbm(n*110. + 31.)) * (.5 + wide*2.);
    g += .2*uPole*(n.y > 0. ? 1. : -1.)*smoothstep(.72, .95, abs(n.y))*(.1 + 1.8*fbm(n*70.));
    g += .75*clamp(pol, -1., 1.)*(.6 + .8*fbm(n*80.));
    col = vec3(clamp(g, 0., 1.)) * (.72 + .28*mu);
  } else {
    // Covered, as in an eclipse.
    col = vec3(0.004, 0.004, 0.006);
  }
  gl_FragColor = vec4(col*uFade, 1.);
}`;

// ---------- off the edge ----------

const HALO_FRAG = /* glsl */ `
${COMMON}
uniform vec3 uRight, uUp, uFwd;
uniform vec4 uCme; // where the thrown-off bubble's middle is on this sheet, its radius, and its strength
varying vec2 vQ;
void main(){
  float r = length(vQ);
  if(r < .97){ gl_FragColor = vec4(0.); return; }
  vec3 d = normalize(vQ.x*uRight + vQ.y*uUp);
  float lat = asin(clamp(d.y, -1., 1.)), h = max(r - 1., 0.), limb = smoothstep(.985, 1.004, r);
  // Magnetic regions standing at this part of the edge.
  float reg = 0.;
  for(int i=0;i<${MAX_REGIONS};i++){
    if(i >= uN) break;
    vec4 a = uRegA[i], c = uRegC[i];
    float side = 1. - abs(dot(a.xyz, uFwd));           // 1 when the region is right on the edge
    reg += c.y * c.w * 14. * smoothstep(.5, .95, side) * exp(-(1. - dot(d, normalize(a.xyz - uFwd*dot(a.xyz, uFwd))))/.02);
  }
  vec3 col = vec3(0.);
  if(uView == 4){
    // The corona in white light. Closed field near the equator narrows into streamers; open field at the poles
    // shows as fine straight rays. How far the streamers reach from the equator is set by the cycle.
    float belt = exp(-pow(abs(lat)/uBelt, 2.4));
    float w = noise(d*2.6 + 11.), str = pow(w, 1.2 + 1.6*log(r));
    float fine = .75 + .5*noise(d*30. + r*.6);
    float quiet = 1. - smoothstep(.5, 1.3, uBelt);   // 1 at minimum
    float I = 1.6*pow(r, -7.)*(1. - .45*quiet*(1. - belt)) + belt*(.3 + 2.6*str + 1.2*quiet)*pow(r, -2.3 + .35*quiet)*1.1*fine;
    I += (1. - belt)*smoothstep(.2, .7, abs(uPole))*pow(noise(d*38.), 2.2)*pow(r, -4.2)*1.3;
    I += reg*pow(r, -2.2)*.9*fine;
    col = vec3(.93, .96, 1.)*I*limb;
  } else if(uView == 2){
    float hole = smoothstep(uHoleEdge - .05, uHoleEdge + .05, abs(d.y))*smoothstep(.2, .6, abs(uPole));
    float I = (.34*(1. - .75*hole)*(.6 + .8*noise(d*5.)) + reg*.55)*exp(-h/.11) + .1*exp(-h/.5)*(1. - .6*hole);
    col = vec3(1., .74, .26)*I*limb;
  } else if(uView == 1){
    // The chromosphere seen edge-on: a thin red rim, ragged with jets of gas (spicules).
    float jag = .0035*(.4 + 1.2*noise(d*220. + uTime*.05));
    col = vec3(1., .2, .1)*.9*exp(-h/jag)*limb;
  }
  if(uCme.w > 0. && uView != 3 && uView != 0){
    // A mass ejection: a bright front of piled-up gas, a dark hollow behind it, and a core of what was the prominence.
    vec2 q = vQ - uCme.xy, u = length(uCme.xy) > .05 ? normalize(uCme.xy) : vec2(0., 1.);
    float a = dot(q, u), b = q.x*u.y - q.y*u.x, R = uCme.z;
    float rr = length(vec2(a, b*1.12))/R, ang = atan(b, a);
    float tex = fbm(vec3(ang*3., rr*4., R*.7 + 3.));
    float front = exp(-pow((rr - .9)/.11, 2.)) * smoothstep(-.75, .1, a/R) * (.45 + 1.1*tex);
    float body = (1. - smoothstep(.2, .95, rr)) * .16 * (.5 + tex);
    vec2 cq = vec2(a + .3*R, b)/(.34*R); float clump = fbm(vec3(cq*2.2, R));
    float core = exp(-dot(cq, cq)) * (.3 + 1.6*clump*clump);
    vec3 tint = uView == 4 ? vec3(.93, .96, 1.) : uView == 2 ? vec3(1., .74, .26) : vec3(1., .3, .2);
    vec3 coreTint = uView == 4 ? vec3(1., .5, .6) : tint;
    col += (tint*(front + body) + coreTint*core*.9) * uCme.w * limb;
  }
  gl_FragColor = vec4(col*uFade, 1.);
}`;

// ---------- things above the surface ----------

const DOT_VERT = /* glsl */ `
attribute vec3 color; attribute float aSize, aKind;
uniform float uScale;
varying vec3 vCol;
void main(){
  vec3 ro = cameraPosition, rd = normalize(position - ro);
  float b = dot(-ro, rd), d2 = dot(ro, ro) - b*b, t = length(position - ro);
  float a = 1.;
  if(d2 < 1.){
    // The line of sight to this point crosses the ball: is the point behind it, or in front?
    if(t > b - sqrt(1. - d2)) a = 0.;
    else if(aKind > 1.5) a = .22;                    // a far field line crossing in front of the disk: only a trace
    else if(aKind > .5) a = 0.;                      // a prominence in front of the disk does not glow against it
  } else if(aKind > .5 && aKind < 1.5) a *= smoothstep(1., 1.003, d2);
  vCol = color*a;
  gl_PointSize = clamp(aSize*uScale, 1.6, 90.);
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.);
}`;
const DOT_FRAG = /* glsl */ `
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - .5)*2., f = smoothstep(1., 0., d); f *= f;
  gl_FragColor = vec4(vCol*f, 1.);
}`;

const POOL = 30000;
function rnd(seed) { let s = Math.floor(seed * 4294967296) >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export function buildSun(scene) {
  const U = {
    uView: { value: 0 }, uN: { value: 0 }, uFilN: { value: 0 }, uFade: { value: 1 }, uTime: { value: 0 }, uPole: { value: 1 },
    uHoleEdge: { value: 0.85 }, uBelt: { value: 0.4 }, uCell: { value: 0 },
    uRegA: { value: Array.from({ length: MAX_REGIONS }, () => new THREE.Vector4()) },
    uRegB: { value: Array.from({ length: MAX_REGIONS }, () => new THREE.Vector4()) },
    uRegC: { value: Array.from({ length: MAX_REGIONS }, () => new THREE.Vector4()) },
    uFilA: { value: Array.from({ length: MAX_FIL }, () => new THREE.Vector4()) },
    uFilB: { value: Array.from({ length: MAX_FIL }, () => new THREE.Vector4()) },
    uHole: { value: Array.from({ length: MAX_HOLES }, () => new THREE.Vector4()) },
    uFlare: { value: new THREE.Vector4() }, uCme: { value: new THREE.Vector4() },
    uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uFwd: { value: new THREE.Vector3(0, 0, 1) },
  };
  const flat = { depthTest: false, depthWrite: false };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, ...flat, transparent: true, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `varying vec2 vQ; void main(){ vQ = position.xy*9.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*9., 1.); }`,
    fragmentShader: HALO_FRAG,
  }));
  halo.renderOrder = 1; halo.frustumCulled = false;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: U, ...flat,
    vertexShader: /* glsl */ `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
    fragmentShader: BALL_FRAG,
  }));
  ball.renderOrder = 2;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(POOL * 3), col = new Float32Array(POOL * 3), size = new Float32Array(POOL), kind = new Float32Array(POOL);
  for (const [name, arr, n] of [['position', pos, 3], ['color', col, 3], ['aSize', size, 1], ['aKind', kind, 1]]) {
    const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a);
  }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const dotU = { uScale: { value: 100 } };
  const dots = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: dotU, ...flat, transparent: true, blending: THREE.AdditiveBlending, vertexShader: DOT_VERT, fragmentShader: DOT_FRAG }));
  dots.renderOrder = 3; dots.frustumCulled = false;
  scene.add(halo, ball, dots);

  let count = 0;
  function put(p, c, a, s, k = 0) {
    if (count >= POOL || a <= 0.003) return;
    pos[count * 3] = p.x; pos[count * 3 + 1] = p.y; pos[count * 3 + 2] = p.z;
    col[count * 3] = c[0] * a; col[count * 3 + 1] = c[1] * a; col[count * 3 + 2] = c[2] * a;
    size[count] = s; kind[count] = k; count++;
  }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  /** An arch from a to b, rising `h`, leaning `lean` radians out of upright. */
  function arch(a, b, h, lean, n, c, alpha, sz, bright = 0, kind = 0) {
    const mid = tmp.copy(a).add(b).normalize().clone(), side = tmp2.copy(b).sub(a).cross(mid).normalize().clone();
    const up = mid.multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean));
    for (let i = 0; i <= n; i++) {
      const s = i / n, e = Math.sin(Math.PI * s) ** 0.75;
      const p = new THREE.Vector3().copy(a).lerp(b, s).normalize().addScaledVector(up, e * h);
      // Brightest at the feet, where the gas is densest.
      put(p, c, alpha * (1 - (0.55 - bright) * e), sz, kind);
    }
  }

  const GOLD = [1, 0.76, 0.3], HOT = [1, 0.95, 0.85], RED = [1, 0.3, 0.26], PINK = [1, 0.42, 0.55], OUT = [1, 0.9, 0.7], IN = [0.6, 0.76, 1], LINE = [0.8, 0.86, 1];
  let key = '';
  /**
   * sun: the model's state. v: { view, fade, spin (degrees), pxPerR (device pixels), time, camera, feature,
   * flare: { pos: [x,y,z] before spin, sec, erupts, lead: [..], follow: [..] } | null }.
   */
  function update(sun, v) {
    const vi = VIEW_IDS.indexOf(v.view), at = (lat, lon) => V(onBall(lat, lon + v.spin));
    U.uView.value = vi; U.uFade.value = v.fade; U.uTime.value = v.time;
    U.uPole.value = sun.pole; U.uHoleEdge.value = Math.cos(sun.holeEdge * Math.PI / 180); U.uBelt.value = sun.belt * Math.PI / 180;
    U.uCell.value = v.pxPerR / 700;
    const e = v.camera.matrixWorld.elements;
    U.uRight.value.set(e[0], e[1], e[2]); U.uUp.value.set(e[4], e[5], e[6]); U.uFwd.value.set(e[8], e[9], e[10]);
    halo.quaternion.copy(v.camera.quaternion);
    dotU.uScale.value = v.pxPerR;

    // The groups of spots: a leading spot and a following one, either side of the group's middle.
    // Zoomed in, only what is near the middle of the view can show, and the ball's shader works through every
    // group for every pixel: leave out the ones that are out of sight (it halves the frame time at 2560x1600).
    let near = () => true;
    {
      const cam = v.camera, ro = cam.position, b = ro.dot(U.uFwd.value), d2 = ro.lengthSq() - b * b;
      const half = Math.tan(cam.fov * Math.PI / 360) * DIST * Math.hypot(1, cam.aspect);
      if (d2 < 1 && half < 0.6) {
        const mid = ro.clone().addScaledVector(U.uFwd.value, -(b - Math.sqrt(1 - d2)));
        // Looking at the surface at a slant, the view takes in more of it.
        const reach = half / Math.max(0.25, mid.dot(U.uFwd.value)) * 1.3 + 0.05;
        near = (c, r) => c.angleTo(mid) < reach + r * 1.6;
      }
    }
    const R = sun.regions.filter((g) => near(at(g.lat, g.lon), g.r)), groups = [];
    U.uN.value = R.length;
    R.forEach((g, i) => {
      const c = at(g.lat, g.lon), east = new THREE.Vector3(0, 1, 0).cross(c).normalize(), north = new THREE.Vector3().copy(c).cross(east);
      const tl = g.tilt * Math.PI / 180;
      // The leader is the one ahead in the direction the Sun turns, and a little nearer the equator.
      const axis = east.clone().multiplyScalar(Math.cos(tl)).addScaledVector(north, -Math.sin(tl));
      const grow = Math.sqrt(g.env), lead = c.clone().addScaledVector(axis, g.r * 0.55).normalize(), follow = c.clone().addScaledVector(axis, -g.r * 0.6).normalize();
      U.uRegA.value[i].set(lead.x, lead.y, lead.z, g.r * 0.5 * grow);
      U.uRegB.value[i].set(follow.x, follow.y, follow.z, g.r * 0.36 * grow * (g.age > 0.6 ? 1 - (g.age - 0.6) * 1.6 : 1)); // the follower breaks up first
      U.uRegC.value[i].set(g.lead, g.env, g.seed, g.r);
      groups.push({ g, c, lead, follow, axis, cross: new THREE.Vector3().copy(c).cross(axis).normalize() });
    });
    // Filaments: the quiet Sun's, and one through the middle of each of the larger groups.
    const fils = [];
    for (const f of sun.filaments) {
      if (f.env <= 0.01 || !near(at(f.lat, f.lon), f.len)) continue;
      const c = at(f.lat, f.lon), east = new THREE.Vector3(0, 1, 0).cross(c).normalize(), north = new THREE.Vector3().copy(c).cross(east), a = f.turn * Math.PI / 180;
      fils.push({ c, tan: east.multiplyScalar(Math.cos(a)).addScaledVector(north, Math.sin(a)), len: f.len, height: f.height, env: f.env, seed: f.seed });
    }
    for (const G of groups) {
      if (fils.length >= MAX_FIL) break;
      if (G.g.seed > 0.35 && G.g.r > 0.03) fils.push({ c: G.c, tan: G.cross, len: G.g.r * 1.5, height: 0.02 + G.g.r * 0.5, env: G.g.env * 0.9, seed: G.g.seed });
    }
    U.uFilN.value = fils.length;
    fils.forEach((f, i) => { U.uFilA.value[i].set(f.c.x, f.c.y, f.c.z, f.len); U.uFilB.value[i].set(f.tan.x, f.tan.y, f.tan.z, f.env); });
    sun.holes.forEach((h, i) => { const c = at(h.lat, h.lon); U.uHole.value[i].set(c.x, c.y, c.z, h.r * h.env); });

    const F = v.flare, fp = F ? V(F.pos).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.spin * Math.PI / 180) : null;
    const flash = F ? (F.sec < 0.35 ? F.sec / 0.35 : Math.exp(-(F.sec - 0.35) / 1.6)) * F.power : 0;
    if (F) U.uFlare.value.set(fp.x, fp.y, fp.z, flash); else U.uFlare.value.w = 0;
    U.uCme.value.w = 0;
    if (F && F.erupts && F.sec > 3) {
      // The bubble: slow at first, then faster, growing as it goes.
      const s = F.sec - 3, out = 0.06 + 0.5 * s + 0.07 * s * s, mid = fp.clone().multiplyScalar(1 + out);
      U.uCme.value.set(mid.dot(U.uRight.value), mid.dot(U.uUp.value), 0.1 + 0.5 * out, clamp(s * 1.5) * clamp(1.5 - out / 6) * 1.3 / (1 + out * 0.5));
    }

    // The points need redoing only when something they depend on has changed.
    const k = `${R.length}:${R.reduce((x, g) => x + g.seed, 0).toFixed(3)}|${v.view}|${sun.t.toFixed(4)}|${sun.P}|${v.spin.toFixed(3)}|${v.feature}|${F ? F.sec.toFixed(3) : ''}|${v.fade.toFixed(2)}|${v.view === 'ha' || v.view === 'corona' ? `${e[8].toFixed(2)},${e[9].toFixed(2)}` : ''}`;
    if (k === key) return;
    key = k; count = 0;
    const fade = v.fade;

    if (v.view === 'euv' || v.view === 'mag') {
      const euv = v.view === 'euv';
      for (const G of groups) {
        const r = rnd(G.g.seed), n = 3 + Math.round(clamp(G.g.r / 0.011, 1, 8)), sep = G.lead.distanceTo(G.follow);
        for (let j = 0; j < n; j++) {
          const a = G.lead.clone().addScaledVector(G.axis, (r() - 0.5) * G.g.r * 0.5).addScaledVector(G.cross, (r() - 0.5) * G.g.r * 0.9).normalize();
          const b = G.follow.clone().addScaledVector(G.axis, (r() - 0.5) * G.g.r * 0.6).addScaledVector(G.cross, (r() - 0.5) * G.g.r * 1.1).normalize();
          const h = sep * (0.3 + 0.85 * r()) * (j % 5 === 4 ? 1.7 : 1) * Math.sqrt(G.g.env), lean = (r() - 0.5) * 1.1;
          if (euv) arch(a, b, h, lean, 36, GOLD, fade * G.g.env * (0.22 + 0.4 * r()), 0.009 + G.g.r * 0.16);
          else if (j % 2 === 0) arch(a, b, h * 1.25, lean, 36, LINE, fade * G.g.env * 0.22, 0.007 + G.g.r * 0.07, 0.4);
        }
      }
    }
    if (v.view === 'ha' || v.view === 'corona') {
      const c = v.view === 'ha' ? RED : PINK, strength = v.view === 'ha' ? 0.5 : 0.34;
      for (const f of fils) {
        // Only those near the edge can show: one in front of the disk is a dark filament, drawn by the ball.
        if (Math.abs(f.c.dot(U.uFwd.value)) > 0.6) continue;
        // A row of arches between a few feet, like a viaduct, each made of several threads at different heights.
        const r = rnd(f.seed), legs = 2 + Math.floor(r() * 3), feet = [];
        for (let i = 0; i <= legs; i++) feet.push(f.c.clone().addScaledVector(f.tan, ((i + (i && i < legs ? (r() - 0.5) * 0.5 : 0)) / legs * 2 - 1) * f.len).normalize());
        for (let i = 0; i < legs; i++) {
          const span = feet[i].distanceTo(feet[i + 1]), top = Math.min(f.height * f.env * (0.6 + 0.6 * r()), span * 0.9);
          for (let j = 0; j < 10; j++) {
            const hgt = top * (0.2 + 0.8 * (j + r()) / 10);
            arch(feet[i], feet[i + 1], hgt, (r() - 0.5) * 0.5, 70, c, fade * strength * f.env * (0.35 + 0.5 * r()), 0.011 + f.height * 0.16, 0.35, 1);
          }
        }
      }
    }
    // Field that opens into space: over the poles while the polar field is strong.
    if (v.view === 'mag' || (v.view === 'euv' && v.feature === 'holes') || (v.view === 'corona' && v.feature === 'holes')) {
      const open = clamp((Math.abs(sun.pole) - 0.2) / 0.6);
      if (open > 0) {
        for (const hemi of [1, -1]) {
          const c = sun.pole * hemi > 0 ? OUT : IN;
          // Lines leave the polar hole and fan out until, far from the Sun, they fill the whole hemisphere.
          for (let ring = 0; ring < 3; ring++) {
            const frac = [0.3, 0.62, 0.95][ring], nl = [5, 9, 12][ring];
            for (let j = 0; j < nl; j++) {
              for (let i = 0; i <= 110; i++) {
                const s = i / 110, colat = frac * (sun.holeEdge + (82 - sun.holeEdge) * (1 - Math.exp(-s * 2.4)));
                put(at(hemi * (90 - colat), j * 360 / nl + ring * 17 - v.spin).multiplyScalar(1 + 2.8 * s), c, fade * open * 0.2 * (1 - s * 0.75), 0.014 + 0.04 * s, 2);
              }
            }
          }
        }
        // And the closed field between them: big arches across the equator, the feet of the streamers.
        if (v.view === 'mag') {
          for (let j = 0; j < 8; j++) {
            for (const [reach, feet] of [[0.5, 30], [1.15, 44]]) {
              for (let i = 0; i <= 90; i++) {
                const s = i / 90, lat = feet * Math.cos(Math.PI * s);
                put(at(lat, j * 45 + 9 - v.spin).multiplyScalar(1 + reach * Math.sin(Math.PI * s) ** 1.4), LINE, fade * open * 0.13, 0.03, 2);
              }
            }
          }
        }
      }
    }
    if (F && v.view !== 'mag') {
      const c = v.view === 'euv' ? GOLD : v.view === 'ha' ? RED : HOT, lead = V(F.lead).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.spin * Math.PI / 180), follow = V(F.follow).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.spin * Math.PI / 180);
      const cross = new THREE.Vector3().copy(fp).cross(new THREE.Vector3().copy(lead).sub(follow)).normalize(), sep = lead.distanceTo(follow);
      if (v.view !== 'corona') put(fp.clone().multiplyScalar(1.004), HOT, fade * flash * 0.9, 0.05 + 0.1 * flash);
      // The row of loops that forms afterward, growing taller as it cools.
      if (v.view === 'euv' && F.sec > 0.6) {
        const grown = clamp((F.sec - 0.6) / 5), glow = Math.exp(-Math.max(0, F.sec - 4) / 5);
        for (let j = 0; j < 9; j++) {
          const o = (j / 8 - 0.5) * sep * 1.3;
          arch(fp.clone().lerp(lead, 0.45).addScaledVector(cross, o).normalize(), fp.clone().lerp(follow, 0.45).addScaledVector(cross, o).normalize(), sep * (0.18 + 0.3 * grown), 0, 22, mixc(HOT, GOLD, grown), fade * glow * 0.75, 0.007 + sep * 0.05, 0.5);
        }
      }
    }
    geo.setDrawRange(0, count);
    for (const name of ['position', 'color', 'aSize', 'aKind']) geo.attributes[name].needsUpdate = true;
  }
  return { update, uniforms: U, get count() { return count; } };
}
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------- over the picture: ruler, Earth, the poles ----------

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
export function drawOverlay(g, v) {
  const { box, W, pxPerR, project } = v;
  g.save();
  // Zoomed in, the Sun fills the window and would glare through the panels: outside the free space it is faded
  // down to the sky's dark.
  const shade = v.shade;
  if (shade > 0.01) {
    const D = (a) => `rgba(3,4,10,${a * shade})`, m = 46, w = v.Wpx, h = v.Hpx;
    const side = (x0, x1, a0, a1) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, D(a0)); gr.addColorStop(1, D(a1)); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); };
    if (box.x0 > m) { g.fillStyle = D(0.9); g.fillRect(0, 0, box.x0 - m, h); side(box.x0 - m, box.x0 + m, 0.9, 0); }
    if (box.x1 < w - m) { g.fillStyle = D(0.9); g.fillRect(box.x1 + m, 0, w - box.x1 - m, h); side(box.x1 + m, box.x1 - m, 0.9, 0); }
    const gr = g.createLinearGradient(0, box.bottom + 70, 0, box.bottom + 10); gr.addColorStop(0, D(0.9)); gr.addColorStop(1, D(0));
    g.fillStyle = gr; g.fillRect(box.x0 - m, box.bottom + 10, box.x1 - box.x0 + 2 * m, 60); g.fillStyle = D(0.9); g.fillRect(box.x0 - m, box.bottom + 70, box.x1 - box.x0 + 2 * m, h);
    // On a phone the title sits over the picture, so the top is darkened down to where the free space starts.
    const t0 = v.solidTop || 0, t1 = t0 + 70, gt = g.createLinearGradient(0, t0, 0, t1); gt.addColorStop(0, D(v.solidTop ? 0.9 : 0.75)); gt.addColorStop(1, D(0));
    g.fillStyle = gt; g.fillRect(box.x0 - m, t0, box.x1 - box.x0 + 2 * m, 70);
    if (t0) { g.fillStyle = D(0.9); g.fillRect(0, 0, w, t0); }
  }
  g.font = `12px ${FONT}`; g.textBaseline = 'middle';
  // The ruler: a round number of kilometers, about a fifth of the view.
  const want = W * R_KM * 0.2, p10 = 10 ** Math.floor(Math.log10(want)), step = [1, 2, 5, 10].map((m) => m * p10).reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
  const len = step / R_KM * pxPerR, x = box.x0 + 18, y = box.bottom - 4;
  // A dark plate behind each label: in ordinary light the surface under it is white.
  const plate = (px, py, pw, ph) => { g.fillStyle = 'rgba(3,4,10,0.6)'; g.beginPath(); g.roundRect(px, py, pw, ph, 7); g.fill(); };
  plate(x - 8, y - 13, len + 24 + g.measureText(fmtKm(step)).width, 22);
  g.strokeStyle = 'rgba(239,232,216,0.7)'; g.fillStyle = 'rgba(239,232,216,0.8)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y); g.lineTo(x + len, y); g.lineTo(x + len, y - 4); g.stroke();
  g.fillText(fmtKm(step), x + len + 8, y - 1);
  // Earth, at the same scale, once it would be more than a speck.
  const er = EARTH_R * pxPerR;
  if (er > 2.5) {
    const ex = x + Math.max(er, 6), ey = y - 22 - er;
    g.beginPath(); g.arc(ex, ey, er, 0, TAU);
    // Filled while small; only an outline once it would cover what is being looked at.
    g.fillStyle = `rgba(90,140,220,${clamp(0.55 - er / 80, 0, 0.55)})`; g.fill(); g.strokeStyle = 'rgba(120,170,255,0.95)'; g.lineWidth = er > 30 ? 2 : 1; g.stroke();
    const label = 'Earth, to the same scale';
    if (er <= 30) plate(ex + er + 2, ey - 10, g.measureText(label).width + 12, 20);
    g.fillStyle = er > 30 ? 'rgba(30,60,120,0.95)' : 'rgba(239,232,216,0.8)';
    if (er > 30) { g.textAlign = 'center'; g.font = `600 13px ${FONT}`; g.fillText(label, ex, ey); g.textAlign = 'left'; g.font = `12px ${FONT}`; } else g.fillText(label, ex + er + 8, ey);
  }
  // The poles, when the whole Sun is in view.
  if (W > 1.6 && W < 7) {
    g.fillStyle = 'rgba(239,232,216,0.55)'; g.textAlign = 'center';
    for (const [name, yy] of [['N', 1.045], ['S', -1.045]]) { const p = project(0, yy, 0); if (p && p.front) g.fillText(name, p.x, p.y); }
  }
  g.restore();
}

// ---------- the cycle's chart ----------

const GOLDC = '#ffc65c', BLUEC = '#8db4ff';
let butter = null, butterKey = '';
/** The frame of the chart, in CSS pixels. */
export function chartFrame(w, h) {
  const x0 = 30, x1 = w - 8;
  return { x0, x1, bTop: 22, bBot: h * 0.46, nTop: h * 0.57, nBot: h - 52, pMid: h - 22, tx: (t) => x0 + (x1 - x0) * t / T_MAX, tAt: (x) => clamp((x - x0) / (x1 - x0)) * T_MAX };
}
export function drawChart(g, w, h, P, t, dpr) {
  const f = chartFrame(w, h);
  g.clearRect(0, 0, w, h);
  g.font = `11px ${FONT}`; g.textBaseline = 'middle';
  // The butterflies change only with the cycle's strength, so they are drawn once and kept.
  const k = `${Math.round(w)}x${Math.round(h)}x${dpr}:${Math.round(P)}`;
  if (k !== butterKey) {
    butterKey = k;
    butter = butter || document.createElement('canvas');
    butter.width = Math.round(w * dpr); butter.height = Math.round(h * dpr);
    const b = butter.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ly = (lat) => lerp(f.bBot, f.bTop, (lat + 45) / 90);
    b.strokeStyle = 'rgba(190,205,240,0.16)'; b.lineWidth = 1;
    for (const lat of [-30, 0, 30]) { b.beginPath(); b.moveTo(f.x0, ly(lat)); b.lineTo(f.x1, ly(lat)); b.stroke(); }
    for (const grp of groupsBetween(0, T_MAX, P)) {
      // Colored by the leading spot's polarity: the two hemispheres are opposite, and both swap each cycle.
      b.fillStyle = grp.lead > 0 ? 'rgba(255,198,92,0.6)' : 'rgba(141,180,255,0.6)';
      const r = clamp(Math.sqrt(grp.area) / 16, 0.6, 2.6);
      b.beginPath(); b.arc(f.tx(grp.born), ly(grp.lat), r, 0, TAU); b.fill();
    }
    // The sunspot number.
    const top = Math.max(60, P * 1.12), ny = (R) => lerp(f.nBot, f.nTop, R / top);
    b.beginPath(); b.moveTo(f.x0, f.nBot);
    for (let i = 0; i <= 220; i++) { const tt = i / 220 * T_MAX; b.lineTo(f.tx(tt), ny(sunspotNumber(tt, P))); }
    b.lineTo(f.x1, f.nBot); b.closePath();
    b.fillStyle = 'rgba(239,232,216,0.16)'; b.fill(); b.strokeStyle = 'rgba(239,232,216,0.75)'; b.stroke();
    // The north pole's field: gold while it points out, blue while it points in.
    for (let i = 0; i < 220; i++) {
      const tt = (i + 0.5) / 220 * T_MAX, p = polarField(tt, P);
      b.fillStyle = p > 0 ? GOLDC : BLUEC; b.globalAlpha = 0.25 + 0.6 * Math.abs(p);
      b.fillRect(f.tx(i / 220 * T_MAX), f.pMid - 3 * Math.abs(p) - 1, (f.x1 - f.x0) / 220 + 0.5, 6 * Math.abs(p) + 2);
    }
    b.globalAlpha = 1;
    b.font = `11px ${FONT}`; b.textBaseline = 'middle'; b.fillStyle = 'rgba(239,232,216,0.55)';
    b.textAlign = 'right';
    for (const lat of [-30, 0, 30]) b.fillText(`${Math.abs(lat)}°${lat > 0 ? 'N' : lat < 0 ? 'S' : ''}`, f.x0 - 5, ly(lat));
    b.fillText(String(Math.round(top / 1.12)), f.x0 - 5, ny(top / 1.12)); b.fillText('0', f.x0 - 5, f.nBot - 2);
    b.textAlign = 'left';
    b.fillText('where spots appear', f.x0 + 4, 8); b.fillText('sunspot number', f.x0 + 4, f.nTop - 9); b.fillText('north pole’s field: gold out, blue in', f.x0 + 4, f.pMid - 13);
    b.textAlign = 'center';
    for (const yr of [0, CYCLE, T_MAX]) b.fillText(yr === 0 ? '0' : `${yr} years`, clamp(f.tx(yr), f.x0 + 4, f.x1 - 22), h - 5);
  }
  g.drawImage(butter, 0, 0, w, h);
  const x = f.tx(t);
  g.strokeStyle = GOLDC; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x, f.bTop - 4); g.lineTo(x, f.pMid + 5); g.stroke();
}

/** The numbered cycles since 1755. */
export function recordFrame(w) { const x0 = 6, x1 = w - 6; return { x0, x1, yx: (y) => x0 + (x1 - x0) * (y - RECORD[0]) / (RECORD[1] - RECORD[0]), yAt: (x) => RECORD[0] + (RECORD[1] - RECORD[0]) * clamp((x - x0) / (x1 - x0)) }; }
export function drawRecord(g, w, h, cycle, year) {
  const f = recordFrame(w), base = h - 16, ny = (R) => base - (base - 6) * R / 300;
  g.clearRect(0, 0, w, h);
  g.font = `11px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  const c = CYCLES.find((x) => x.n === cycle), end = c ? (CYCLES.find((x) => x.n === cycle + 1)?.start ?? c.start + 11) : 0;
  for (const part of c ? ['all', 'one'] : ['all']) {
    const a = part === 'one' ? c.start : RECORD[0], b = part === 'one' ? end : RECORD[1];
    g.beginPath(); g.moveTo(f.yx(a), base);
    for (let y = a; y <= b; y += 0.25) g.lineTo(f.yx(y), ny(recordAt(y)));
    g.lineTo(f.yx(b), base); g.closePath();
    g.fillStyle = part === 'one' ? 'rgba(255,198,92,0.5)' : 'rgba(239,232,216,0.2)'; g.fill();
    if (part === 'all') { g.strokeStyle = 'rgba(239,232,216,0.6)'; g.lineWidth = 1; g.stroke(); }
  }
  g.fillStyle = 'rgba(239,232,216,0.55)';
  for (const y of [1800, 1850, 1900, 1950, 2000]) { g.fillRect(f.yx(y), base, 1, 3); g.fillText(String(y), f.yx(y), h - 5); }
  if (year) { g.strokeStyle = GOLDC; g.lineWidth = 1.5; g.beginPath(); g.moveTo(f.yx(year), 4); g.lineTo(f.yx(year), base); g.stroke(); }
}
