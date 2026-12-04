// The active galaxies page: a giant black hole being fed. Sliders for its mass and how hard it is fed, a choice
// of jets, a view to zoom from the horizon out to the radio lobes, and the side it is seen from, set by dragging.
// Together they decide what astronomers would call it.
//
// Address: ?r=<id of a real one>, or ?m=<Suns>&f=<share of the limit>&jet=1&tilt=<degrees from the axis>,
// plus &w=<width of view, light-years> or &part=<hole|disk|blr|torus|nlr|galaxy|jets>.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import {
  M_LO, M_HI, LAM_LO, LAM_HI, W_MAX, CLASSES, HONEST, FACTS, REAL, LINKS,
  clamp, nucleus, classify, reasons, vitals, parts, caption, spectrum, fmtLen, fmtMass, fmtLam,
} from './model.js';
import { FOV, HALF, buildNucleus, drawOverlay, drawChart, drawSpectrum, chartHit } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const log10 = Math.log10;

// What the reader has set. `part` and `rel` say where the view is: which rung of the ladder, and how far off it
// (in powers of ten). Kept that way so the view stays on the same part when the mass or the feeding changes.
const want = { m: 1e8, lam: 0.1, jet: false, tilt: 38, az: 25, part: 'disk', rel: 0 };
let pick = null, playing = false, dirty = true, n = nucleus(want), rungs = parts(n), logW = 0, shownCls = '', shownCap = '';
const real = (id) => REAL.find((r) => r.id === id);
const rung = (id) => rungs.find((p) => p.id === id);
const state = () => ({ m: want.m, lam: want.lam, jet: want.jet, ...(pick ? { jetLy: real(pick).jetLy, hostLy: real(pick).hostLy, hostS: real(pick).hostS } : {}) });
const wMin = () => 24 * n.rg;
const wantLogW = () => clamp(log10(rung(want.part).view) + want.rel, log10(wMin()), log10(W_MAX));

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => `<li>${f}</li>`).join('');
$('links').innerHTML = `${LINKS.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}">${r.name}</button>`).join('');
$('ladder').innerHTML = rungs.map((p) => `<li><button type="button" data-id="${p.id}" aria-pressed="false"><span></span><small></small></button></li>`).join('');

const sl = (lo, hi) => ({ get: (el) => 10 ** (log10(lo) + (log10(hi) - log10(lo)) * el.value / 1000), put: (el, x) => { el.value = Math.round(1000 * (log10(x) - log10(lo)) / (log10(hi) - log10(lo))); } });
const SM = sl(M_LO, M_HI), SF = sl(LAM_LO, LAM_HI);

function pickText() {
  const r = real(pick);
  if (!r) return 'Choose one to set its mass, its feeding and the side we see it from. Change any of them and it is let go.';
  return `${r.photo ? thumbHtml(r.photo, 'pick') : ''}<b>${r.name}</b> · ${r.type}, ${r.far}.<dl>${r.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${r.text}${r.link ? ` <a href="${r.link[0]}">${r.link[1]}</a>.` : ''}</p>`;
}

/** The rung the view is nearest, among the parts that are there. */
function nearest(lw) {
  let best = rungs[0], err = 1e9;
  for (const p of rungs) { if (!p.there) continue; const d = Math.abs(log10(p.view) - lw); if (d < err) { err = d; best = p; } }
  return best;
}

function render() {
  n = nucleus(state()); rungs = parts(n);
  if (!rung(want.part).there && !playing) { /* a part that has gone still has its rung, with the reason why */ }
  const cls = classify(n, want.tilt), C = CLASSES[cls], lw = wantLogW();
  SM.put($('m'), want.m); SF.put($('f'), want.lam);
  $('z').value = Math.round(1000 * (lw - log10(wMin())) / (log10(W_MAX) - log10(wMin())));
  $('zOut').textContent = fmtLen(10 ** lw, 1);
  $('mOut').textContent = fmtMass(want.m);
  $('fOut').textContent = fmtLam(want.lam);
  for (const b of $('jets').children) b.setAttribute('aria-pressed', String((b.dataset.jet === '1') === want.jet));
  $('play').textContent = playing ? 'Pause' : 'Fly out';
  $('play').setAttribute('aria-pressed', String(playing));
  $('name').textContent = C.name;
  $('lit').textContent = reasons(n, want.tilt);
  if (shownCls !== cls) { shownCls = cls; $('text').textContent = C.text; }
  $('vitals').innerHTML = vitals(n).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const cap = caption(want.part, n, want.tilt);
  if (cap !== shownCap) { shownCap = cap; $('then').textContent = cap; }
  [...$('ladder').children].forEach((li, i) => {
    const p = rungs[i], b = li.firstChild;
    b.firstChild.textContent = p.name; b.lastChild.textContent = p.size;
    b.classList.toggle('gone', !p.there);
    b.setAttribute('aria-pressed', String(p.id === want.part));
  });
  const sp = spectrum(n, want.tilt);
  $('specText').textContent = sp.said;
  specData = sp;
  $('pick').innerHTML = pickText();
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === pick));
  address();
  dirty = true;
}
let specData = null;

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (pick) q.set('r', pick);
    else { q.set('m', want.m.toPrecision(3)); q.set('f', want.lam.toPrecision(2)); if (want.jet) q.set('jet', '1'); q.set('tilt', String(Math.round(want.tilt))); }
    if (want.rel === 0) q.set('part', want.part); else q.set('w', (10 ** wantLogW()).toPrecision(3));
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}

// `snap` settles on a part's own view when within a hair of it. Only for jumps (the slider, the end of Play): a
// trackpad zooms in many tiny steps, and snapping each one back held the view on the chosen part for good.
function setWidth(lw, snap = false) {
  lw = clamp(lw, log10(wMin()), log10(W_MAX));
  const p = nearest(lw);
  want.part = p.id; want.rel = lw - log10(p.view);
  if (snap && Math.abs(want.rel) < 0.02) want.rel = 0;
}
function load(id) {
  const r = real(id);
  pick = r ? id : null;
  if (r) { Object.assign(want, { m: r.m, lam: r.lam, jet: r.jet, tilt: r.tilt, part: r.part, rel: 0 }); }
  render();
}
function change(o) { pick = null; Object.assign(want, o); render(); }

$('m').addEventListener('input', () => change({ m: SM.get($('m')) }));
$('f').addEventListener('input', () => change({ lam: SF.get($('f')) }));
$('z').addEventListener('input', () => { playing = false; setWidth(log10(wMin()) + (log10(W_MAX) - log10(wMin())) * $('z').value / 1000, true); render(); });
$('jets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change({ jet: b.dataset.jet === '1' }); });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) load(b.dataset.id === pick ? null : b.dataset.id); });
$('ladder').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { playing = false; want.part = b.dataset.id; want.rel = 0; render(); } });
$('play').addEventListener('click', () => {
  if (!playing && wantLogW() > log10(widest()) - 0.05) { setWidth(log10(rung('hole').view), true); logW = wantLogW(); }
  playing = !playing; render();
});
const widest = () => Math.max(...rungs.filter((p) => p.there).map((p) => p.view));

// ---------- the chart ----------

const chart = $('chart'), cctx = chart.getContext('2d'), spec = $('spec'), sctx = spec.getContext('2d');
let chartDown = false;
function chartTo(e) {
  const r = chart.getBoundingClientRect(), hit = chartHit(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  change({ tilt: hit.tilt, lam: clamp(hit.lam, LAM_LO, LAM_HI) });
}
chart.addEventListener('pointerdown', (e) => { chartDown = true; chart.setPointerCapture(e.pointerId); chartTo(e); });
chart.addEventListener('pointermove', (e) => { if (chartDown) chartTo(e); });
for (const type of ['pointerup', 'pointercancel']) chart.addEventListener(type, () => { chartDown = false; });

// ---------- the sky and the nucleus ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 1000);
const nuc = buildNucleus(scene);

let W = 0, H = 0, dpr = 1;
const box = { cx: 0, cy: 0, U: 100, x0: 0, x1: 0, top: 0, bottom: 0 };
const sized = new Map();
function fitCanvas(c, g) {
  const r = c.getBoundingClientRect(), key = `${Math.round(r.width)}x${Math.round(r.height)}x${dpr}`;
  if (!r.width || sized.get(c) === key) return;
  sized.set(c, key);
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function place() {
  const dock = document.querySelector('.dock').getBoundingClientRect();
  let x0, x1, y0, y1;
  if (phone.matches) {
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    $('ladderBox').style.setProperty('--ladderBottom', `${Math.round(innerHeight - dock.top + 8)}px`);
    x0 = 0; x1 = W; y0 = top + 6; y1 = dock.top - 86;
  } else {
    x0 = $('ladderBox').getBoundingClientRect().right + 4;
    x1 = $('panel').getBoundingClientRect().left - 10;
    y0 = 20; y1 = dock.top - 48;
  }
  Object.assign(box, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x0, x1, top: y0, bottom: y1 + 16 });
  box.U = Math.max(60, Math.min((x1 - x0) / 2, (y1 - y0) / 2));
  fitCanvas(chart, cctx); fitCanvas(spec, sctx);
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
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', place);
new ResizeObserver(place).observe(chart);

// The world is one view-width wide: the view's width fills the smaller side of the free space.
const now = { tilt: want.tilt, az: want.az };
let pxPerUnit = 100;
function aim() {
  pxPerUnit = 2 * box.U;
  const dist = H / 2 / HALF / pxPerUnit;
  const T = Math.max(now.tilt, 0.01) * Math.PI / 180, A = now.az * Math.PI / 180;
  camera.position.set(Math.sin(T) * Math.cos(A) * dist, Math.cos(T) * dist, Math.sin(T) * Math.sin(A) * dist);
  camera.up.set(-Math.cos(T) * Math.cos(A), Math.sin(T), -Math.cos(T) * Math.sin(A));
  camera.lookAt(0, 0, 0);
  camera.near = dist * 0.02; camera.far = dist * 50;
  camera.setViewOffset(W, H, W / 2 - box.cx, H / 2 - box.cy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

// ---------- turning and zooming ----------

const pointers = new Map();
let pinch = 0;
stage.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; });
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) { playing = false; setWidth(wantLogW() - log10(d / pinch)); logW = wantLogW(); render(); }
    pinch = d;
    return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  want.az = now.az = now.az + dx * 0.35;
  // Dragging down tips the top toward you: toward looking down the axis.
  want.tilt = now.tilt = clamp(now.tilt - dy * 0.35, 0, 90);
  pick = pick && Math.abs(want.tilt - real(pick).tilt) < 0.5 ? pick : null;
  render();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { pointers.delete(e.pointerId); pinch = 0; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => {
  e.preventDefault(); playing = false;
  setWidth(wantLogW() + clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.004 : 0.0016)); logW = wantLogW(); render();
}, { passive: false });

// ---------- the loop ----------

let last = 0;
function frame(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016), ease = still ? 1 : 1 - Math.exp(-dt * 5);
  last = sec;
  if (playing) {
    // From the horizon to the widest part in about half a minute.
    const top = log10(widest()), next = wantLogW() + dt * (top - log10(rung('hole').view)) / 28;
    if (next >= top) { playing = false; setWidth(top, true); } else setWidth(next);
    logW = wantLogW();
    render();
  }
  const target = wantLogW();
  if (Math.abs(logW - target) > 0.0015) { logW += (target - logW) * ease; dirty = true; } else logW = target;
  if (Math.abs(now.tilt - want.tilt) > 0.02) { now.tilt += (want.tilt - now.tilt) * ease; dirty = true; } else now.tilt = want.tilt;

  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim();
  const view = { W: 10 ** logW, tilt: now.tilt, time: sec, pxPerUnit, pxScale: H * dpr / 2 / HALF, dpr, camera, still };
  nuc.update(n, view);
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.render(scene, camera);

  if (dirty && W > 0) {
    dirty = false;
    ctx.clearRect(0, 0, W, H);
    const names = Object.fromEntries(rungs.map((p) => [p.id, p]));
    drawOverlay(ctx, { box, W: view.W, pxPerUnit, camera, Wpx: W, Hpx: H }, n, now.tilt, names);
    const cr = chart.getBoundingClientRect(), sr = spec.getBoundingClientRect();
    if (cr.width) drawChart(cctx, cr.width, cr.height, state(), want.tilt);
    if (sr.width && specData) drawSpectrum(sctx, sr.width, sr.height, specData);
  }
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search), num = (k) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
if (real(q.get('r'))) { const r = real(q.get('r')); pick = r.id; Object.assign(want, { m: r.m, lam: r.lam, jet: r.jet, tilt: r.tilt, part: r.part }); } else {
  if (num('m')) want.m = clamp(num('m'), M_LO, M_HI);
  if (num('f')) want.lam = clamp(num('f'), LAM_LO, LAM_HI);
  want.jet = q.get('jet') === '1';
  if (num('tilt') !== null) want.tilt = clamp(num('tilt'), 0, 90);
}
n = nucleus(state()); rungs = parts(n);
if (rung(q.get('part'))) { want.part = q.get('part'); want.rel = 0; }
if (num('w')) setWidth(log10(num('w')));
now.tilt = want.tilt;
logW = wantLogW();
resize();
render();
fadeWhenMore(document.querySelector('.about'));
requestAnimationFrame(frame);

window.__active = {
  set(o) {
    const { w, part, az, ...rest } = o;
    if (Object.keys(rest).length) { pick = null; Object.assign(want, rest); n = nucleus(state()); rungs = parts(n); }
    if (part) { want.part = part; want.rel = 0; }
    if (w) setWidth(log10(w));
    if (az !== undefined) want.az = now.az = az;
    render();
  },
  load,
  get state() { return { ...want, pick, cls: classify(n, want.tilt), w: 10 ** wantLogW() }; },
  get view() { return { ...now, w: 10 ** logW }; },
  get n() { return n; },
  nuc, renderer,
  /** Skip the glide: be where the controls say, now. */
  jump() { logW = wantLogW(); now.tilt = want.tilt; dirty = true; },
  frame,
};
