import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import './chrome.js';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { probe, R_SUN_KM } from './data/model.js';
import { STARS, GROUPS } from './data/index.js';
import { createBackground } from './scene/background.js';
import { Star } from './scene/star.js';
import { createRefs } from './scene/refs.js';
import { createUI, fmtTemp, fmtRadius } from './ui.js';
import { fadeWhenMore } from './fade.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('sky');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
camera.position.set(5.7, 2.1, 3.3);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 1.2;
controls.maxDistance = 45;
controls.rotateSpeed = 0.7;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.35, 0.6, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const background = createBackground(scene);
const body = new Star(scene);

// Orbits of the inner planets, at true scale relative to the star.
const PLANETS = [['Mercury', 83.2], ['Venus', 155.5], ['Earth', 215], ['Mars', 327.6], ['Jupiter', 1118], ['Saturn', 2051]];
const ringGeo = new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: 257 }, (_, i) => {
    const a = (i / 256) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
  }),
);
const labelHost = document.getElementById('orbitLabels');
const orbits = PLANETS.map(([name, a]) => {
  const line = new THREE.Line(ringGeo, new THREE.LineBasicMaterial({ color: 0x9fb4d8, transparent: true, opacity: 0.38 }));
  scene.add(line);
  const label = document.createElement('span');
  label.textContent = `${name}’s orbit`;
  labelHost.append(label);
  return { a, line, label };
});

const refs = createRefs(scene, camera, document.getElementById('refLabels'));

// App state.
let star = STARS[0];
let u = star.nowU;
let cutDeg = 100;
let selected = null;
let playing = false;
let state = star.stateAt(u);
// True-size mode: the star is drawn at its real radius, and the view zooms to
// follow it. viewR is how many solar radii one scene unit stands for; it chases
// the star's radius, so a change of size is seen before the view catches up.
let trueSize = false;
let viewR = state.R;
let drawn = state, drawnFrom = null;

const ui = createUI({
  stars: STARS,
  groups: GROUPS,
  onStar(id) { setStar(id); },
  onScrub(v) { setU(v ?? star.nowU); },
  onCut(v) { cutDeg = v; },
  onSelect(slot) { select(slot); },
  onPlay() {
    if (!playing && u >= 1) setU(0);
    playing = !playing;
    ui.setPlaying(playing);
  },
});

// Once the star is a remnant, a link to the page about that kind of object, set to this one's mass and age.
const remnantStart = new Map();
function linkKind() {
  const kind = state.hole ? 'bh' : state.R < 3e-4 ? 'ns' : state.R < 0.05 ? 'wd' : null;
  document.getElementById('kindLinkBox').hidden = !kind;
  if (!kind) return;
  if (!remnantStart.has(star)) {
    // The age at which it first became one, to count its time as a remnant from.
    let age = star.stateAt(1).age;
    for (let i = 0; i <= 400; i++) { const s = star.stateAt(i / 400); if (s.hole || s.R < 0.05) { age = s.age; break; } }
    remnantStart.set(star, age);
  }
  const a = document.getElementById('kindLink');
  const years = Math.max(1000, (state.age - remnantStart.get(star)) * 1e9);
  const now = Math.abs(u - star.nowU) < 0.005;
  a.textContent = { wd: 'white dwarfs', ns: 'neutron stars', bh: 'black holes' }[kind];
  a.href = now && (star.id === 'siriusb' || star.id === 'crab') ? `remnants?r=${star.id}`
    : `remnants?m=${+state.M.toPrecision(3)}${kind === 'ns' ? '&k=ns' : ''}${kind === 'bh' ? '' : `&t=${+years.toPrecision(2)}`}`;
}

function setU(v) {
  u = Math.min(1, Math.max(0, v));
  state = star.stateAt(u);
  linkKind();
  if (selected && !state.layers.some((l) => l.slot === selected)) selected = null;
  ui.render(star, state, selected, trueSize);
}
function setStar(id) {
  const next = STARS.find((s) => s.id === id);
  if (!next || next === star) return;
  star = next;
  selected = null;
  playing = false;
  ui.setPlaying(false);
  ui.setStar(star);
  linkOut();
  setU(star.nowU);
}
// The death page takes the mass the star was born with.
function linkOut() {
  document.getElementById('deathLink').href = `death?m=${star.keyframes[0].M}`;
  document.getElementById('sunLinkBox').hidden = star.id !== 'sun';
  document.getElementById('birthLink').href = `birth?m=${star.keyframes[0].M}`;
}
function setTrueSize(on) {
  trueSize = on;
  // Start from the size the star is already drawn at, so switching does not jump.
  viewR = state.R / Star.visualRadius(state.R);
  const b = document.getElementById('sizeMode');
  b.setAttribute('aria-pressed', String(on));
  document.getElementById('scaleBar').hidden = !on;
  ui.render(star, state, selected, trueSize);
}
document.getElementById('sizeMode').addEventListener('click', () => setTrueSize(!trueSize));

// A length for the ruler: 1, 2 or 5 times a power of ten, no longer than maxKm.
const AU_KM = 149597871;
function niceLength(maxKm) {
  const inAu = maxKm >= AU_KM;
  const x = inAu ? maxKm / AU_KM : maxKm;
  const pow = Math.pow(10, Math.floor(Math.log10(x)));
  const n = [5, 2, 1].find((k) => k * pow <= x) * pow;
  const num = Number(n.toPrecision(1)).toLocaleString('en-US', { maximumFractionDigits: 6 });
  if (inAu) return [n * AU_KM, `${num} AU (Earth to the Sun is 1)`];
  if (n >= 1e6) return [n, `${Number((n / 1e6).toPrecision(1))} million km`];
  return [n, `${num} km`];
}
const scaleLine = document.querySelector('#scaleBar i'), scaleLen = document.getElementById('scaleLen');
let scaleText = '';

function select(slot) {
  selected = slot && slot !== selected ? slot : null;
  if (selected && cutDeg < 20) {
    cutDeg = 100;
    document.getElementById('cut').value = 100;
  }
  ui.render(star, state, selected, trueSize);
  // On a phone the layer list is tucked away; bring it out when a layer is chosen.
  if (selected) dispatchEvent(new CustomEvent('opensheet', { detail: 'panel' }));
}

// Picking.
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return body.pick(raycaster);
}
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; ui.tip(null); });
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
  down = null;
  if (moved > 5) return;
  const hit = pickAt(e);
  if (hit) { if (hit.layer.slot !== selected) select(hit.layer.slot); } else if (selected) select(null);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons) return;
  const hit = pickAt(e);
  canvas.style.cursor = hit ? 'pointer' : 'grab';
  if (!hit) return ui.tip(null);
  const p = probe(hit.layer, hit.t);
  ui.tip(`<b>${hit.layer.info.name}</b>about ${fmtTemp(p.T)} at ${fmtRadius(p.r)}`, e.clientX, e.clientY);
});
canvas.addEventListener('pointerleave', () => ui.tip(null));

function resize() {
  const w = innerWidth, h = innerHeight;
  const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  // Pull back on narrow screens so the star still fits.
  camera.fov = w / h < 1 ? 58 : 40;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
const v = new THREE.Vector3();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  if (playing) {
    // Slow down for a supernova so it can be watched.
    setU(u + dt * (star.supernova && state.shed > 0 ? 0.008 : 0.03));
    if (u >= 1) { playing = false; ui.setPlaying(false); }
  }
  controls.update();
  background.update(time, renderer.getPixelRatio(), still);
  if (trueSize) {
    const k = still ? 1 : 1 - Math.exp(-dt * 3);
    viewR = Math.exp(Math.log(viewR) + (Math.log(state.R) - Math.log(viewR)) * k);
    if (drawnFrom !== state) {
      // Layers at their real radii, not the enlarged ones used for display.
      drawn = { ...state, layers: state.layers.map((l) => ({ ...l, dIn: l.rIn / state.R, dOut: l.rOut / state.R })) };
      drawnFrom = state;
    }
    drawn.size = Math.min(4, Math.max(1e-4, state.R / viewR));
  }
  body.update(trueSize ? drawn : state, cutDeg, time, selected, still, renderer.getPixelRatio());

  // Pixels per scene unit at the star, and so the length of the ruler.
  const pxPerUnit = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.length());
  refs.update(trueSize, 1 / viewR, body.scale, pxPerUnit, star.isSun && Math.abs(Math.log10(state.R)) < 0.1);
  if (trueSize) {
    const kmPerPx = (viewR * R_SUN_KM) / pxPerUnit;
    const [km, text] = niceLength(150 * kmPerPx);
    scaleLine.style.width = `${km / kmPerPx}px`;
    if (text !== scaleText) scaleLen.textContent = scaleText = text;
  }
  bloom.strength = 0.35 + 0.7 * body.flash;

  const S = body.scale;
  const front = Math.atan2(camera.position.z, camera.position.x);
  orbits.forEach((o, i) => {
    const ang = front - 0.45 - i * 0.16;
    // The Sun's own planets drift outward as it loses mass. For other stars the
    // orbits are only a ruler.
    const rad = (S * o.a) / ((star.isSun ? state.M : 1) * state.R);
    // Hide orbits the camera is inside of: they would only draw lines across the screen.
    const show = rad > S * 1.02 && rad < camera.position.length() * 0.8;
    o.line.visible = show;
    o.line.scale.setScalar(rad);
    let labeled = false;
    if (show) {
      v.set(rad * Math.cos(ang), 0, rad * Math.sin(ang)).project(camera);
      if (v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98) {
        labeled = true;
        o.label.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px)`;
      }
    }
    o.label.hidden = !labeled;
  });

  composer.render();
  requestAnimationFrame(frame);
}

// On short windows the HR diagram is folded away behind this button.
const hrPanel = document.getElementById('hrPanel'), hrToggle = document.getElementById('hrToggle');
hrToggle.addEventListener('click', () => {
  const open = hrPanel.classList.toggle('open');
  hrToggle.setAttribute('aria-expanded', String(open));
  hrToggle.lastElementChild.textContent = open ? 'Hide' : 'Show';
});

// Other pages can link straight to a star and a moment in its life.
const query = new URLSearchParams(location.search);
const asked = STARS.find((s) => s.id === query.get('star'));
if (asked) {
  star = asked;
  u = query.has('u') ? Math.min(1, Math.max(0, Number(query.get('u')) || 0)) : star.nowU;
  state = star.stateAt(u);
}
ui.setStar(star);
linkOut();
linkKind();
ui.render(star, state, selected, trueSize);
frame();

// Handy for poking at the scene from the console.
window.__stars = { setU, setStar, select, setTrueSize, body, camera, renderer, get state() { return state; } };

fadeWhenMore(document.querySelector('.about'));
