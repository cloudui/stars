import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */ `
float hash(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),
                 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                 mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

// Normal of the plane the background "galaxy band" lies in.
const BAND = new THREE.Vector3(0.35, 0.8, -0.48).normalize();

function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function createBackground(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // Faint clouds along the band. The noise behind them is costly (three sums of four
  // octaves for every pixel) and never changes, so it is drawn once into a cube texture
  // the first time the sky is rendered, and the sky reads from that afterward.
  const sphere = new THREE.SphereGeometry(900, 48, 32);
  const bakeScene = new THREE.Scene();
  bakeScene.add(new THREE.Mesh(
    sphere,
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uBand: { value: BAND } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform vec3 uBand;
        ${NOISE_GLSL}
        void main(){
          vec3 d = normalize(vDir);
          float lat = dot(d, uBand);
          float band = exp(-lat*lat*14.0);
          float n = fbm(d*3.2 + 4.0);
          float n2 = fbm(d*7.5 - 2.0);
          float dust = smoothstep(.35,.75,fbm(d*5.0+11.0));
          vec3 col = vec3(.010,.013,.030);
          col += band * (.25+.75*n) * vec3(.070,.075,.130) * (1.0-.75*dust*band);
          col += band * pow(n2,3.0) * vec3(.16,.07,.12);
          col += pow(max(n-.45,0.0),2.0) * vec3(.03,.11,.13) * (1.0-band);
          gl_FragColor = vec4(col,1.0);
        }`,
    }),
  ));
  const uCube = { value: null };
  const clouds = new THREE.Mesh(
    sphere,
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uCube },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform samplerCube uCube;
        void main(){ gl_FragColor = vec4(textureCube(uCube, vDir).rgb, 1.0); }`,
    }),
  );
  clouds.onBeforeRender = (renderer) => {
    if (uCube.value) return;
    // Half floats keep the faint colors' precision where the GPU can draw into them;
    // otherwise 8 bits, which is what the screen shows anyway.
    const half = renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float');
    const target = new THREE.WebGLCubeRenderTarget(512, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: false });
    new THREE.CubeCamera(1, 2000, target).update(renderer, bakeScene);
    uCube.value = target.texture;
  };
  group.add(clouds);

  // Stars.
  const N = 7000;
  const r = rand(7);
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const seed = new Float32Array(N);
  const tints = [[0.62, 0.74, 1], [0.85, 0.9, 1], [1, 0.97, 0.9], [1, 0.86, 0.66], [1, 0.7, 0.5]];
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 1e-4) { i--; continue; }
    v.normalize();
    // Pull roughly half of the stars toward the band.
    if (r() < 0.55) v.addScaledVector(BAND, -v.dot(BAND) * (0.75 + 0.22 * r())).normalize();
    v.multiplyScalar(500 + r() * 300);
    pos.set([v.x, v.y, v.z], i * 3);
    const t = tints[Math.floor(Math.pow(r(), 0.8) * tints.length)];
    const mag = Math.pow(r(), 5);
    const b = 0.3 + 0.7 * mag;
    col.set([t[0] * b, t[1] * b, t[2] * b], i * 3);
    size[i] = 1.1 + mag * 3.4;
    seed[i] = r() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uPx: { value: 1 } };
  const stars = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aSeed; attribute vec3 color;
      uniform float uTime; uniform float uPx; varying vec3 vCol;
      void main(){
        float tw = .82 + .18*sin(uTime*(.6+fract(aSeed)*1.4) + aSeed);
        vCol = color*tw;
        gl_PointSize = aSize*uPx;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol;
      void main(){
        float d = length(gl_PointCoord-.5)*2.;
        float a = smoothstep(1.,0.,d); a *= a;
        gl_FragColor = vec4(vCol*a*1.5, 1.);
      }`,
  }));
  group.add(stars);

  return {
    update(time, pixelRatio, still) {
      uniforms.uTime.value = still ? 0 : time;
      uniforms.uPx.value = pixelRatio;
      if (!still) group.rotation.y = time * 0.004;
    },
  };
}
