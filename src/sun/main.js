// The active Sun: its surface and atmosphere through the 11-year cycle. A Sun to turn and zoom, a chooser for the
// light it is seen in, sliders for the time in the cycle and the cycle's strength, a list of the things to look at
// (choosing one flies there), and a button that sets off a flare.
//
// Address: ?v=<visible|ha|euv|mag|corona>&t=<years, 0..22>&p=<peak sunspot number>, plus &f=<feature id>,
// &r=<a real moment's id>, &c=<a numbered cycle>, &w=<width of view in solar radii>, &tilt=, &az=.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import {
  T_MAX, P_LO, P_HI, W_LO, W_HI, CYCLE, CYCLES, VIEWS, FEATURES, REAL, FACTS, HONEST, LINKS,
  clamp, sunAt, onBall, status, vitals, caption, flareOf, flareCaption, cycleText, riseYears, phaseName,
} from './model.js';
import { DIST, buildSun, drawOverlay, drawChart, drawRecord, chartFrame, recordFrame } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const log10 = Math.log10, RAD = Math.PI / 180;

// What the reader has set. `target` is a place on the Sun to keep in the middle (latitude, longitude, and the id of
// the group or filament it belongs to), or null to look at whatever faces the camera.
const want = { view: 'visible', t: 4.4, P: 160, tilt: 7, az: 0, w: 2.5, feature: null, target: null };
let pick = null, cyclePick = null, playing = false, dirty = true, sun = sunAt(want.t, want.P), spin = 0, flare = null, shownText = '';
const view = (id) => VIEWS.find((x) => x.id === id), feature = (id) => FEATURES.find((x) => x.id === id), real = (id) => REAL.find((x) => x.id === id);

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => `<li>${f}</li>`).join('');
$('links').innerHTML = `${LINKS.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
$('views').innerHTML = VIEWS.map((x) => `<button type="button" data-id="${x.id}" aria-pressed="false">${x.name}</button>`).join('');
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}">${r.name}</button>`).join('');
$('ladder').innerHTML = `<li><button type="button" data-id="" aria-pressed="false"><span>The whole Sun</span><small>1.39 million km wide</small></button></li>${
  FEATURES.map((p) => `<li><button type="button" data-id="${p.id}" aria-pressed="false"><span>${p.name}</span><small>${p.size}</small></button></li>`).join('')}`;

function pickText() {
  const r = real(pick);
  if (r) return `${r.photo ? thumbHtml(r.photo, 'pick') : ''}<b>${r.name}</b><p>${r.text}</p>`;
  if (cyclePick) return cycleText(cyclePick);
  return 'Choose a moment, or click a cycle in the record above, to set the Sun to it. Move the time or the strength and it is let go.';
}

function render() {
  sun = sunAt(want.t, want.P);
  const F = feature(want.feature), Vw = view(want.view);
  for (const b of $('views').children) b.setAttribute('aria-pressed', String(b.dataset.id === want.view));
  for (const li of $('ladder').children) li.firstChild.setAttribute('aria-pressed', String(li.firstChild.dataset.id === (want.feature ?? '')));
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === pick));
  $('t').value = Math.round(want.t * 100); $('p').value = Math.round(want.P);
  $('tOut').textContent = `${sun.tau.toFixed(1)} years · ${want.P < 12 ? 'no spots' : phaseName(sun)}`;
  $('pOut').textContent = want.P < 12 ? `${Math.round(want.P)} · grand minimum` : `${Math.round(want.P)}${want.P > 240 ? ' · very strong' : want.P < 100 ? ' · weak' : ''}`;
  $('play').textContent = playing ? 'Pause' : 'Play'; $('play').setAttribute('aria-pressed', String(playing));
  $('flare').disabled = !sun.regions.some((g) => g.env > 0.4);
  $('name').textContent = F ? F.name : Vw.title;
  $('lit').textContent = F ? `${Vw.name} · ${status(sun)}` : status(sun);
  $('vitals').innerHTML = vitals(sun).map(([k, a, b]) => `<div><dt>${k}</dt><dd>${a}<small>${b}</small></dd></div>`).join('');
  if (!flare) $('then').textContent = caption(want.feature, sun, want.view);
  const key = `${want.feature}|${want.view}`;
  if (key !== shownText) {
    shownText = key;
    $('what').innerHTML = `${F && F.photo ? thumbHtml(F.photo, 'part') : ''}${F ? F.what : Vw.lit}`;
    $('text').textContent = F ? F.text : Vw.text;
    $('facts').innerHTML = F ? F.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') : '';
  }
  $('pick').innerHTML = pickText();
  address();
  dirty = true;
}

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams();
    q.set('v', want.view);
    if (pick) q.set('r', pick); else if (cyclePick) q.set('c', String(cyclePick)); else { q.set('t', want.t.toFixed(2)); q.set('p', String(Math.round(want.P))); }
    if (want.feature) q.set('f', want.feature); else { q.set('w', want.w.toPrecision(3)); q.set('tilt', String(Math.round(want.tilt))); }
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}

// ---------- where to look ----------

const camDir = () => onBall(now.tilt, now.az);
/** The biggest group of spots, preferring the side we are looking at. */
function bestRegion(any = false) {
  const d = camDir();
  let best = null, score = -1;
  for (const g of sun.regions) {
    if (g.env < 0.4) continue;
    const p = onBall(g.lat, g.lon + spin), facing = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
    const s = g.r * g.env * (any ? 1 : 0.4 + 0.6 * Math.max(0, facing));
    if (s > score) { score = s; best = g; }
  }
  return best;
}
/** Turn to the thing a feature is about, and set the width of view it wants. */
function aimAt(F) {
  want.target = null;
  if (!F) { want.w = Math.max(want.w, want.view === 'corona' ? 9 : 2.5); return; }
  want.w = F.w;
  const face = (lat, lon) => { want.tilt = clamp(lat, -80, 80); want.az = nearAngle(lon + spin, want.az); };
  // Stand where the place is seen at the edge: 82 degrees round from it, toward the east.
  // `turn` (degrees off east-west) is the way a filament runs: then stand square to it, to see its arches side on.
  const edge = (lat, lon, turn = null) => {
    const p = new THREE.Vector3(...onBall(lat, lon)), e = new THREE.Vector3(0, 1, 0).cross(p).normalize();
    if (turn !== null) { const n = new THREE.Vector3().copy(p).cross(e); e.multiplyScalar(-Math.sin(turn * RAD)).addScaledVector(n, Math.cos(turn * RAD)); if (e.y * lat > 0) e.negate(); }
    const c = p.multiplyScalar(Math.cos(82 * RAD)).addScaledVector(e, Math.sin(82 * RAD));
    face(Math.asin(clamp(c.y, -1, 1)) / RAD, Math.atan2(c.x, c.z) / RAD);
  };
  if (F.at === 'whole') { want.tilt = 7; } else if (F.at === 'pole') { want.tilt = 58; } else if (F.at === 'quiet') {
    // A patch of plain surface: just off the middle of the disk, away from any group.
    want.target = { lat: clamp(want.tilt + 3, -60, 60), lon: want.az - spin + 4, id: 'quiet' };
  } else if (F.at === 'filament') {
    const f = sun.filaments.filter((x) => x.env > 0.6).sort((a, b) => b.height * b.len - a.height * a.len)[0];
    if (f) { want.target = { lat: f.lat, lon: f.lon, id: f.id }; edge(f.lat, f.lon, f.turn); } else want.w = 3.2;
  } else {
    const g = bestRegion(true);
    if (!g) { want.w = F.at === 'limb' && F.w > 4 ? F.w : 3.2; return; }
    if (F.w < 4) want.target = { lat: g.lat, lon: g.lon, id: g.id };
    if (F.at === 'limb') edge(g.lat, g.lon); else face(g.lat, g.lon);
  }
}
const nearAngle = (a, ref) => a + 360 * Math.round((ref - a) / 360);
/** If the group or filament being watched has faded, find another. */
function keepTarget() {
  const F = feature(want.feature);
  if (!F || !want.target || want.target.id === 'quiet' || flare) return;
  const alive = F.at === 'filament' ? sun.filaments.some((f) => f.id === want.target.id && f.env > 0.2) : sun.regions.some((g) => g.id === want.target.id && g.env > 0.15);
  if (!alive) aimAt(F);
}

function setFeature(id) {
  const F = feature(id);
  want.feature = F ? F.id : null;
  if (F) setView(F.view);
  flare = null;
  aimAt(F);
  if (F && (F.id === 'flares' || F.id === 'cmes')) setTimeout(() => { if (want.feature === F.id) setOff(F.id === 'cmes'); }, still ? 0 : 900);
  render();
}
let fade = 1, shown = want.view;
function setView(id) { if (view(id)) want.view = id; }

/** Set off a flare in the group being watched, or the biggest one in sight. `erupt`: make sure it throws something off. */
function setOff(erupt = false) {
  const g = sun.regions.find((x) => want.target && x.id === want.target.id) || bestRegion();
  if (!g) return;
  playing = false;
  const f = flareOf(g), c = onBall(g.lat, g.lon), tl = g.tilt * RAD;
  const cv = new THREE.Vector3(...c), east = new THREE.Vector3(0, 1, 0).cross(cv).normalize(), north = new THREE.Vector3().copy(cv).cross(east);
  const axis = east.multiplyScalar(Math.cos(tl)).addScaledVector(north, -Math.sin(tl));
  flare = {
    f: erupt ? { ...f, erupts: true } : f, start: performance.now() / 1000, sec: 0, pos: c,
    lead: cv.clone().addScaledVector(axis, g.r * 0.55).normalize().toArray(), follow: cv.clone().addScaledVector(axis, -g.r * 0.6).normalize().toArray(),
    power: clamp(0.45 + 0.3 * (f.logF + 6), 0.4, 1.4),
  };
  // Watch the blast from a width that shows it.
  if ((erupt || want.feature === 'cmes') && want.w < 6) want.w = 11;
  render();
}

function load(id) {
  const r = real(id);
  pick = r ? id : null; cyclePick = null;
  if (!r) { render(); return; }
  setCycle(r.cycle, r.year);
  flare = null; want.feature = r.feature; setView(r.view);
  aimAt(feature(r.feature));
  if (r.feature === 'flares' || r.feature === 'cmes') setTimeout(() => { if (pick === id) setOff(r.feature === 'cmes'); }, still ? 0 : 900);
  render();
}
/** Set the model to a numbered cycle's height, at a real year in it (its peak if none is given). */
function setCycle(n, year) {
  const c = CYCLES.find((x) => x.n === n), next = CYCLES.find((x) => x.n === n + 1);
  if (!c) return;
  want.P = c.peak;
  const rise = riseYears(c.peak), end = next ? next.start : c.start + 11, y = year ?? c.max;
  const tau = y <= c.max ? rise * (y - c.start) / (c.max - c.start) : rise + (CYCLE - rise) * (y - c.max) / (end - c.max);
  // In odd-numbered cycles the leading spots in the north have outward field (as in cycles 23 and 25), which is
  // the model's first cycle; even-numbered ones are its second.
  want.t = clamp(tau, 0, CYCLE - 0.01) + (n % 2 === 0 ? CYCLE : 0);
  sun = sunAt(want.t, want.P);
}
function change(o) { pick = null; cyclePick = null; flare = null; Object.assign(want, o); sun = sunAt(want.t, want.P); keepTarget(); render(); }

$('t').addEventListener('input', () => { playing = false; change({ t: $('t').value / 100 }); });
$('p').addEventListener('input', () => change({ P: Number($('p').value) }));
$('views').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  // A thing chosen in one light can be looked at in another; only the covered Sun needs the wide view.
  setView(b.dataset.id);
  if (b.dataset.id === 'corona' && want.w < 5) { want.target = null; want.w = 9; }
  render();
});
$('ladder').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { playing = false; setFeature(b.dataset.id || null); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) load(b.dataset.id === pick ? null : b.dataset.id); });
$('play').addEventListener('click', () => { playing = !playing; flare = null; render(); });
$('flare').addEventListener('click', () => setOff(false));

// ---------- the charts ----------

const chart = $('chart'), cctx = chart.getContext('2d'), record = $('record'), rctx = record.getContext('2d');
let chartDown = false;
function chartTo(e) { const r = chart.getBoundingClientRect(); playing = false; change({ t: clamp(chartFrame(r.width, r.height).tAt(e.clientX - r.left), 0, T_MAX) }); }
chart.addEventListener('pointerdown', (e) => { chartDown = true; chart.setPointerCapture(e.pointerId); chartTo(e); });
chart.addEventListener('pointermove', (e) => { if (chartDown) chartTo(e); });
for (const type of ['pointerup', 'pointercancel']) chart.addEventListener(type, () => { chartDown = false; });
record.addEventListener('click', (e) => {
  const r = record.getBoundingClientRect(), year = recordFrame(r.width).yAt(e.clientX - r.left);
  const c = [...CYCLES].reverse().find((x) => year >= x.start) ?? CYCLES[0];
  pick = null; flare = null; playing = false; cyclePick = c.n; setCycle(c.n); keepTarget(); render();
});

// ---------- the sky and the Sun ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: true });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(10, 1, 1, 200);
const body = buildSun(scene);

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
  document.body.style.setProperty('--dockH', `${Math.round(dock.height)}px`);
  Object.assign(box, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x0, x1, top: y0, bottom: y1 + 16 });
  box.U = Math.max(60, Math.min((x1 - x0) / 2, (y1 - y0) / 2));
  fitCanvas(chart, cctx); fitCanvas(record, rctx);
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
new ResizeObserver(place).observe(document.querySelector('.dock'));

// The camera stands far off and narrows its view to zoom, so the Sun always looks like a ball seen from a distance.
// It looks at the chosen place on the surface once the view is narrower than the Sun, and at the Sun's center when wide.
const now = { tilt: want.tilt, az: want.az, logW: log10(want.w), look: new THREE.Vector3() };
let pxPerR = 100;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function aim(ease) {
  const Wd = 10 ** now.logW, d = new THREE.Vector3(...camDir());
  pxPerR = 2 * box.U / Wd;
  const onto = 1 - smooth(1.3, 2.8, Wd);
  const goal = want.target ? new THREE.Vector3(...onBall(want.target.lat, want.target.lon + spin)) : d.clone();
  goal.multiplyScalar(onto);
  now.look.lerp(goal, ease);
  camera.position.copy(now.look).addScaledVector(d, DIST);
  camera.up.set(0, 1, 0);
  camera.lookAt(now.look);
  camera.fov = 2 * Math.atan(H * Wd / (4 * box.U * DIST)) / RAD;
  camera.setViewOffset(W, H, W / 2 - box.cx, H / 2 - box.cy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
const pv = new THREE.Vector3();
function project(x, y, z) {
  pv.set(x, y, z);
  const front = pv.dot(new THREE.Vector3(...camDir())) > -0.2;
  pv.project(camera);
  return { x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H, front };
}

// ---------- turning and zooming ----------

const pointers = new Map();
let pinch = 0, held = false;
const setW = (w) => { want.w = clamp(w, W_LO, W_HI); };
stage.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; held = true; });
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) { setW(want.w * pinch / d); now.logW = log10(want.w); render(); }
    pinch = d;
    return;
  }
  // The surface follows the finger: a close view turns the Sun less for the same drag.
  const rate = clamp(57.3 / pxPerR, 0.01, 0.4);
  want.target = null;
  want.az = now.az = now.az - (e.clientX - was[0]) * rate;
  want.tilt = now.tilt = clamp(now.tilt + (e.clientY - was[1]) * rate, -80, 80);
  render();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { pointers.delete(e.pointerId); pinch = 0; held = pointers.size > 0; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  setW(want.w * 10 ** (clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.004 : 0.0016))); now.logW = log10(want.w); render();
}, { passive: false });

// ---------- the loop ----------

// &flare=<seconds> in the address sets off a flare at once and holds it at that moment, for checking the drawing.
let last = 0, holdFlare = null;
function frame(ms) { draw(ms); requestAnimationFrame(frame); }
function draw(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016), ease = still ? 1 : 1 - Math.exp(-dt * 5);
  last = sec;
  if (playing) {
    // Two cycles in about a minute and a half.
    want.t = (want.t + dt * 0.25) % T_MAX; pick = null; cyclePick = null;
    sun = sunAt(want.t, want.P); keepTarget(); render();
  }
  if (flare) {
    flare.sec = holdFlare ?? (still ? 6 : 0) + sec - flare.start;
    const text = flareCaption(flare.f, flare.sec);
    if ($('then').textContent !== text) $('then').textContent = text;
    if (flare && flare.sec > 15) { flare = null; render(); }
    dirty = true;
  }
  // The Sun turns slowly on its own while nothing is being watched closely.
  if (!still && !held && !want.target && !flare && want.w > 2 && !playing) spin += dt * 1.1;
  const gl = log10(want.w);
  if (Math.abs(now.logW - gl) > 0.001) now.logW += (gl - now.logW) * ease; else now.logW = gl;
  if (Math.abs(now.tilt - want.tilt) > 0.02) now.tilt += (want.tilt - now.tilt) * ease; else now.tilt = want.tilt;
  if (Math.abs(now.az - want.az) > 0.02) now.az += (want.az - now.az) * ease; else now.az = want.az;
  // Changing the light: dip to dark, swap, come back.
  if (shown !== want.view) { fade -= dt * 5; if (fade <= 0 || still) { fade = still ? 1 : 0; shown = want.view; } } else if (fade < 1) fade = Math.min(1, fade + dt * 4);

  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim(ease);
  body.update(sun, { view: shown, fade, spin, pxPerR: pxPerR * dpr, time: sec, camera, feature: want.feature, flare: flare ? { ...flare, erupts: flare.f.erupts } : null });
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.render(scene, camera);

  ctx.clearRect(0, 0, W, H);
  drawOverlay(ctx, { box, W: 10 ** now.logW, pxPerR, project, Wpx: W, Hpx: H, shade: 1 - smooth(1.9, 2.6, 10 ** now.logW), solidTop: phone.matches ? Math.max(0, box.top - 30) : 0 });
  if (dirty && W > 0) {
    dirty = false;
    const cr = chart.getBoundingClientRect(), rr = record.getBoundingClientRect();
    if (cr.width) drawChart(cctx, cr.width, cr.height, want.P, want.t, dpr);
    if (rr.width) drawRecord(rctx, rr.width, rr.height, pick ? real(pick).cycle : cyclePick, pick ? real(pick).year : null);
  }
}

// ---------- start ----------

const q = new URLSearchParams(location.search), num = (k) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
if (view(q.get('v'))) want.view = q.get('v');
if (num('t') !== null) want.t = clamp(num('t'), 0, T_MAX);
if (num('p') !== null) want.P = clamp(num('p'), P_LO, P_HI);
if (num('c') && CYCLES.some((c) => c.n === num('c'))) { cyclePick = num('c'); setCycle(cyclePick); }
sun = sunAt(want.t, want.P);
resize();
if (real(q.get('r'))) { const v = q.get('v'); load(q.get('r')); if (view(v)) want.view = v; } else if (feature(q.get('f'))) { const v = q.get('v'); setFeature(q.get('f')); if (view(v)) want.view = v; }
if (num('w')) setW(num('w'));
if (num('tilt') !== null) want.tilt = clamp(num('tilt'), -80, 80);
if (num('az') !== null) want.az = num('az');
if (want.view === 'corona' && !num('w') && !want.feature) want.w = 9;
if (num('flare') !== null) { holdFlare = num('flare'); setOff(want.feature === 'cmes'); }
shown = want.view; now.tilt = want.tilt; now.az = want.az; now.logW = log10(want.w);
render();
fadeWhenMore(document.querySelector('.about'));
requestAnimationFrame(frame);

window.__sun = {
  set(o) { const { feature: f, ...rest } = o; Object.assign(want, rest); if (f !== undefined) setFeature(f); sun = sunAt(want.t, want.P); render(); },
  load, setFeature, setOff,
  get state() { return { ...want, pick, cyclePick, flare: flare && { ...flare.f, sec: flare.sec }, R: sun.R, regions: sun.regions.length }; },
  get sun() { return sun; },
  body, renderer,
  /** Skip the glides and the fade: be where the controls say, now. */
  jump() { now.tilt = want.tilt; now.az = want.az; now.logW = log10(want.w); shown = want.view; fade = 1; aim(1); dirty = true; },
  /** Draw one frame by hand (the preview pane's own frames can stall). */
  frame: draw,
};
