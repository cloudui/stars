import * as THREE from 'three';
import { SLOTS } from '../data/sun.js';
import { NOISE_GLSL } from './background.js';

// Pseudo-colour for interior temperature (log10 K -> colour). The interior
// really glows in X-rays; this scale just reads as "hotter toward the centre".
const RAMP = [
  [3.4, '#3d0705'], [4.3, '#8f150a'], [5.3, '#d8480b'], [6.2, '#ff8f1c'],
  [6.8, '#ffcd52'], [7.2, '#fff0bd'], [7.7, '#ffffff'], [8.3, '#cfe2ff'],
];
export const FUEL_COLORS = { H: '#7fe3ff', He: '#c9a2ff' };

export function rampCss(T) {
  const x = Math.log10(T);
  const c = new THREE.Color(RAMP[0][1]);
  for (let i = 0; i < RAMP.length - 1; i++) {
    const f = Math.min(1, Math.max(0, (x - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0])));
    c.lerp(new THREE.Color(RAMP[i + 1][1]), f);
  }
  return `#${c.getHexString()}`;
}

/** Approximate colour of a black body at T kelvin, as sRGB 0..1. */
export function blackbody(T) {
  const t = Math.min(40000, Math.max(1000, T)) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const c = (v) => Math.min(255, Math.max(0, v)) / 255;
  return [c(r), c(g), c(b)];
}
export function blackbodyCss(T) {
  const [r, g, b] = blackbody(T);
  return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
}

const VERT = /* glsl */ `
varying vec3 vPos; varying vec3 vN; varying vec3 vView;
void main(){
  vPos = position;
  vec4 mv = modelViewMatrix*vec4(position,1.);
  vN = normalMatrix*normal; vView = -mv.xyz;
  gl_Position = projectionMatrix*mv;
}`;

const FRAG = /* glsl */ `
varying vec3 vPos; varying vec3 vN; varying vec3 vView;
uniform float uTime, uHalf, uIsSphere, uInner, uScale, uLogTin, uLogTout, uBurn, uMode, uSurface, uDim, uSel;
uniform vec3 uBurnColor, uStarColor, uAccent;
uniform vec3 uRampC[8]; uniform float uRampT[8];
${NOISE_GLSL}
vec3 ramp(float x){
  vec3 c = uRampC[0];
  for(int i=0;i<7;i++){ c = mix(c, uRampC[i+1], clamp((x-uRampT[i])/(uRampT[i+1]-uRampT[i]),0.,1.)); }
  return c;
}
void main(){
  float r = length(vPos);
  bool sphere = uIsSphere > .5;
  if(sphere && abs(atan(vPos.z, vPos.x)) < uHalf) discard;
  float t = sphere ? 1. : clamp((r-uInner)/max(1.-uInner,1e-4),0.,1.);
  vec3 q = vPos;
  float mu = clamp(dot(normalize(vN), normalize(vView)),0.,1.);
  vec3 col;
  if(uSurface > .5){
    if(sphere){
      float g = fbm(q*11. + vec3(0.,uTime*.07,0.));
      float spots = smoothstep(.66,.72,fbm(q*3.5+3.));
      col = pow(uStarColor, vec3(2.))*(.95+.6*g)*(1.-.4*spots)*(.5+.5*mu);
    } else {
      col = mix(ramp(uLogTin), pow(uStarColor, vec3(2.)), t);
    }
  } else {
    col = ramp(mix(uLogTin,uLogTout,t));
    if(uMode > 1.5){
      float n = fbm(q*7.*uScale + vec3(0.,0.,uTime*.13));
      col *= .66 + .7*n;
    } else if(uMode > .5){
      float n = noise(normalize(q)*22. + vec3(0., 0., r*4. - uTime*.05));
      col *= .88 + .22*n;
    }
    if(sphere) col *= .62 + .38*mu;
  }
  if(uBurn > .001){
    float pulse = .65 + .35*sin(uTime*1.7 + fbm(q*6.)*6.2832);
    float sp = pow(noise(q*34.*uScale + uTime*.9), 7.)*4.;
    col = mix(col, uBurnColor, uBurn*.38*pulse) + uBurnColor*uBurn*(.06*pulse + sp*.6);
  }
  float e = sphere ? 1. : (1.-r)*uScale;
  float edge = 1.-smoothstep(0.,.008,e);
  col *= 1. - .5*edge;
  col *= mix(1., .42, uDim);
  col += uAccent*uSel*(edge*1.1 + (sphere ? .10*(1.-mu) : .03));
  gl_FragColor = vec4(col,1.);
}`;

const MODE = { Radiation: 1, Convection: 2 };
const lin = (hex) => new THREE.Color(hex); // three converts hex from sRGB to linear

export class Star {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.halfAngles = {};
    this.meshes = {};
    this.pickable = [];
    this.state = null;

    const rampC = RAMP.map(([, h]) => lin(h));
    const rampT = RAMP.map(([x]) => x);
    this.shared = {
      uTime: { value: 0 },
      uRampC: { value: rampC },
      uRampT: { value: rampT },
      uStarColor: { value: new THREE.Color(1, 1, 1) },
      uAccent: { value: lin('#ffe9b0') },
    };

    const sphereGeo = new THREE.SphereGeometry(1, 96, 64);
    const faceGeo = new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI);

    for (const slot of SLOTS) {
      const u = {
        ...this.shared,
        uHalf: { value: 0 }, uInner: { value: 0 }, uScale: { value: 1 },
        uLogTin: { value: 7 }, uLogTout: { value: 6 }, uBurn: { value: 0 },
        uBurnColor: { value: new THREE.Color() }, uMode: { value: 0 },
        uSurface: { value: 0 }, uDim: { value: 0 }, uSel: { value: 0 },
      };
      const mk = (isSphere) => new THREE.ShaderMaterial({
        uniforms: { ...u, uIsSphere: { value: isSphere } },
        vertexShader: VERT, fragmentShader: FRAG,
        side: isSphere ? THREE.FrontSide : THREE.DoubleSide,
      });
      const sphere = new THREE.Mesh(sphereGeo, mk(1));
      const f1 = new THREE.Mesh(faceGeo, mk(0));
      const f2 = new THREE.Mesh(faceGeo, mk(0));
      for (const m of [sphere, f1, f2]) { m.userData.slot = slot; this.group.add(m); }
      sphere.userData.sphere = true;
      this.meshes[slot] = { sphere, f1, f2, u };
    }

    // Soft glow behind the star.
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,.55)');
    grad.addColorStop(0.4, 'rgba(255,255,255,.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending,
      depthWrite: false, transparent: true, opacity: 0.4,
    }));
    this.glow.renderOrder = -1;
    scene.add(this.glow);

    // Planetary nebula shell.
    this.nebulaU = { uTime: this.shared.uTime, uOpacity: { value: 0 } };
    this.nebula = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: this.nebulaU, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: VERT,
        fragmentShader: /* glsl */ `
          varying vec3 vPos; varying vec3 vN; varying vec3 vView;
          uniform float uTime, uOpacity;
          ${NOISE_GLSL}
          void main(){
            float mu = abs(dot(normalize(vN), normalize(vView)));
            float rim = pow(1.-mu, 3.);
            float n = fbm(vPos*3. + uTime*.02);
            vec3 col = mix(vec3(.10,.55,.50), vec3(.75,.16,.22), smoothstep(.35,.7,n));
            gl_FragColor = vec4(col*(rim*.45+.01)*(.4+n)*uOpacity, 1.);
          }`,
      }),
    );
    this.nebula.visible = false;
    scene.add(this.nebula);
  }

  /** Visual radius of the star in scene units. Compressed so a 256x giant still fits on screen. */
  static visualRadius(R) {
    return Math.max(0.22, 1 + 0.3 * Math.log10(R));
  }

  update(state, cutDeg, time, selected, still) {
    this.state = state;
    this.shared.uTime.value = still ? 0 : time;
    const S = Star.visualRadius(state.R);
    this.scale = S;
    this.group.scale.setScalar(S);

    const [r, g, b] = blackbody(state.Teff);
    this.shared.uStarColor.value.setRGB(r, g, b, THREE.SRGBColorSpace);
    this.glow.material.color.setRGB(r, g, b, THREE.SRGBColorSpace);
    this.glow.scale.setScalar(S * 5.2);

    const neb = Math.min(1, Math.max(0, (state.u - 0.915) / 0.03));
    this.nebula.visible = neb > 0;
    if (neb > 0) {
      this.nebula.scale.setScalar(1.3 + ((state.u - 0.915) / 0.085) * 1.5);
      this.nebulaU.uOpacity.value = neb * (1 - 0.45 * Math.max(0, (state.u - 0.96) / 0.04));
    }

    const layers = state.layers;
    const n = layers.length;
    const H = (cutDeg / 2) * (Math.PI / 180);
    const step = Math.min(9 * (Math.PI / 180), H / Math.max(n, 1));
    const shown = new Set();
    this.pickable.length = 0;

    layers.forEach((L, i) => {
      const m = this.meshes[L.slot];
      shown.add(L.slot);
      const half = Math.max(0, H - (n - 1 - i) * step);
      this.halfAngles[L.slot] = half;
      const top = i === n - 1;
      const u = m.u;
      u.uHalf.value = half;
      u.uInner.value = L.dIn / L.dOut;
      u.uScale.value = L.dOut;
      u.uLogTin.value = Math.log10(L.tIn);
      u.uLogTout.value = Math.log10(L.tOut);
      u.uBurn.value = L.burn;
      if (L.info.fuel) u.uBurnColor.value.set(FUEL_COLORS[L.info.fuel]);
      u.uMode.value = MODE[L.info.transport] || 0;
      u.uSurface.value = top ? 1 : 0;
      u.uDim.value = selected && selected !== L.slot ? 1 : 0;
      u.uSel.value = selected === L.slot ? 1 : 0;

      m.sphere.visible = true;
      m.sphere.scale.setScalar(L.dOut);
      const open = half > 0.004;
      for (const [f, sign] of [[m.f1, -1], [m.f2, 1]]) {
        f.visible = open;
        f.scale.setScalar(L.dOut);
        f.rotation.y = sign * half;
      }
      this.pickable.push(m.sphere);
      if (open) this.pickable.push(m.f1, m.f2);
    });

    for (const slot of SLOTS) {
      if (shown.has(slot)) continue;
      const m = this.meshes[slot];
      m.sphere.visible = m.f1.visible = m.f2.visible = false;
    }
  }

  /** First layer under the ray, skipping the part of each shell that is cut away. */
  pick(raycaster) {
    if (!this.state) return null;
    const hits = raycaster.intersectObjects(this.pickable, false);
    const p = new THREE.Vector3();
    for (const h of hits) {
      const slot = h.object.userData.slot;
      const L = this.state.layers.find((l) => l.slot === slot);
      if (!L) continue;
      p.copy(h.point);
      this.group.worldToLocal(p);
      if (h.object.userData.sphere) {
        if (Math.abs(Math.atan2(p.z, p.x)) < this.halfAngles[slot]) continue;
        return { layer: L, t: 1 };
      }
      const len = p.length();
      if (len < L.dIn - 0.002) continue;
      return { layer: L, t: Math.min(1, Math.max(0, (len - L.dIn) / (L.dOut - L.dIn))) };
    }
    return null;
  }
}
