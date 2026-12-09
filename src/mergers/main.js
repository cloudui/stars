// The mergers page: two galaxies sent at each other, every star followed, and four billion years to move through.
//
// Address: ?r=<id of a real pair>, or ?q=<mass ratio>&rp=<first pass, in disk radii>&i1=<degrees>&i2=<degrees>
// plus &t=<million years after first pass> and &c=whose.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import { simulate } from './sim.js';
import { T_END, MYR, FRAME_T, Q_MIN, RP_MIN, RP_MAX, SPINS, HONEST, FACTS, REAL, clamp, spinOf, fmtTime, fmtLy, ratioWords, major, stageAt, outcome, starbirth, vitals, timeFor } from './model.js';
import { buildPair, drawOverlay, drawChart, chartHit, chartTime, WHOSE } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Stars in the full run, and in the rough one shown at once while the full one is worked out.
const N_FULL = phone.matches ? 5000 : 9000, N_ROUGH = 700;

const set = { q: 1, rp: 1.2, i1: 0, i2: 0 };
const want = { t: 14, tilt: 35, az: 20 }, now = { ...want };
let colors = 'seen', pick = null, playing = false, dirty = true, moved = true;
const real = (id) => REAL.find((r) => r.id === id);

// The mass ratio slider is even in the logarithm, so 1 to 20 and 1 to 2 get the same room.
const qOf = (x) => Q_MIN ** (1 - x), xOf = (q) => 1 - Math.log(q) / Math.log(Q_MIN);

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => Array.isArray(f) ? `<li>${thumbHtml(f[1], 'fact')}${f[0]}</li>` : `<li>${f}</li>`).join('');
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}">${r.name}</button>`).join('');
for (const id of ['spin1', 'spin2']) $(id).innerHTML = SPINS.map((s) => `<button type="button" data-i="${s.i}" aria-pressed="false" title="${s.words}">${s.name}</button>`).join('');
$('t').max = T_END;

// ---------- the encounter: a rough run at once, the full one from a worker ----------

let sim = null, stars = null, rough = true, job = 0, key = '';
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
let busy = false, waiting = null, took = 0;   // took: how long the worker's last run was, in ms
worker.onmessage = (e) => {
  busy = false; took = e.data.ms;
  if (waiting) send();
  if (e.data.id !== job) return;
  sim = e.data.sim; rough = false; stars = starbirth(sim, set);
  painted = ''; moved = true; dirty = true;
};
function compute() {
  const k = `${set.q.toFixed(4)} ${set.rp.toFixed(3)} ${set.i1} ${set.i2}`;
  if (k === key) return;
  key = k;
  sim = simulate({ ...set, n: N_ROUGH }); rough = true; stars = starbirth(sim, set);
  painted = ''; moved = true;
  // One run at a time: while the worker is busy only the newest request is kept, so dragging a slider does not
  // queue up dozens of runs that are thrown away as they arrive.
  waiting = { id: ++job, set: { ...set }, n: N_FULL };
  if (!busy) send();
}
function send() { busy = true; worker.postMessage(waiting); waiting = null; }

// ---------- words ----------

function pickText() {
  const r = real(pick);
  if (!r) return 'Choose one to set the encounter and the moment it is seen at. Change a setting and it is let go.';
  return `${r.photo ? thumbHtml(r.photo, 'pick') : ''}<b>${r.name}</b> · ${r.type}, ${r.far}. ${r.text}${r.link ? ` <a href="${r.link[0]}">${r.link[1]}</a>.` : ''}`;
}

function render() {
  compute();
  $('q').value = xOf(set.q);
  $('qOut').textContent = `${ratioWords(set.q)}, ${major(set.q) ? 'major' : 'minor'}`;
  $('rp').value = set.rp;
  $('rpOut').textContent = set.rp < 0.3 ? 'through the middle' : `${fmtLy(set.rp).replace(' light-years', '')} ly apart`;
  const eq = set.q > 0.92;
  $('spin1Name').innerHTML = `<i style="background:${css(WHOSE[0])}"></i>${eq ? 'First disk turns' : 'Main disk turns'}`;
  $('spin2Name').innerHTML = `<i style="background:${css(WHOSE[1])}"></i>${eq ? 'Second disk turns' : 'Companion turns'}`;
  for (const [id, i] of [['spin1', set.i1], ['spin2', set.i2]]) for (const b of $(id).children) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i));
  for (const b of $('colors').children) b.setAttribute('aria-pressed', String(b.dataset.c === colors));
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));
  $('then').textContent = outcome(sim, set);
  $('pick').innerHTML = pickText();
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === pick));
  words(true);
  address();
  dirty = true;
}
const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`;

// The words that follow the time: redrawn a few times a second at most, and only when they change.
let wordsAt = 0, shown = {}, flung = 0;
function words(force = false) {
  const ms = performance.now();
  if (!force && ms - wordsAt < 120) return;
  wordsAt = ms;
  const st = stageAt(sim, set, want.t), put = (id, html, text = false) => { if (shown[id] !== html) { shown[id] = html; if (text) $(id).textContent = html; else $(id).innerHTML = html; } };
  $('t').value = want.t;
  put('tOut', fmtTime(want.t, sim), true);
  put('lit', st.title, true);
  put('text', st.text, true);
  put('vitals', vitals(sim, set, want.t, flung).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''));
}

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (pick) q.set('r', pick);
    else {
      q.set('q', String(Number(set.q.toFixed(3)))); q.set('rp', String(Number(set.rp.toFixed(2)))); q.set('i1', String(set.i1)); q.set('i2', String(set.i2));
      q.set('t', String(Math.round((want.t - (sim.passes[0] ?? 10)) * MYR)));
    }
    if (colors === 'whose') q.set('c', 'whose');
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}

function change(o) { Object.assign(set, o); pick = null; render(); }
function setTime(t) { want.t = clamp(t, 0, T_END); moved = true; words(); address(); }
function load(id) {
  const r = real(id);
  pick = r ? id : null;
  if (r) {
    Object.assign(set, { q: r.q, rp: r.rp, i1: r.i1, i2: r.i2 });
    compute();
    want.t = timeFor(sim, r.at); want.tilt = r.tilt; want.az = r.az; userZoom = 1; playing = false;
    colors = r.colors || 'seen';
  }
  render();
}

$('q').addEventListener('input', () => change({ q: clamp(qOf(Number($('q').value)), Q_MIN, 1) }));
$('rp').addEventListener('input', () => change({ rp: clamp(Number($('rp').value), RP_MIN, RP_MAX) }));
$('t').addEventListener('input', () => { playing = false; setTime(Number($('t').value)); render(); });
$('spin1').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change({ i1: Number(b.dataset.i) }); });
$('spin2').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change({ i2: Number(b.dataset.i) }); });
$('colors').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { colors = b.dataset.c; painted = ''; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) load(b.dataset.id === pick ? null : b.dataset.id); });
$('play').addEventListener('click', () => { if (!playing && want.t >= T_END - 0.01) want.t = 0; playing = !playing; render(); });

// ---------- the chart ----------

const chart = $('chart'), cctx = chart.getContext('2d');
let cw = 0, ch = 0, chartDown = false;
function chartTo(e) { const r = chart.getBoundingClientRect(); playing = false; setTime(chartTime(chartHit(e.clientX - r.left, r.width))); render(); }
chart.addEventListener('pointerdown', (e) => { chartDown = true; chart.setPointerCapture(e.pointerId); chartTo(e); });
chart.addEventListener('pointermove', (e) => { if (chartDown) chartTo(e); });
for (const type of ['pointerup', 'pointercancel']) chart.addEventListener(type, () => { chartDown = false; });

// ---------- the sky and the pair ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);

const FOV = 30, HALF = Math.tan(FOV / 2 * Math.PI / 180);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 1000);
const pairView = buildPair(N_FULL);
for (const m of pairView.meshes) scene.add(m);
const LAYERS = Object.values(pairView.layers);

let W = 0, H = 0, dpr = 1;
const box = { cx: 0, cy: 0, U: 100, bottom: 0 };
function place() {
  const dock = document.querySelector('.dock').getBoundingClientRect();
  let x0, x1, y0, y1;
  if (phone.matches) {
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    x0 = 0; x1 = W; y0 = top + 6; y1 = dock.top - 40;
  } else {
    x0 = document.querySelector('.ident').getBoundingClientRect().right - 10;
    x1 = $('panel').getBoundingClientRect().left - 10;
    y0 = 20; y1 = dock.top - 44;
  }
  box.cx = (x0 + x1) / 2; box.cy = (y0 + y1) / 2; box.bottom = y1 + 14;
  box.U = Math.max(60, Math.min((x1 - x0) / 2, (y1 - y0) / 2));
  const r = chart.getBoundingClientRect();
  if (r.width && (Math.round(r.width) !== cw || Math.round(r.height) !== ch)) {
    cw = Math.round(r.width); ch = Math.round(r.height);
    chart.width = Math.round(cw * dpr); chart.height = Math.round(ch * dpr);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  dirty = true;
}
function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  skyCamera.aspect = camera.aspect = W / H;
  skyCamera.updateProjectionMatrix();
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const l of LAYERS) { l.uniforms.uScale.value = H * dpr / 2 / HALF; l.uniforms.uMin.value = l.min * dpr; l.uniforms.uMax.value = l.max * dpr; }
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', place);
new ResizeObserver(place).observe(chart);
new ResizeObserver(place).observe(document.querySelector('.dock'));

// The view widens and narrows by itself to keep both galaxies in it; the reader's zoom multiplies that.
const ZOOM_LO = 0.35, ZOOM_HI = 4;
let pxPerUnit = 100, reach = 3, userZoom = 1, centers = { a: [0, 0], b: [0, 0], r90: 1.5, r98: 1.5 };
function zoomBy(f) { userZoom = clamp(userZoom * f, ZOOM_LO, ZOOM_HI); dirty = true; }
function aim() {
  pxPerUnit = box.U * 0.92 / reach * userZoom;
  const dist = H / 2 / HALF / pxPerUnit;
  const T = now.tilt * Math.PI / 180, A = now.az * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
  const dy = -Math.sin(T), dz = Math.cos(T), uy = Math.cos(T), uz = Math.sin(T);
  camera.position.set(-s * dy * dist, c * dy * dist, dz * dist);
  camera.up.set(-s * uy, c * uy, uz);
  camera.lookAt(0, 0, 0);
  camera.near = dist * 0.05; camera.far = dist * 20;
  camera.setViewOffset(W, H, W / 2 - box.cx, H / 2 - box.cy, W, H);
  camera.updateProjectionMatrix();
}
const v3 = new THREE.Vector3();
const onScreen = (x, y, z = 0) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };

// ---------- turning ----------

const pointers = new Map();
let pinch = 0;
stage.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; });
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch > 0 && d > 0) zoomBy(d / pinch);
    pinch = d;
    return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  want.az = now.az = now.az - dx * 0.35;
  want.tilt = now.tilt = clamp(now.tilt - dy * 0.35, 0, 90);
  dirty = true;
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { pointers.delete(e.pointerId); pinch = 0; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.005 : 0.0022)));
}, { passive: false });

// ---------- the loop ----------

let last = 0, painted = '', placedT = -1, lit = false;
function frame(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016), ease = still ? 1 : 1 - Math.exp(-dt * 6);
  last = sec;
  if (playing) {
    // The whole encounter in about 45 seconds.
    const next = want.t + dt * T_END / 45;
    if (next >= T_END) { playing = false; want.t = T_END; render(); } else setTime(next);
  }
  for (const k of ['tilt', 'az']) { if (Math.abs(now[k] - want[k]) > 0.01) { now[k] += (want[k] - now[k]) * ease; dirty = true; } else now[k] = want[k]; }
  now.t = want.t;

  // After a major merger the stars that are left grow old: the picture yellows over a billion years or so.
  const since = sim.merged >= 0 ? now.t - sim.merged : -1, aged = major(set.q) && since > 0 ? clamp(since / 18) : 0;
  const pk = `${job} ${rough} ${colors} ${aged.toFixed(2)}`;
  if (pk !== painted) { painted = pk; pairView.paint(sim, colors, aged * 0.8); moved = true; }
  if (moved || now.t !== placedT) {
    moved = false; placedT = now.t; lit = false;
    const f = clamp(Math.round(now.t / FRAME_T), 0, stars.length - 1);
    const got = pairView.place(sim, now.t, stars[f] - 1);
    centers = got; flung = got.flung; dirty = true;
    words();
  }
  // Wide enough for both centers and their disks, and for the tails once there are any.
  const G = sim.galaxies, far = Math.max(Math.hypot(...centers.a) + 1.1 * G[0].disk, Math.hypot(...centers.b) + 1.1 * G[1].disk);
  const settled = since > 0 ? clamp((since - 4) / 10) : 0;
  // Nearly all the light while there are tails to see; once it has settled, the body of the remnant.
  const tails = Math.max(1.5, 1.08 * (centers.r98 + (centers.r90 - centers.r98) * settled));
  const need = Math.min(9, Math.max(far, tails));
  if (Math.abs(reach - need) > 0.004) { reach += (need - reach) * (still ? 1 : 1 - Math.exp(-dt * 3.5)); dirty = true; }



  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim();
  // Brightness depends on how crowded each spot on screen is, so it is set again whenever the stars or the view move.
  if (dirty || !lit) {
    lit = true;
    const T = now.tilt * Math.PI / 180, A = now.az * Math.PI / 180;
    pairView.expose([Math.cos(A), Math.sin(A), 0], [-Math.sin(A) * Math.cos(T), Math.cos(A) * Math.cos(T), Math.sin(T)], pxPerUnit, 1 - 0.65 * clamp((since - 3) / 9));
  }
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.render(scene, camera);

  if (dirty && W > 0) {
    dirty = false;
    ctx.clearRect(0, 0, W, H);
    // A name under each galaxy while they are clearly two.
    const marks = [], f = clamp(Math.round(now.t / FRAME_T), 0, sim.sep.length - 1);
    if (sim.sep[f] * pxPerUnit > 150 && !(sim.merged >= 0 && now.t > sim.merged)) {
      const eq = set.q > 0.92;
      [[centers.a, eq ? 'first' : 'main galaxy', 0], [centers.b, eq ? 'second' : 'companion', 1]].forEach(([c, name, g]) => {
        const [x, y] = onScreen(c[0], c[1]);
        marks.push([x, y + G[g].disk * pxPerUnit * 0.75 + 20, name, colors === 'whose' ? css(WHOSE[g]) : 'rgba(214,222,240,.8)']);
      });
    }
    drawOverlay(ctx, { box, pxPerUnit, marks });
    if (cw > 0) drawChart(cctx, cw, ch, sim, stars, now.t);
  }
  requestAnimationFrame(frame);
}

// The left text ends above the dock, whose height changes as its controls wrap.
new ResizeObserver(([e]) => document.body.style.setProperty('--dockH', `${Math.round(e.target.getBoundingClientRect().height)}px`)).observe(document.querySelector('.dock'));

// ---------- start ----------

const q = new URLSearchParams(location.search), numOf = (k) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
resize();
if (real(q.get('r'))) load(q.get('r'));
else {
  if (numOf('q') !== null) set.q = clamp(numOf('q'), Q_MIN, 1);
  if (numOf('rp') !== null) set.rp = clamp(numOf('rp'), RP_MIN, RP_MAX);
  if (numOf('i1') !== null) set.i1 = spinOf(numOf('i1')).i;
  if (numOf('i2') !== null) set.i2 = spinOf(numOf('i2')).i;
  compute();
  want.t = numOf('t') !== null ? clamp((sim.passes[0] ?? 10) + numOf('t') / MYR, 0, T_END) : (sim.passes[0] ?? 10) + 4;
  render();
}
if (q.get('c') === 'whose') { colors = 'whose'; render(); }
Object.assign(now, want);
fadeWhenMore(document.querySelector('.about'));
requestAnimationFrame(frame);

window.__mergers = {
  set(o) { const s = {}; for (const k of ['q', 'rp', 'i1', 'i2']) if (o[k] !== undefined) s[k] = o[k]; if (Object.keys(s).length) change(s); if (o.t !== undefined) { setTime(o.t); render(); } if (o.tilt !== undefined) want.tilt = o.tilt; if (o.az !== undefined) want.az = o.az; if (o.colors) { colors = o.colors; painted = ''; render(); } },
  load,
  get state() { return { ...set, t: want.t, pick, colors, rough, stage: stageAt(sim, set, want.t).id, merged: sim.merged, passes: sim.passes, flung }; },
  get view() { return { ...now, reach, userZoom, pxPerUnit, took }; },
  get sim() { return sim; },
  renderer, frame,
};
