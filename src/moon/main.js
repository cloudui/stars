// The Sun, Earth and Moon: one real moment between 1900 and 2100, seen from outside or from Earth. A slider and
// Play move the time; a list of things to look at (phases, near and far, the wobble, the tilt, the two kinds of
// eclipse from space and from the ground, tides) chooses where the picture is seen from.
//
// Address: ?d=<2024-04-08T18:17, UTC>&f=<feature id>&s=<hours|days|month|year>, or ?r=<a real moment's id>, plus
// &w=<width in Earth radii>&tilt=&az= (from outside) or &deg=<width in degrees> (from Earth).

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import { moonShadow, syzygies, jdOfUnix } from './ephem.js';
import {
  W_LO, W_HI, DEG_LO, DEG_HI, JD_LO, JD_HI, WHOLE, FEATURES, REAL, FACTS, HONEST, LINKS,
  clamp, moment, status, vitals, caption, eclipseText, dateText, seek, dateOf, jdOf, at,
} from './model.js';
import { buildSystem, toScene, drawOverlay, drawSeasons, drawMonth, seasonFrame, monthFrame } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const log10 = Math.log10, RAD = Math.PI / 180, TAU = Math.PI * 2;
const two = (n) => String(n).padStart(2, '0');

// The slider covers a stretch of time either side of an anchor; Play runs at a matching speed (days a second).
const SCALES = [
  { id: 'hours', name: 'Hours', half: 0.2, rate: 1 / 360, hint: '4 minutes a second' },
  { id: 'days', name: 'Days', half: 2, rate: 1 / 12, hint: '2 hours a second' },
  { id: 'month', name: 'A month', half: 16, rate: 1.5, hint: '1.5 days a second' },
  { id: 'year', name: 'A year', half: 190, rate: 12, hint: '12 days a second' },
];
const SCALE_OF = { phases: 'month', size: 'month', face: 'month', tilt: 'month', shadow: 'hours', ground: 'hours', lunar: 'hours', tides: 'month' };

const want = { jd: clamp(jdOfUnix(Date.now()), JD_LO, JD_HI), feature: null, scale: 'month', cam: { ...WHOLE.cam } };
let anchor = want.jd, pick = null, playing = false, dirty = true, m = moment(want.jd), shownText = '', site = null;
const feature = (id) => FEATURES.find((x) => x.id === id), real = (id) => REAL.find((x) => x.id === id), scale = () => SCALES.find((x) => x.id === want.scale);
const inside = (cam) => 'from' in cam;
const kind = (cam) => (inside(cam) ? `${cam.from}-${cam.to}` : 'out');

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => `<li>${f}</li>`).join('');
$('links').innerHTML = `${LINKS.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
$('scales').innerHTML = SCALES.map((x) => `<button type="button" data-id="${x.id}" aria-pressed="false" title="The slider covers ${x.name.toLowerCase()}; Play runs ${x.hint}">${x.name}</button>`).join('');
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}">${r.name}</button>`).join('');
$('ladder').innerHTML = [WHOLE, ...FEATURES].map((p) => `<li><button type="button" data-id="${p.id ?? ''}" aria-pressed="false"><span>${p.name}</span><small>${p.size}</small></button></li>`).join('');

// ---------- the place the ground view is seen from ----------

const solarTest = Object.assign((e) => e.eclipse && e.eclipse.body === 'sun', { useMid: true });
const centralTest = Object.assign((e) => e.eclipse && e.eclipse.body === 'sun' && e.eclipse.type !== 'partial', { useMid: true });
const lunarTest = Object.assign((e) => e.eclipse && e.eclipse.body === 'moon' && e.eclipse.type !== 'penumbral', { useMid: true });
const anyTest = Object.assign((e) => e.eclipse && e.eclipse.type !== 'penumbral', { useMid: true });
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The spot on Earth where the solar eclipse nearest in time is deepest: a fixed place, carried round as Earth turns. */
function findSite(jd) {
  const e = [seek(jd - 1e-3, 1, solarTest), seek(jd, -1, solarTest)].filter(Boolean).sort((p, q) => Math.abs(p.eclipse.jd - jd) - Math.abs(q.eclipse.jd - jd))[0];
  if (!e) return null;
  if (site && site.mid === e.eclipse.jd) return site;
  const s = at(e.eclipse.jd), p0 = moonShadow(s).spot, eps = s.obliquity * RAD, th = s.gmst * RAD;
  const pole = [0, Math.sin(eps), Math.cos(eps)], gx = [Math.cos(th), Math.sin(th) * Math.cos(eps), -Math.sin(th) * Math.sin(eps)];
  site = { mid: e.eclipse.jd, p0, pole, lat: Math.asin(clamp(dot(p0, pole), -1, 1)) / RAD, lon: Math.atan2(dot(p0, cross(pole, gx)), dot(p0, gx)) / RAD };
  return site;
}
function sitePos(jd) {
  const a = (jd - site.mid) * TAU * 1.00273790935, p = site.p0, k = site.pole, c = Math.cos(a), sn = Math.sin(a), kx = cross(k, p), kd = dot(k, p);
  return p.map((v, i) => v * c + kx[i] * sn + k[i] * kd * (1 - c));
}

// ---------- the panels ----------

let yearShown = 0;
function yearList() {
  const y = dateOf(want.jd).y;
  if (y === yearShown) return;
  yearShown = y;
  const list = syzygies(jdOf(y, 1, 1), jdOf(y + 1, 1, 1)).filter((e) => e.eclipse);
  $('yearHead').textContent = `Eclipses of ${y}`;
  $('year').innerHTML = list.map((e) => `<button type="button" data-jd="${e.eclipse.jd}" data-f="${e.eclipse.body === 'moon' ? 'lunar' : e.eclipse.type === 'partial' ? 'shadow' : 'ground'}">${eclipseText(e)}</button>`).join('');
}
function pickText() {
  const r = real(pick);
  if (r) return `${r.photo ? thumbHtml(r.photo, 'pick') : ''}<b>${r.name}</b><p>${r.text}</p>`;
  return 'Choose a moment to go to it. Move the time and it is let go.';
}

function render() {
  m = moment(want.jd);
  const F = feature(want.feature) ?? WHOLE, sc = scale();
  if (Math.abs(want.jd - anchor) > sc.half) anchor = clamp(want.jd + (want.jd > anchor ? 1 : -1) * sc.half * 0.8, JD_LO + sc.half, JD_HI - sc.half);
  for (const b of $('scales').children) b.setAttribute('aria-pressed', String(b.dataset.id === want.scale));
  for (const li of $('ladder').children) li.firstChild.setAttribute('aria-pressed', String(li.firstChild.dataset.id === (want.feature ?? '')));
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === pick));
  $('t').value = Math.round((want.jd - anchor) / sc.half * 1000);
  $('tOut').textContent = dateText(want.jd);
  const d = dateOf(want.jd);
  if (document.activeElement !== $('date')) $('date').value = `${d.y}-${two(d.m)}-${two(d.d)}`;
  $('play').textContent = playing ? 'Pause' : 'Play'; $('play').setAttribute('aria-pressed', String(playing));
  $('name').textContent = F.title;
  $('lit').textContent = `${dateText(want.jd)} · ${status(m)}`;
  $('then').textContent = caption(want.feature, m);
  $('vitals').innerHTML = vitals(m).map(([k, a, b]) => `<div><dt>${k}</dt><dd>${a}<small>${b}</small></dd></div>`).join('');
  if (shownText !== String(want.feature)) {
    shownText = String(want.feature);
    $('what').textContent = F.what;
    $('text').textContent = F.text;
    $('facts').innerHTML = F.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  yearList();
  const html = pickText();
  if ($('pick').dataset.shown !== (pick ?? '')) { $('pick').dataset.shown = pick ?? ''; $('pick').innerHTML = html; }
  if (want.cam.from === 'spot') findSite(want.jd);
  address();
  dirty = true;
}

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams(), d = dateOf(want.jd), c = want.cam;
    if (pick) q.set('r', pick); else { q.set('d', `${d.y}-${two(d.m)}-${two(d.d)}T${two(d.h)}:${two(d.min)}`); if (want.feature) q.set('f', want.feature); q.set('s', want.scale); }
    if (inside(c)) q.set('deg', c.deg.toPrecision(3)); else { q.set('w', c.w.toPrecision(3)); q.set('tilt', String(Math.round(c.tilt))); q.set('az', String(Math.round(c.az))); }
    const url = new URL(location.href); url.search = q.toString().replace(/%3A/g, ':');
    history.replaceState(null, '', url);
  }, 250);
}

function setJd(jd, keep = false) { want.jd = clamp(jd, JD_LO, JD_HI); if (!keep) pick = null; }
function setScale(id) { if (SCALES.some((x) => x.id === id)) { want.scale = id; anchor = clamp(want.jd, JD_LO + scale().half, JD_HI - scale().half); } }
/** Choose what to look at. `jump`: an eclipse view with no eclipse going on moves to the next one. */
function setFeature(id, jump = true) {
  const F = feature(id);
  want.feature = F ? F.id : null;
  want.cam = { ...(F ?? WHOLE).cam };
  if (jump && F && F.needs) {
    const on = F.needs === 'sun' ? m.solar === 'total' || m.solar === 'annular' : m.lunar === 'total' || m.lunar === 'partial';
    if (!on) { const e = seek(want.jd - 1e-3, 1, F.needs === 'sun' ? centralTest : lunarTest); if (e) { setJd(e.eclipse.jd); playing = false; } }
  }
  // A shadow that only grazes a pole is watched from above that pole.
  if (F && F.id === 'shadow') { const ms = moment(want.jd).ms; if (ms.ahead && ms.gamma > 0.85) want.cam.tilt = ms.signed > 0 ? 52 : -52; }
  setScale(SCALE_OF[id] ?? 'month');
  render();
}
function load(id) {
  const r = real(id);
  if (!r) { pick = null; render(); return; }
  playing = false;
  setJd(r.jd); m = moment(want.jd);
  setFeature(r.feature, false);
  pick = id;
  render();
}
function go(what) {
  playing = false;
  const F = feature(want.feature), test = F && F.needs === 'sun' ? solarTest : F && F.needs === 'moon' ? lunarTest : anyTest;
  let e = null;
  if (what === 'now') { setJd(jdOfUnix(Date.now())); } else if (what === 'new' || what === 'full') { e = seek(want.jd, 1, (x) => x.kind === what); if (e) setJd(e.jd); } else {
    e = seek(want.jd + (what === 'eclipse+' ? 1e-3 : -1e-3), what === 'eclipse+' ? 1 : -1, test);
    if (e) setJd(e.eclipse.jd);
  }
  anchor = clamp(want.jd, JD_LO + scale().half, JD_HI - scale().half);
  render();
}

$('t').addEventListener('input', () => { playing = false; setJd(anchor + $('t').value / 1000 * scale().half); render(); });
$('date').addEventListener('change', () => {
  const [y, mo, d] = $('date').value.split('-').map(Number), was = dateOf(want.jd);
  if (y >= 1900 && y < 2100 && mo && d) { playing = false; setJd(jdOf(y, mo, d, was.h, was.min)); anchor = want.jd; render(); }
});
$('scales').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setScale(b.dataset.id); render(); } });
$('jumps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.go); });
$('ladder').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { pick = null; setFeature(b.dataset.id || null); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) load(b.dataset.id === pick ? null : b.dataset.id); });
$('year').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  playing = false; setJd(Number(b.dataset.jd)); m = moment(want.jd); setFeature(b.dataset.f, false);
});
$('play').addEventListener('click', () => { playing = !playing; render(); });

// ---------- the charts ----------

const chart = $('chart'), cctx = chart.getContext('2d'), month = $('month'), mctx = month.getContext('2d');
let chartJd = want.jd;
function dragOn(el, start, to) {
  let f = null;
  const move = (e) => { const r = el.getBoundingClientRect(); playing = false; setJd(f.tAt(e.clientX - r.left)); render(); };
  el.addEventListener('pointerdown', (e) => { const r = el.getBoundingClientRect(); f = start(r.width, r.height); el.setPointerCapture(e.pointerId); move(e); });
  el.addEventListener('pointermove', (e) => { if (f) move(e); });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { if (f) { f = null; to(); } });
  return () => f !== null;
}
const chartHeld = dragOn(chart, (w, h) => seasonFrame(w, h, chartJd), () => { anchor = clamp(want.jd, JD_LO + scale().half, JD_HI - scale().half); render(); });
dragOn(month, (w, h) => monthFrame(w, h, m), () => {});

// ---------- the sky and the bodies ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: true });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(10, 1, 1, 200);
const body = buildSystem(scene, () => { dirty = true; });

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
  fitCanvas(chart, cctx); fitCanvas(month, mctx);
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

// From outside the camera stands far off and narrows its view to zoom, so nothing is distorted; from Earth it
// stands at Earth's center, or at a place on the ground, and looks at the Moon or the Sun.
const DIST = 3000;
let shown = { ...want.cam }, fade = 1, pxPerUnit = 1, light = 1, down = false;
const now = { tilt: shown.tilt, az: shown.az, logW: log10(shown.w), logDeg: 0 };
const refLon = (frame) => (frame === 'node' ? m.node : m.lonS);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sunV = new THREE.Vector3(), moonV = new THREE.Vector3(), tmp = new THREE.Vector3();
function aim() {
  toScene(m.sun, sunV); toScene(m.moon, moonV);
  camera.up.set(0, 1, 0);
  down = false;
  if (inside(shown)) {
    const deg = 10 ** now.logDeg;
    if (shown.from === 'spot' && site) { const p = sitePos(want.jd); toScene(p, camera.position).multiplyScalar(1.0002); down = dot(p, m.sun) < 0; } else camera.position.set(0, 0, 0);
    camera.lookAt(shown.to === 'sun' ? sunV : moonV);
    pxPerUnit = 2 * box.U / deg;
    camera.fov = 2 * Math.atan(Math.tan(deg / 2 * RAD) * H / (2 * box.U)) / RAD;
    camera.near = 0.5; camera.far = 40000;
  } else {
    const Wd = 10 ** now.logW, lon = (refLon(shown.frame) + now.az) * RAD, lat = now.tilt * RAD;
    toScene([Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], camera.position).multiplyScalar(DIST);
    camera.lookAt(0, 0, 0);
    pxPerUnit = 2 * box.U / Wd;
    camera.fov = 2 * Math.atan(H * Wd / (4 * box.U * DIST)) / RAD;
    camera.near = DIST - 500; camera.far = DIST + 500;
  }
  camera.setViewOffset(W, H, W / 2 - box.cx, H / 2 - box.cy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function project(v) {
  tmp.copy(v).project(camera);
  return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, ok: tmp.z > -1 && tmp.z < 1 };
}
/** Take up the wanted camera at once (used at the dark middle of a change of viewpoint). */
function snap() {
  const c = want.cam;
  shown = { ...c };
  if (inside(c)) now.logDeg = log10(c.deg); else { now.tilt = c.tilt; now.az = c.az; now.logW = log10(c.w); }
}

// ---------- turning, zooming, and dragging time ----------

const pointers = new Map();
let pinch = 0;
function zoom(k) {
  const c = want.cam;
  if (inside(c)) { c.deg = clamp(c.deg * k, DEG_LO, DEG_HI); now.logDeg = log10(c.deg); } else { c.w = clamp(c.w * k, W_LO, W_HI); now.logW = log10(c.w); }
  render();
}
stage.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; });
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(pinch / d);
    pinch = d;
    return;
  }
  const c = want.cam;
  if (inside(c)) {
    // Seen from Earth there is nothing to turn: dragging sideways moves the time.
    playing = false; setJd(want.jd + (e.clientX - was[0]) / (2 * box.U) * scale().half * 0.6);
  } else {
    c.az = now.az = now.az - (e.clientX - was[0]) * 0.3;
    c.tilt = now.tilt = clamp(now.tilt + (e.clientY - was[1]) * 0.3, -89, 89);
  }
  render();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { pointers.delete(e.pointerId); pinch = 0; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(10 ** (clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.004 : 0.0016))); }, { passive: false });

// ---------- the loop ----------

let last = 0;
function frame(ms) { draw(ms); requestAnimationFrame(frame); }
function draw(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016), ease = still ? 1 : 1 - Math.exp(-dt * 5);
  last = sec;
  if (playing) {
    setJd(want.jd + dt * scale().rate);
    if (want.jd >= JD_HI) playing = false;
    render();
  }
  // A change of viewpoint (outside to Earth, or the Moon to the Sun): dip to dark, swap, come back.
  const c = want.cam;
  if (kind(c) !== kind(shown) || (!inside(c) && c.frame !== shown.frame)) {
    fade -= dt * 5;
    if (fade <= 0 || still) { fade = still ? 1 : 0; snap(); }
  } else {
    if (fade < 1) fade = Math.min(1, fade + dt * 4);
    const glide = (k, to) => { if (Math.abs(now[k] - to) > 1e-3) now[k] += (to - now[k]) * ease; else now[k] = to; };
    if (inside(c)) glide('logDeg', log10(c.deg)); else { glide('logW', log10(c.w)); glide('tilt', c.tilt); glide('az', c.az); }
  }

  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim();
  const ins = inside(shown), Wd = 10 ** now.logW;
  const out = body.update(m, {
    camera, inside: ins, ground: ins && shown.from === 'spot' ? clamp((dot(sitePosOr(), unitSun()) + 0.1) / 0.2) : 0,
    tides: !ins && want.feature === 'tides' ? 1 : 0, guides: ins ? 0 : smooth(9, 22, Wd),
    sky: { x: box.cx * dpr, y: (H - box.cy) * dpr, r: Math.min(box.U * 1.7, Math.max(box.x1 - box.x0, box.bottom - box.top) / 2) * dpr },
  });
  light = out.light;
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.clearDepth();
  renderer.render(scene, camera);

  ctx.clearRect(0, 0, W, H);
  drawOverlay(ctx, {
    box, m, feature: want.feature, inside: ins, project, eye: camera.position, pxPerUnit, sunV, moonV, light, phone: phone.matches,
    spot: ins && shown.from === 'spot' && site ? { lat: site.lat, lon: site.lon, down } : null,
  });
  if (fade < 1) { ctx.fillStyle = `rgba(3,4,10,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
  if (dirty && W > 0) {
    dirty = false;
    if (!chartHeld()) chartJd = want.jd;
    const cr = chart.getBoundingClientRect(), mr = month.getBoundingClientRect();
    if (cr.width) drawSeasons(cctx, cr.width, cr.height, chartJd, dpr, want.jd);
    if (mr.width) drawMonth(mctx, mr.width, mr.height, m);
  }
}
const sitePosOr = () => (site ? sitePos(want.jd) : [0, 0, 1]);
const unitSun = () => { const l = Math.hypot(...m.sun); return m.sun.map((v) => v / l); };

// ---------- start ----------

const q = new URLSearchParams(location.search), num = (k) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
const dm = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?$/.exec(q.get('d') ?? '');
if (dm) setJd(jdOf(+dm[1], +dm[2], +dm[3], +(dm[4] ?? 12), +(dm[5] ?? 0)));
m = moment(want.jd);
resize();
if (real(q.get('r'))) load(q.get('r')); else if (feature(q.get('f'))) setFeature(q.get('f'), !dm);
if (q.get('s')) setScale(q.get('s'));
if (inside(want.cam)) { if (num('deg')) want.cam.deg = clamp(num('deg'), DEG_LO, DEG_HI); } else {
  if (num('w')) want.cam.w = clamp(num('w'), W_LO, W_HI);
  if (num('tilt') !== null) want.cam.tilt = clamp(num('tilt'), -89, 89);
  if (num('az') !== null) want.cam.az = num('az');
}
anchor = clamp(want.jd, JD_LO + scale().half, JD_HI - scale().half);
snap();
render();
fadeWhenMore(document.querySelector('.about'));
requestAnimationFrame(frame);

window.__moon = {
  set(o) { const { feature: f, jd, cam, ...rest } = o; if (jd !== undefined) setJd(jd); if (f !== undefined) setFeature(f, false); if (cam) Object.assign(want.cam, cam); Object.assign(want, rest); render(); },
  load, setFeature, go, jdOf,
  get state() { return { ...want, pick, playing, date: dateText(want.jd), solar: m.solar, lunar: m.lunar, light, site }; },
  get m() { return m; },
  body, renderer, camera,
  /** Skip the glide and the fade: be where the controls say, now. */
  jump() { snap(); fade = 1; dirty = true; },
  /** Draw one frame by hand (the preview pane's own frames can stall). */
  frame: draw,
};
