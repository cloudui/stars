// The kinds-of-galaxy page: one slider along Hubble's tuning fork, a chooser for the bar, a galaxy to turn,
// and real galaxies that set all three.
//
// Address: ?g=<id of a real galaxy>, or ?s=<0..13>&bar=0|0.5|1&tilt=<degrees from face-on>.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { S_MAX, FAMILIES, HONEST, FACTS, REAL, MILKY_WAY_WIDTH, clamp, recipe, classOf, seenAs, trends } from './model.js';
import { thumbHtml } from '../photo.js';
import { buildGalaxy, drawOverlay, drawFork, forkHit } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const want = { s: 10.5, bar: 0, tilt: 35, az: 20 }, now = { ...want };
let pick = null, playing = false, dirty = true, shown = '';
const real = (id) => REAL.find((r) => r.id === id);

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => `<li>${f}</li>`).join('');
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}">${r.name}</button>`).join('');
$('meters').innerHTML = trends(0).map((t) => `<div class="meter ${t.id}" data-id="${t.id}"><span>${t.name} <em></em></span><i><b></b></i></div>`).join('');

const ly = (x) => `${Number(x.toPrecision(2)).toLocaleString('en-US')} light-years`;

function pickText() {
  const r = real(pick);
  if (!r) return 'Choose one to see where it sits on the fork, tilted the way we see it. Change the class and it is let go.';
  const size = r.width ? ` About ${ly(r.width)} across${r.id === 'mw' ? '' : r.width < MILKY_WAY_WIDTH / 1.3 ? `, ${r.width < MILKY_WAY_WIDTH / 2.5 ? `a ${ratio(MILKY_WAY_WIDTH / r.width)} of the Milky Way’s width` : 'smaller than the Milky Way'}` : r.width > MILKY_WAY_WIDTH * 1.2 ? ', wider than the Milky Way' : ', about the Milky Way’s width'}.` : '';
  return `${r.photo ? thumbHtml(r.photo, 'pick') : ''}<b>${r.name}</b> · ${r.type}, ${r.far}.${size} ${r.text}${r.link ? ` <a href="${r.link[0]}">${r.link[1]}</a>.` : ''}`;
}
const ratio = (x) => (x > 12 ? 'fifteenth' : x > 7 ? 'tenth' : x > 4.5 ? 'fifth' : x > 3.5 ? 'quarter' : 'third');

function render() {
  const c = classOf(want.s, want.bar), fam = FAMILIES[c.family];
  $('s').value = want.s;
  $('sOut').textContent = `${c.symbol}, ${c.words}`;
  // An elliptical has no bar: the chooser is switched off, and looks it, until the slider reaches S0.
  const noBars = want.s < 7.5;
  $('bars').classList.toggle('off', noBars);
  $('bars').title = noBars ? 'Ellipticals have no bar. The fork divides into barred and unbarred after S0.' : '';
  for (const b of $('bars').children) { b.setAttribute('aria-pressed', String(!noBars && Number(b.dataset.bar) === want.bar)); b.disabled = noBars; }
  for (const b of $('views').children) b.setAttribute('aria-pressed', String(want.tilt === (b.dataset.view === 'above' ? 0 : 90)));
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));
  $('lit').textContent = `${c.symbol} · ${fam.title}`;
  if (shown !== c.family) {
    shown = c.family;
    $('text').textContent = fam.text;
    $('vitals').innerHTML = fam.vitals.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('links').innerHTML = `${fam.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
  }
  angleText();
  for (const t of trends(want.s)) {
    const el = $('meters').querySelector(`[data-id="${t.id}"]`);
    el.querySelector('em').textContent = t.text;
    el.querySelector('b').style.left = `${(clamp(t.at) * 100).toFixed(1)}%`;
  }
  $('pick').innerHTML = pickText();
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === pick));
  address();
  dirty = true;
}

/** For an elliptical: what its number would be from where the reader is looking. */
let angleShown = '';
function angleText() {
  let text = '';
  if (want.s < 7.5) {
    const q = recipe(want.s, 0).q, seen = seenAs(q, now.tilt), truly = Math.min(7, Math.round(want.s));
    text = seen === truly ? `From this side it shows its full flattening: E${truly}. Turn it toward face-on and it looks rounder.`
      : `From this angle it would be classed E${seen}. Seen from the side, its true shape is E${truly}.`;
    if (truly === 0) text = 'A true ball looks the same from every side: E0.';
    // A real one: the catalog's number is the outline, and nobody knows the true shape behind it.
    else if (pick && seen === truly) text = `E${truly} is the outline we see. Its true shape is not known: a flatter galaxy tipped toward us would look the same. Here it is drawn from the side.`;
    if (!pick) text += ' Ellipticals have no bar, so that choice is off until S0.';
  }
  if (text !== angleShown) { angleShown = text; $('then').textContent = text; $('then').hidden = !text; }
}

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (pick) q.set('g', pick);
    else { q.set('s', String(Math.round(want.s * 100) / 100)); if (want.bar) q.set('bar', String(want.bar)); q.set('tilt', String(Math.round(want.tilt))); }
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}

function setClass(s, bar = want.bar) {
  want.s = clamp(s, 0, S_MAX); want.bar = bar; pick = null;
  render();
}
function load(id) {
  const r = real(id);
  pick = r ? id : null;
  // A real galaxy is shown whole, with the Milky Way's ring beside it, so the reader's zoom starts over.
  if (r) { want.s = r.s; want.bar = r.bar; want.tilt = r.tilt; userZoom = 1; }
  render();
}

$('s').addEventListener('input', () => { playing = false; setClass(Number($('s').value)); });
$('bars').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) setClass(want.s, Number(b.dataset.bar)); });
$('views').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { want.tilt = b.dataset.view === 'above' ? 0 : 90; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) load(b.dataset.id === pick ? null : b.dataset.id); });
$('play').addEventListener('click', () => { if (!playing && want.s >= S_MAX) want.s = 0; playing = !playing; pick = null; render(); });

// ---------- the fork ----------

const fork = $('fork'), fctx = fork.getContext('2d');
let fw = 0, fh = 0, forkDown = false;
function forkTo(e) {
  const r = fork.getBoundingClientRect(), hit = forkHit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  playing = false;
  setClass(hit.s, hit.s < 7.5 ? want.bar : hit.bar);
}
fork.addEventListener('pointerdown', (e) => { forkDown = true; fork.setPointerCapture(e.pointerId); forkTo(e); });
fork.addEventListener('pointermove', (e) => { if (forkDown) forkTo(e); });
for (const type of ['pointerup', 'pointercancel']) fork.addEventListener(type, () => { forkDown = false; });

// ---------- the sky and the galaxy ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);

const FOV = 30, HALF = Math.tan(FOV / 2 * Math.PI / 180);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 1000);
const galaxy = buildGalaxy();
scene.add(galaxy.group);
const NAMES = ['soft', 'dust', 'sharp'];

let W = 0, H = 0, dpr = 1;
const box = { cx: 0, cy: 0, U: 100, bottom: 0, fit: 100, top: 0 };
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
  box.U = Math.max(60, Math.min((x1 - x0) / 2 * (phone.matches ? 1.1 : 1.04), (y1 - y0) / 2));
  box.fit = Math.min((x1 - x0) / 2 - (phone.matches ? 6 : -8), (y1 - y0) / 2 - 16); box.top = y0;
  const r = fork.getBoundingClientRect();
  if (r.width && (Math.round(r.width) !== fw || Math.round(r.height) !== fh)) {
    fw = Math.round(r.width); fh = Math.round(r.height);
    fork.width = Math.round(fw * dpr); fork.height = Math.round(fh * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  for (const k of NAMES) {
    const l = galaxy.layers[k];
    l.uniforms.uScale.value = H * dpr / 2 / HALF;
    l.uniforms.uMin.value = l.min * dpr; l.uniforms.uMax.value = l.max * dpr;
  }
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', place);
new ResizeObserver(place).observe(fork);

// The galaxy's bright part is about 1.1 units from its middle; it is drawn to fill most of the free space.
const REACH = 1.15;
// How far out the drawing still looks bright, which is what a real galaxy's quoted width is matched to.
const reach = (s) => (s < 7 ? 0.72 : s < 8 ? 0.72 + 0.28 * (s - 7) : s < 12 ? 1 : 1 - 0.3 * (s - 12));
// A real galaxy smaller than the Milky Way is drawn smaller, as far as it takes for the Milky Way's ring to fit
// beside it (down to 0.3 of full size; smaller than that, the ring is left out and the words carry it).
function zoomFor(r) {
  if (!r || !r.width || r.id === 'mw') return 1;
  const ring = MILKY_WAY_WIDTH / r.width * reach(r.s) * box.U * 0.82 / REACH, z = box.fit / ring;
  return z >= 1 ? 1 : z >= 0.3 ? z : 1;
}
// `zoom` is the page's own (a small real galaxy is drawn smaller); `userZoom` is the reader's, by scroll or pinch.
// No closer than 2.5 times, and past 1 the soft dabs grow more slowly than the zoom (uMax over zoom^0.7, in `frame`):
// soft light filling the window is slow to draw. At 2560x1600 device pixels an elliptical took 6 ms a frame unzoomed
// and 21 at 2.5 times with the dabs growing in step. Holding them back keeps the glow from blowing out to white as
// well. Held fully (the power 1) the glow stops growing at all and the galaxy turns to loose grains; at 4 times no
// setting looked right.
const ZOOM_LO = 0.4, ZOOM_HI = 2.5;
let pxPerUnit = 100, zoom = 1, userZoom = 1;
function zoomBy(f) { userZoom = clamp(userZoom * f, ZOOM_LO, ZOOM_HI); dirty = true; }
function aim() {
  pxPerUnit = box.U * 0.82 / REACH * zoom * userZoom;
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
  render();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => { pointers.delete(e.pointerId); pinch = 0; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.01 : 0.0022)));
}, { passive: false });

// ---------- the loop ----------

let last = 0, drawn = '';
function frame(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016), ease = still ? 1 : 1 - Math.exp(-dt * 6);
  last = sec;
  if (playing) {
    // The whole fork in about half a minute.
    const next = want.s + dt * 0.45;
    if (next >= S_MAX) { playing = false; want.s = S_MAX; } else want.s = next;
    render();
  }
  for (const k of ['s', 'bar', 'tilt']) { if (Math.abs(now[k] - want[k]) > 0.003) { now[k] += (want[k] - now[k]) * ease; dirty = true; } else now[k] = want[k]; }
  const z = zoomFor(real(pick));
  if (zoom !== z) { zoom = Math.abs(zoom - z) > 0.002 ? zoom + (z - zoom) * ease : z; dirty = true; }
  const key = `${now.s.toFixed(3)} ${now.bar.toFixed(3)}`;
  if (key !== drawn) { drawn = key; galaxy.set(recipe(now.s, now.bar)); }
  if (dirty) angleText();

  // Seen from the side the dots pile up along the line of sight; the smooth light is turned down to match.
  // A bulge is a ball and looks the same from the side, so a galaxy that is mostly bulge is turned down less.
  const side = Math.sin(now.tilt * Math.PI / 180) ** 2, flat = clamp(now.s - 7) * (1 - 1.5 * recipe(now.s, 0).ball * clamp(now.s - 7));
  galaxy.layers.soft.uniforms.uDim.value = 1 - 0.6 * side * flat;
  galaxy.layers.sharp.uniforms.uDim.value = 1 - 0.55 * side * flat;
  galaxy.layers.dust.uniforms.uDim.value = 1 + 8 * side * side;
  { const l = galaxy.layers.soft; l.uniforms.uMax.value = l.max * renderer.getPixelRatio() / Math.max(1, userZoom) ** 0.7; }

  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim();
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.render(scene, camera);

  if (dirty && W > 0) {
    dirty = false;
    const r = real(pick);
    ctx.clearRect(0, 0, W, H);
    drawOverlay(ctx, { box, pxPerLy: r && r.width ? 2 * reach(now.s) * pxPerUnit / r.width : 0, ring: r && r.id !== 'mw' ? MILKY_WAY_WIDTH : 0, fit: box.fit, top: box.top });
    if (fw > 0) drawFork(fctx, fw, fh, now.s, now.bar);
  }
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
if (real(q.get('g'))) { const r = real(q.get('g')); pick = r.id; Object.assign(want, { s: r.s, bar: r.bar, tilt: r.tilt }); } else {
  if (q.has('s') && Number.isFinite(Number(q.get('s')))) want.s = clamp(Number(q.get('s')), 0, S_MAX);
  if ([0, 0.5, 1].includes(Number(q.get('bar')))) want.bar = Number(q.get('bar'));
  if (q.has('tilt') && Number.isFinite(Number(q.get('tilt')))) want.tilt = clamp(Number(q.get('tilt')), 0, 90);
}
Object.assign(now, want);
resize();
zoom = zoomFor(real(pick));
render();
fadeWhenMore(document.querySelector('.about'));
requestAnimationFrame(frame);

window.__galaxies = {
  set(o) { if (o.s !== undefined || o.bar !== undefined) { want.s = clamp(o.s ?? want.s, 0, S_MAX); want.bar = o.bar ?? want.bar; pick = null; } if (o.tilt !== undefined) want.tilt = clamp(o.tilt, 0, 90); if (o.az !== undefined) want.az = now.az = o.az; render(); },
  load,
  get state() { return { ...want, pick, symbol: classOf(want.s, want.bar).symbol }; },
  get view() { return { ...now, zoom, userZoom }; },
  layers: galaxy.layers,
  renderer, frame,
};
