import * as THREE from 'three';
import { SLOTS, FUELS } from '../data/model.js';
import { NOISE_GLSL } from './background.js';

// Pseudo-color for interior temperature (log10 K -> color). The interior
// really glows in X-rays; this scale just reads as "hotter toward the center".
const RAMP = [
  [3.4, '#3d0705'], [4.3, '#8f150a'], [5.3, '#d8480b'], [6.2, '#ff8f1c'],
  [6.8, '#ffcd52'], [7.2, '#fff0bd'], [7.7, '#ffffff'], [8.3, '#cfe2ff'], [9.7, '#93adff'],
];

export function rampCss(T) {
  const x = Math.log10(T);
  const c = new THREE.Color(RAMP[0][1]);
  for (let i = 0; i < RAMP.length - 1; i++) {
    const f = Math.min(1, Math.max(0, (x - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0])));
    c.lerp(new THREE.Color(RAMP[i + 1][1]), f);
  }
  return `#${c.getHexString()}`;
}

/** The color a layer is drawn in at temperature T: the temperature scale, mixed with the layer's own tint if it has one. */
export function layerCss(T, info) {
  const c = new THREE.Color(rampCss(T));
  if (info?.tint) c.lerp(new THREE.Color(info.tint[0]), info.tint[1]);
  return `#${c.getHexString()}`;
}

// The black-body surface color lives in color.js, which has no three.js in it.
export { blackbody, blackbodyCss } from './color.js';
import { blackbody } from './color.js';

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
uniform float uTime, uHalf, uIsSphere, uInner, uScale, uLogTin, uLogTout, uBurn, uMode, uSurface, uDim, uSel, uVoid;
uniform vec3 uBurnColor, uStarColor, uAccent, uTint;
uniform float uTintAmt;
uniform vec3 uRampC[9]; uniform float uRampT[9];
${NOISE_GLSL}
vec3 ramp(float x){
  vec3 c = uRampC[0];
  for(int i=0;i<8;i++){ c = mix(c, uRampC[i+1], clamp((x-uRampT[i])/(uRampT[i+1]-uRampT[i]),0.,1.)); }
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
      float gr = smoothstep(.3,.7,g);
      // Hot granule centers, cooler and redder lanes between them, and an edge
      // that darkens and reddens the way a real star's limb does.
      col = uStarColor*(.74+.62*g)*mix(vec3(1.,.8,.62), vec3(1.), gr);
      col *= (1.-.45*spots)*mix(vec3(.5,.36,.27), vec3(1.), pow(mu,.55));
    } else {
      col = mix(mix(ramp(uLogTin), uStarColor, t), uTint, uTintAmt);
    }
  } else {
    // A layer can carry a color of its own, mixed into the temperature scale, so that
    // layers at nearly one temperature (inside a white dwarf or a neutron star) can be told apart.
    col = mix(ramp(mix(uLogTin,uLogTout,t)), uTint, uTintAmt);
    if(uMode > 2.5){
      // A crystal: a lattice that stays put as the frozen part grows.
      vec3 c3 = abs(fract(q*uScale*13.) - .5);
      float line = smoothstep(.39, .48, max(c3.x, max(c3.y, c3.z)));
      col *= .78 + .5*line;
    } else if(uMode > 1.5){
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
  // A black hole: nothing but a thin ring of bent light at its edge.
  if(uVoid > .5) col = vec3(1.,.74,.4)*pow(clamp(1.-mu,0.,1.), 5.)*1.8;
  gl_FragColor = vec4(col,1.);
}`;

const MODE = { Radiation: 1, Convection: 2 };
const lin = (hex) => new THREE.Color(hex); // three converts hex from sRGB to linear

/**
 * How bright a surface at T kelvin is drawn, relative to the Sun's. Real
 * surface brightness goes as T^4, a range of thousands between a red dwarf and
 * a blue giant, so it is compressed to a gentle power law that keeps the order
 * right: hotter always looks brighter.
 */
export function surfaceGain(T) {
  return Math.min(2.3, Math.max(0.45, Math.pow(T / 5772, 0.6)));
}

const SUN_LEVEL = 0.98;
const tmpColor = new THREE.Color();

/** Soft disk with long thin spikes, for the supernova flash. */
function flareTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.08, 'rgba(255,255,255,.9)');
  grad.addColorStop(0.25, 'rgba(255,255,255,.28)');
  grad.addColorStop(0.55, 'rgba(255,255,255,.06)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'lighter';
  g.translate(256, 256);
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 6 + (i % 2) * 0.35);
    const len = i % 2 ? 150 : 250;
    const sp = g.createLinearGradient(-len, 0, len, 0);
    sp.addColorStop(0, 'rgba(255,255,255,0)');
    sp.addColorStop(0.5, 'rgba(255,255,255,.75)');
    sp.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sp;
    g.beginPath(); g.ellipse(0, 0, len, i % 2 ? 1.6 : 2.6, 0, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

// The noise on the supernova's shells is costly (three sums of four octaves for every
// pixel, on spheres drawn front and back that fill the screen) and depends only on the
// direction, so each shell's is drawn once into a cube texture and read from there
// (until 2026-12-03 it was computed every frame and drifted very slowly; side by side the two
// could not be told apart):
// warp in red, filaments in green, the red-violet patches in blue.
const SHELL_BAKE_FRAG = /* glsl */ `
varying vec3 vPos; uniform float uSeed;
${NOISE_GLSL}
void main(){
  vec3 d = normalize(vPos);
  float warp = fbm(d*2.5 + uSeed);
  gl_FragColor = vec4(warp, fbm(d*5. + warp*2. + uSeed), fbm(d*3.+7.+uSeed), 1.);
}`;

const SHELL_FRAG = /* glsl */ `
varying vec3 vPos; varying vec3 vN; varying vec3 vView;
uniform float uTime, uOpacity, uAge, uSeed, uShock;
uniform samplerCube uNoise;
void main(){
  float mu = min(1., abs(dot(normalize(vN), normalize(vView))));
  vec3 d = normalize(vPos);
  vec3 baked = textureCube(uNoise, d).rgb;
  float warp = baked.r, n = baked.g, patches = baked.b;
  float ridge = pow(clamp(1. - abs(2.*n - 1.), 0., 1.), 7.);
  vec3 col; float a;
  if(uShock > .5){
    // The blast wave: a thin, blue-white bubble that is brightest at its edge.
    float rim = pow(1.-mu, 3.5);
    col = mix(vec3(1.,.97,.9), vec3(.35,.6,1.), smoothstep(0.,.4,uAge));
    a = rim*(.55+.9*n) + ridge*.05;
  } else {
    // The star's own layers, torn into filaments. Colors follow what glows:
    // oxygen blue-green, hydrogen and sulfur red-orange.
    vec3 cool = mix(vec3(1.,.38,.1), vec3(.12,.75,.62), smoothstep(.4,.62,warp));
    cool = mix(cool, vec3(.8,.12,.3), smoothstep(.55,.8,patches));
    col = mix(vec3(1.,.92,.75), cool, smoothstep(0.,.3,uAge));
    a = ridge*(.5+.8*(1.-mu)) + pow(1.-mu,2.)*.12*n;
  }
  gl_FragColor = vec4(col*a*uOpacity, 1.);
}`;

/** Draws a shell's noise into a cube texture, once, the first time the shell is drawn. */
function bakeShellNoise(renderer, seed) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(10, 64, 32),
    new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uSeed: { value: seed } }, vertexShader: VERT, fragmentShader: SHELL_BAKE_FRAG }),
  ));
  const half = renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLCubeRenderTarget(512, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: false });
  new THREE.CubeCamera(1, 100, target).update(renderer, scene);
  scene.children[0].geometry.dispose(); scene.children[0].material.dispose();
  return target.texture;
}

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
      uVoid: { value: 0 },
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
        uTint: { value: new THREE.Color() }, uTintAmt: { value: 0 },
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
            float mu = min(1., abs(dot(normalize(vN), normalize(vView))));
            float rim = pow(1.-mu, 3.);
            float n = fbm(vPos*3. + uTime*.02);
            vec3 col = mix(vec3(.10,.55,.50), vec3(.75,.16,.22), smoothstep(.35,.7,n));
            gl_FragColor = vec4(col*(rim*.45+.01)*(.4+n)*uOpacity, 1.);
          }`,
      }),
    );
    this.nebula.visible = false;
    scene.add(this.nebula);

    // Supernova: a flash, a blast wave, two shells of filaments and a spray of debris.
    this.flash = 0;
    this.flare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flareTexture(), blending: THREE.AdditiveBlending,
      depthWrite: false, depthTest: false, transparent: true, opacity: 0,
    }));
    this.flare.visible = false;
    this.flare.renderOrder = 5;
    scene.add(this.flare);

    const shellGeo = new THREE.SphereGeometry(1, 96, 64);
    this.shells = [[1, 0, 1], [0, 3.1, 0.8], [0, 11.7, 0.56]].map(([shock, seed, size]) => {
      const u = {
        uTime: this.shared.uTime, uOpacity: { value: 0 }, uAge: { value: 0 },
        uSeed: { value: seed }, uShock: { value: shock }, uNoise: { value: null },
      };
      const mesh = new THREE.Mesh(shellGeo, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: VERT, fragmentShader: SHELL_FRAG,
      }));
      mesh.onBeforeRender = (renderer) => { if (!u.uNoise.value) u.uNoise.value = bakeShellNoise(renderer, seed); };
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, u, size, shock };
    });

    // Debris: clumped into fingers pointing away from the center.
    const N = 7000;
    const pos = new Float32Array(N * 3), tint = new Float32Array(N);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.87;
    const fingers = Array.from({ length: 70 }, () => new THREE.Vector3(gauss(), gauss(), gauss()).normalize());
    const d = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      if (rnd() < 0.75) {
        d.copy(fingers[Math.floor(rnd() * fingers.length)]);
        d.x += gauss() * 0.1; d.y += gauss() * 0.1; d.z += gauss() * 0.1;
      } else d.set(gauss(), gauss(), gauss());
      const speed = 0.25 + 0.75 * Math.pow(rnd(), 0.45);
      d.normalize().multiplyScalar(speed);
      pos.set([d.x, d.y, d.z], i * 3);
      tint[i] = rnd();
    }
    const debrisGeo = new THREE.BufferGeometry();
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    debrisGeo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
    this.debrisU = { uOpacity: { value: 0 }, uAge: { value: 0 }, uPx: { value: 1 } };
    this.debris = new THREE.Points(debrisGeo, new THREE.ShaderMaterial({
      uniforms: this.debrisU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aTint; varying vec3 vCol; uniform float uAge, uPx;
        void main(){
          float sp = length(position);
          vec3 cool = mix(vec3(1.,.4,.12), vec3(.15,.8,.7), smoothstep(.55,.95,sp));
          cool = mix(cool, vec3(.85,.15,.35), step(.8,aTint));
          vCol = mix(vec3(1.,.95,.85), cool, smoothstep(0.,.3,uAge))*(.5+aTint);
          vec4 mv = modelViewMatrix*vec4(position,1.);
          gl_PointSize = uPx*(.5+aTint)*26./-mv.z;
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; uniform float uOpacity;
        void main(){
          float r = length(gl_PointCoord-.5)*2.;
          gl_FragColor = vec4(vCol*uOpacity*pow(max(0.,1.-r),2.), 1.);
        }`,
    }));
    this.debris.visible = false;
    this.debris.frustumCulled = false;
    scene.add(this.debris);

    // Twin lobes of gas thrown off in an eruption, as around Eta Carinae.
    this.lobeU = { uTime: this.shared.uTime, uOpacity: { value: 0 } };
    const lobeMat = new THREE.ShaderMaterial({
      uniforms: this.lobeU, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        varying vec3 vPos; varying vec3 vN; varying vec3 vView;
        uniform float uTime, uOpacity;
        ${NOISE_GLSL}
        void main(){
          float mu = min(1., abs(dot(normalize(vN), normalize(vView))));
          float n = fbm(vPos*4. + uTime*.015);
          vec3 col = mix(vec3(1.,.5,.22), vec3(.9,.72,.55), smoothstep(.35,.7,n));
          gl_FragColor = vec4(col*(pow(1.-mu, 2.2)*.6 + .035)*(.45+n)*uOpacity, 1.);
        }`,
    });
    this.lobes = new THREE.Group();
    this.lobes.rotation.set(0.5, 0, 0.75);
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(shellGeo, lobeMat);
      m.position.y = side * 1.3;
      this.lobes.add(m);
    }
    this.lobes.visible = false;
    scene.add(this.lobes);

    // A pulsar's twin beams. The magnetic axis is tipped over from the spin axis, so they sweep.
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0 } }, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        varying vec3 vPos; varying vec3 vN; varying vec3 vView;
        uniform float uOpacity;
        void main(){
          float mu = min(1., abs(dot(normalize(vN), normalize(vView))));
          float along = clamp(.5 - vPos.y, 0., 1.); // 0 at the star, 1 at the far end
          gl_FragColor = vec4(vec3(.6,.8,1.)*pow(1.-along, 1.6)*(.25+.75*mu)*uOpacity, 1.);
        }`,
    });
    this.beamU = beamMat.uniforms;
    this.beams = new THREE.Group();
    this.beams.rotation.z = 0.35; // spin axis, tilted to our view
    this.beamSpin = new THREE.Group();
    this.beams.add(this.beamSpin);
    // A cone with its point at the origin, opening along -y.
    const cone = new THREE.ConeGeometry(0.16, 1, 40, 1, true);
    cone.translate(0, -0.5, 0);
    for (const side of [0, Math.PI]) {
      const m = new THREE.Mesh(cone, beamMat);
      m.rotation.z = 0.9 + side; // magnetic axis
      this.beamSpin.add(m);
    }
    this.beams.visible = false;
    scene.add(this.beams);

    // Gas spiraling into a black hole.
    this.discU = { uTime: this.shared.uTime, uOpacity: { value: 0 } };
    this.disc = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 3.6, 128, 1),
      new THREE.ShaderMaterial({
        uniforms: this.discU, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: VERT,
        fragmentShader: /* glsl */ `
          varying vec3 vPos; varying vec3 vN; varying vec3 vView;
          uniform float uTime, uOpacity;
          ${NOISE_GLSL}
          void main(){
            float r = length(vPos.xy), f = clamp((r-1.5)/2.1, 0., 1.);
            float a = atan(vPos.y, vPos.x) + uTime*(.9 - .55*f);
            float n = fbm(vec3(cos(a)*2.5, sin(a)*2.5, r*5.));
            vec3 col = mix(vec3(1.,.9,.7), vec3(1.,.36,.1), f);
            float edge = smoothstep(0.,.08,f)*pow(1.-f, 1.5);
            gl_FragColor = vec4(col*edge*(.35+1.3*n)*uOpacity, 1.);
          }`,
      }),
    );
    this.disc.rotation.set(-1.25, 0.25, 0);
    this.disc.visible = false;
    this.disc.renderOrder = 11;
    scene.add(this.disc);
  }

  /** Visual radius of the star in scene units. Compressed so a 256x giant still fits on screen. */
  static visualRadius(R) {
    return Math.max(0.32, 1 + 0.3 * Math.log10(R));
  }

  update(state, cutDeg, time, selected, still, pixelRatio = 1) {
    this.state = state;
    this.shared.uTime.value = still ? 0 : time;
    // A Cepheid swells and shrinks, and is brightest as it expands.
    const beat = still ? 0 : state.pulse * Math.sin(time * 2.4);
    // state.size, when given, replaces the compressed radius (the page's true-size mode).
    const S = (state.size ?? Star.visualRadius(state.R)) * (1 + 0.05 * beat);
    if (state.hole) cutDeg = 0; // there is nothing to cut open
    this.scale = S;
    this.group.scale.setScalar(S);

    // Surface color: the hue of a black body at this temperature, with its
    // brightness set by surfaceGain so that stars compare correctly.
    const [r, g, b] = blackbody(state.Teff);
    const gain = surfaceGain(state.Teff) * (1 + 0.3 * (still ? 0 : state.pulse * Math.sin(time * 2.4 + 1.3)));
    const c = tmpColor.setRGB(r, g, b, THREE.SRGBColorSpace);
    const sat = [c.r ** 2.5, c.g ** 2.5, c.b ** 2.5];
    const peak = Math.max(...sat);
    const level = SUN_LEVEL * gain;
    const white = Math.max(0, gain - 1) * 0.3; // the hottest surfaces wash out toward white
    this.shared.uStarColor.value.setRGB(...sat.map((x) => (x / peak) * level + white));
    this.glow.material.color.setRGB(r, g, b, THREE.SRGBColorSpace);
    this.glow.material.opacity = state.hole ? 0 : Math.min(0.8, 0.38 * gain);
    this.glow.scale.setScalar(S * (4.6 + 0.6 * gain));

    this.updateSupernova(state, pixelRatio);

    this.shared.uVoid.value = state.hole ? 1 : 0;
    // Draw the hole over the glowing debris in front of it, so it stays black.
    for (const slot of SLOTS) {
      const sp = this.meshes[slot].sphere;
      sp.renderOrder = state.hole ? 10 : 0;
      sp.material.depthTest = !state.hole;
      sp.material.transparent = state.hole; // joins the glowing layers' draw queue, after them
    }
    this.disc.visible = state.hole;
    if (state.hole) {
      this.disc.scale.setScalar(S);
      this.discU.uOpacity.value = 1 - 0.5 * state.shed;
    }
    this.lobes.visible = state.lobes > 0;
    if (state.lobes > 0) {
      this.lobes.scale.setScalar(S * 0.7);
      this.lobeU.uOpacity.value = state.lobes;
    }
    this.beams.visible = state.beams > 0;
    if (state.beams > 0) {
      this.beams.scale.setScalar(3.2);
      this.beamSpin.rotation.y = still ? 0.6 : time * 5;
      this.beamU.uOpacity.value = state.beams * 0.9;
    }

    const neb = state.supernova || state.shedFade <= 0 ? 0 : Math.min(1, state.shed * 3);
    this.nebula.visible = neb > 0;
    if (neb > 0) {
      this.nebula.scale.setScalar(1.3 + state.shed * 1.5);
      this.nebulaU.uOpacity.value = neb * (1 - 0.45 * Math.max(0, (state.shed - 0.5) / 0.5)) * state.shedFade;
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
      if (L.info.fuel) u.uBurnColor.value.set(FUELS[L.info.fuel].color);
      u.uMode.value = L.info.look === 'crystal' ? 3 : MODE[L.info.transport] || 0;
      if (L.info.tint) u.uTint.value.set(L.info.tint[0]);
      u.uTintAmt.value = L.info.tint ? L.info.tint[1] : 0;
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

  updateSupernova(state, pixelRatio) {
    const x = state.shed;
    const power = state.supernova;
    const on = power > 0 && x > 0;
    this.flare.visible = this.debris.visible = on;
    for (const sh of this.shells) sh.mesh.visible = on;
    this.flash = 0;
    if (!on) return;

    // A fast rise, then a slow fade.
    const flash = (x < 0.03 ? x / 0.03 : Math.exp(-(x - 0.03) * 14)) * power;
    this.flash = flash;
    const base = Star.visualRadius(state.shedR);
    const reach = base * (0.9 + 1.15 * Math.pow(x, 0.6));
    const fade = Math.pow(1 - 0.8 * x, 2.2) * power * state.shedFade;

    this.flare.scale.setScalar(base * (3 + 11 * flash));
    this.flare.material.opacity = Math.min(1, flash * 1.1);

    for (const sh of this.shells) {
      sh.mesh.scale.setScalar(reach * sh.size);
      sh.u.uAge.value = x;
      sh.u.uOpacity.value = sh.shock
        ? (0.45 + 1.5 * flash) * fade
        : Math.min(1, x * 12) * (0.6 + 0.9 * flash) * fade;
    }
    this.debris.scale.setScalar(reach * 0.97);
    this.debrisU.uAge.value = x;
    this.debrisU.uPx.value = pixelRatio;
    this.debrisU.uOpacity.value = Math.min(1, x * 12) * (0.5 + 0.8 * flash) * fade;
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
