import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import './style.css';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { stateAt, probe, NOW_U } from './data/sun.js';
import { createBackground } from './scene/background.js';
import { Star } from './scene/star.js';
import { createUI, fmtTemp, fmtRadius } from './ui.js';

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
const star = new Star(scene);

// Orbits of the inner planets, at true scale relative to the star.
const PLANETS = [['Mercury', 83.2], ['Venus', 155.5], ['Earth', 215], ['Mars', 327.6]];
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

// App state.
let u = NOW_U;
let cutDeg = 100;
let selected = null;
let playing = false;
let state = stateAt(u);

const ui = createUI({
  onScrub(v) { setU(v); },
  onCut(v) { cutDeg = v; },
  onSelect(slot) { select(slot); },
  onPlay() {
    if (!playing && u >= 1) setU(0);
    playing = !playing;
    ui.setPlaying(playing);
  },
});

function setU(v) {
  u = Math.min(1, Math.max(0, v));
  state = stateAt(u);
  if (selected && !state.layers.some((l) => l.slot === selected)) selected = null;
  ui.render(state, selected);
}
function select(slot) {
  selected = slot && slot !== selected ? slot : null;
  if (selected && cutDeg < 20) {
    cutDeg = 100;
    document.getElementById('cut').value = 100;
  }
  ui.render(state, selected);
}

// Picking.
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return star.pick(raycaster);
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
    setU(u + dt * 0.03);
    if (u >= 1) { playing = false; ui.setPlaying(false); }
  }
  controls.update();
  background.update(time, renderer.getPixelRatio(), still);
  star.update(state, cutDeg, time, selected, still);

  const S = star.scale;
  const front = Math.atan2(camera.position.z, camera.position.x);
  orbits.forEach((o, i) => {
    const ang = front - 0.45 - i * 0.16;
    const rad = (S * o.a) / (state.M * state.R);
    const show = rad > S * 1.02 && rad < 40;
    o.line.visible = show;
    o.line.scale.setScalar(rad);
    let labelled = false;
    if (show) {
      v.set(rad * Math.cos(ang), 0, rad * Math.sin(ang)).project(camera);
      if (v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98) {
        labelled = true;
        o.label.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px)`;
      }
    }
    o.label.hidden = !labelled;
  });

  composer.render();
  requestAnimationFrame(frame);
}

ui.render(state, selected);
frame();

// Handy for poking at the scene from the console.
window.__stars = { setU, select, get state() { return state; } };
