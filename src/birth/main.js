import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { blackbody, blackbodyCss } from '../scene/star.js';
import { KINDS, ACTS, COMMON_FACTS, M_LO, M_HI, kindOf, outcome, zamsT, zamsL } from './model.js';
import { drawBirth, ACT_ENDS } from './stage.js';
import { fadeWhenMore } from '../fade.js';
import { stripHtml } from '../photo.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

// Real photographs of the stages, in order.
$('photos').innerHTML = stripHtml([['barnard68', 'A cold cloud'], ['pillars', 'Clouds collapsing'], ['hh46', 'Jets from a protostar'], ['hltau', 'A disk around a young star'], ['orionCluster', 'New stars in their cloud']]);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const suns = (m) => (m < 0.08 ? `${sig(m)} Suns <small>${sig(m * 1047.6)} Jupiters</small>` : `${sig(m)} ${m === 1 ? 'Sun' : 'Suns'}`);
const times = (x) => (x >= 1000 ? `${sig(x)}×` : x >= 0.01 ? `${sig(x)}×` : `${x.toPrecision(1)}×`);

const massOf = (v) => M_LO * Math.pow(M_HI / M_LO, v);
const sliderOf = (m) => Math.log(m / M_LO) / Math.log(M_HI / M_LO);

const params = new URLSearchParams(location.search);
let mass = clamp(Number(params.get('m')) || 1, M_LO, M_HI);
let p = still ? 1 : 0;
let playing = !still;

// ---------- the mass scale ----------

const Y0 = 232, Y1 = 22;
const my = (m) => Y0 + (Y1 - Y0) * sliderOf(m);
const EDGES = [[0.013, '13 Jupiters'], [0.08, '0.08 Suns'], [0.5, '0.5'], [2, '2'], [8, '8']];
const KNOWN = [['The Sun', 1], ['Sirius A', 2.06], ['Proxima', 0.12], ['Betelgeuse', 19]];

$('map').innerHTML = `
  <text class="axisTitle" x="2" y="12">mass of the clump</text>
  ${KINDS.map((k) => `<rect class="band" data-kind="${k.id}" x="82" y="${my(k.hi)}" width="16" height="${my(k.lo) - my(k.hi)}" fill="${k.color}" rx="2"/>`).join('')}
  ${EDGES.map(([m, label]) => `<line class="tick" x1="98" x2="104" y1="${my(m)}" y2="${my(m)}"/><text class="edge" x="108" y="${my(m) + 3.5}">${label}</text>`).join('')}
  ${KINDS.map((k) => `<text class="name" data-kind="${k.id}" x="150" y="${(my(k.lo) + my(k.hi)) / 2 + 4}">${k.mapName} <tspan class="edge">${k.classes}</tspan></text>`).join('')}
  ${KNOWN.map(([name, m]) => `<g class="known" data-m="${m}"><circle cx="90" cy="${my(m)}" r="3.2"/><text x="72" y="${my(m) + 3.5}" text-anchor="end">${name}</text></g>`).join('')}
  <text class="edge" x="108" y="${my(0.013) + 15}">below that: a planet</text>
  <line class="hereLine" id="hereLine" x1="78" x2="104"/>
  <circle class="here" id="here" cx="90" r="5"/>`;

function massFromPointer(e) {
  const box = $('map').getBoundingClientRect();
  const y = ((e.clientY - box.top) / box.height) * 250;
  return massOf(clamp((y - Y0) / (Y1 - Y0), 0, 1));
}
let dragging = false;
$('map').addEventListener('pointerdown', (e) => {
  const known = e.target.closest('.known');
  setMass(known ? Number(known.dataset.m) : massFromPointer(e));
  dragging = !known;
  if (dragging) $('map').setPointerCapture(e.pointerId);
});
$('map').addEventListener('pointermove', (e) => { if (dragging) setMass(massFromPointer(e)); });
$('map').addEventListener('pointerup', () => { dragging = false; });

// ---------- the path on the HR diagram ----------

const hx = (T) => 34 + (Math.log10(50000 / T) / Math.log10(50000 / 1000)) * 256;
const hy = (L) => 10 + (Math.min(10.4, Math.log10(1e6 / Math.max(L, 1e-9))) / 10.4) * 150;
const pts = (list) => list.map(([T, L], i) => `${i ? 'L' : 'M'}${hx(T).toFixed(1)},${hy(L).toFixed(1)}`).join('');
const msLine = Array.from({ length: 40 }, (_, i) => { const m = 0.08 * Math.pow(60 / 0.08, i / 39); return [zamsT(m), zamsL(m)]; });
$('track2').innerHTML = `
  <rect class="plot" x="34" y="10" width="256" height="150" rx="3"/>
  <path class="ms" d="${pts(msLine)}"/>
  <text class="lab" x="${hx(9000)}" y="${hy(3e4)}">main sequence</text>
  ${[[30000, '30,000'], [10000, '10,000'], [5000, '5,000'], [2500, '2,500 K']].map(([T, t]) => `<text x="${hx(T)}" y="174" text-anchor="middle">${t}</text>`).join('')}
  ${[[1e4, '10⁴'], [1, '1'], [1e-4, '10⁻⁴']].map(([L, t]) => `<text x="30" y="${hy(L) + 3.5}" text-anchor="end">${t}</text>`).join('')}
  <text x="162" y="187" text-anchor="middle">surface temperature (hotter to the left)</text>
  <text transform="translate(8 85) rotate(-90)" text-anchor="middle">brightness</text>
  <path class="path" id="pathAll"/><path class="done" id="pathDone"/>
  <circle class="here" id="pathHere" r="4.5"/>`;

/** Point a fraction s (0..1) along a track, measured on screen. */
function along(track, s) {
  const xy = track.map(([T, L]) => [hx(T), hy(L)]);
  const lens = xy.slice(1).map((q, i) => Math.hypot(q[0] - xy[i][0], q[1] - xy[i][1]));
  let left = s * lens.reduce((a, b) => a + b, 0);
  const done = [xy[0]];
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i]) {
      const f = lens[i] ? left / lens[i] : 0;
      done.push([xy[i][0] + (xy[i + 1][0] - xy[i][0]) * f, xy[i][1] + (xy[i + 1][1] - xy[i][1]) * f]);
      return done;
    }
    left -= lens[i]; done.push(xy[i + 1]);
  }
  return done;
}

// ---------- panels ----------

let kindKey = '';
function render() {
  const o = outcome(mass), k = o.kind;
  const act = ACT_ENDS.findIndex((end) => p < end);
  const a = ACTS[act < 0 ? 4 : act];

  $('mass').value = sliderOf(mass) * 1000;
  $('massOut').textContent = `${sig(mass)} ${mass === 1 ? 'Sun' : 'Suns'}`;
  $('scrub').value = p * 1000;

  if (kindKey !== k.id) {
    kindKey = k.id;
    $('fate').textContent = k.title;
    $('know').innerHTML = [...k.facts, ...COMMON_FACTS].map((t) => `<li>${t}</li>`).join('');
    $('track').innerHTML = ACTS.map((x, i) => `<div class="seg" style="flex:1 0 0"><span>${i === 4 && k.id === 'bd' ? 'Not quite' : x.name}</span></div>`).join('');
    for (const el of document.querySelectorAll('#map [data-kind]')) el.classList.toggle('on', el.dataset.kind === k.id);
  }
  const failed = k.id === 'bd';
  $('act').textContent = failed && a === ACTS[4] ? 'Not quite a star' : a.name;
  $('actText').textContent = a.text(o);
  $('ageBubble').textContent = failed && a === ACTS[4] ? 'it never ignites' : a.when(o);
  $('ageBubble').style.left = `${p * 100}%`;
  $('ageBubble').dataset.edge = p < 0.14 ? 'l' : p > 0.8 ? 'r' : '';

  $('vMass').innerHTML = suns(mass);
  $('vClass').innerHTML = failed ? k.becomes : `${k.becomes.replace(/ \(class M\)/, '')} <small>spectral class ${o.spectral}</small>`;
  $('vT').innerHTML = `<i class="chip" style="background:${blackbodyCss(o.T)}"></i>${sig(o.T)} K`;
  $('vL').textContent = times(o.L);
  $('vTime').textContent = failed ? 'never ignites' : o.timeText.replace('about ', '');
  $('vShare').textContent = k.share;
  $('examples').innerHTML = failed
    ? 'It never joins the main sequence, so it has no ending to speak of: it only cools.'
    : `<a href="death?m=${sig(mass, 3).replace(/,/g, '')}">How a star of this mass ends</a>.`;

  $('here').setAttribute('cy', my(mass));
  $('hereLine').setAttribute('y1', my(mass)); $('hereLine').setAttribute('y2', my(mass));

  // The protostar appears on the diagram in act 3 and arrives at the end.
  const s = clamp((p - 0.4) / 0.55, 0, 1);
  const done = along(o.track, s);
  $('pathAll').setAttribute('d', pts(o.track));
  $('pathDone').setAttribute('d', done.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(''));
  const [px, py] = done[done.length - 1];
  $('pathHere').setAttribute('cx', px); $('pathHere').setAttribute('cy', py);
  $('pathHere').style.display = p < 0.4 ? 'none' : '';
}

function setMass(m) {
  const before = kindOf(mass);
  mass = clamp(m, M_LO, M_HI);
  if (kindOf(mass) !== before && !still && p >= 1) { p = 0; setPlaying(true); }
  history.replaceState(null, '', `?m=${sig(mass, 3).replace(/,/g, '')}`);
  render();
}
function setPlaying(on) {
  playing = on;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(on));
}
$('mass').addEventListener('input', () => setMass(massOf($('mass').value / 1000)));
$('scrub').addEventListener('input', () => { p = $('scrub').value / 1000; setPlaying(false); render(); });
$('play').addEventListener('click', () => {
  if (!playing && p >= 1) p = 0;
  setPlaying(!playing);
});

// ---------- the sky and the stage ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
camera.rotation.set(-0.15, 4.1, 0, 'YXZ');
const background = createBackground(scene);

const stage = $('stage');
const ctx = stage.getContext('2d');
let W = 0, H = 0;
function resize() {
  const dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
const t0 = last;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const time = (now - t0) / 1000;
  if (playing) {
    p = Math.min(1, p + dt / 24);
    if (p >= 1) setPlaying(false);
    render();
  }
  camera.rotation.y = 4.1 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  ctx.clearRect(0, 0, W, H);
  const o = outcome(mass);
  const [r, g, b] = blackbody(o.T);
  drawBirth(ctx, W, H, {
    color: [r * 255, g * 255, b * 255],
    heft: clamp(Math.log(mass / 0.08) / Math.log(M_HI / 0.08), 0, 1),
    ignites: o.kind.id !== 'bd',
  }, p, still ? 0 : time);
  requestAnimationFrame(frame);
}

setPlaying(playing);
render();
requestAnimationFrame(frame);

window.__birth = { setMass, setP(v) { p = v; setPlaying(false); render(); } };

fadeWhenMore(document.querySelector('.about'));
