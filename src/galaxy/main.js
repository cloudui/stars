// The Milky Way page: a galaxy to turn, tilt and zoom, whose parts can be lit
// one at a time; the rotation curve that shows why dark matter is inferred;
// the Sun carried around its orbit; and the site's own objects where they
// really are.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { KPC, R0, R0_KPC, V0, SUN_PERIOD, PARTS, HONEST, FACTS, OBJECTS, KINDS, W_LO, W_HI, speeds, period, onPlane } from './model.js';
import { buildGalaxy, drawOverlay, drawCurve, curveFrame } from './stage.js';
import { thumbHtml } from '../photo.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 860px)');
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
function ly(x, n = 2) {
  if (x >= 1e6) return `${sig(x / 1e6, n)} million light-years`;
  return `${sig(x, n)} light-years`;
}
const KLY = KPC / 1000;

// ---------- state ----------

// What each part does to the picture: how bright each layer is, and the view that shows it best.
const LOOK = {
  whole: { dim: {}, w: 115000, tilt: 38 },
  bar: { dim: { bar: 1.35, thin: 0.3, thick: 0.3, arms: 0.22, halo: 0.3, glob: 0.3, glow: 0.5, dust: 0.4 }, w: 50000, tilt: 0 },
  disk: { dim: { thin: 1.1, thick: 3, arms: 0.85, bar: 0.5, halo: 0.25, glob: 0.25 }, w: 100000, tilt: 86 },
  arms: { dim: { arms: 1.35, thin: 0.3, thick: 0.2, bar: 0.3, halo: 0.2, glob: 0.2, glow: 0.45 }, w: 120000, tilt: 0 },
  halo: { dim: { halo: 5, glob: 1, thin: 0.3, thick: 0.4, arms: 0.3, bar: 0.4, glow: 0.4 }, w: 300000, tilt: 72 },
  dark: { dim: { dark: 1, thin: 0.6, arms: 0.6, bar: 0.6, glow: 0.6 }, w: 2200000, tilt: 62 },
  center: { dim: { thin: 0.5, arms: 0.4, thick: 0.4, halo: 0.3, glob: 0.4 }, w: 45000, tilt: 0 },
};
// Seen from the side the dots are spread over fewer pixels than the eye expects; these layers are turned up to match.
const EDGE = { thin: 1.6, thick: 2.2, arms: 1.2, bar: 1.4, glow: 2.5 };
const LAYERS = ['bar', 'thin', 'thick', 'arms', 'dust', 'halo', 'glob', 'glow', 'dark', 'far', 'near', 'core'];

const SUN = [0, -R0, 0], CENTER = [0, 0, 0], SUN_Z = 65;
const now = { w: 115000, tilt: 38, az: 0, focus: [...SUN] }, want = { w: 115000, tilt: 38, az: 0, focus: SUN };
let part = 'whole', sel = null, hover = null, t = 0, playing = false, ringKly = R0_KPC * KLY, dirty = true;
const byId = (id) => OBJECTS.find((o) => o.id === id);

// Short names and which side each one's name sits, so neighbors do not write over each other.
const TAGS = {
  sgra: ['Sagittarius A*'], proxima: ['Proxima Centauri', 'left'], sirius: ['Sirius'], hyades: ['Hyades', 'left'], pleiades: ['Pleiades', 'left'],
  betelgeuse: ['Betelgeuse'], deltacep: ['Delta Cephei', 'left'], orion: ['Orion Nebula'], veil: ['Veil Nebula', 'left'], m67: ['Messier 67'],
  lagoon: ['Lagoon Nebula', 'left'], eagle: ['Eagle Nebula'], crab: ['Crab Nebula'], eta: ['Eta Carinae'], tycho: ['Tycho', 'left'], casa: ['Cassiopeia A', 'left', -12],
  '47tuc': ['47 Tucanae'], m13: ['Messier 13', 'left'],
};
const marks = OBJECTS.filter((o) => o.id !== 'sun');
for (const o of marks) { [o.label, o.side, o.dy] = TAGS[o.id]; o.color = KINDS[o.kind].color; }

// ---------- the panels ----------

$('parts').innerHTML = Object.entries(PARTS).map(([id, p]) => `<button type="button" data-part="${id}" aria-pressed="false" title="${p.title}">${p.short}</button>`).join('');
$('know').innerHTML = FACTS.map((x) => Array.isArray(x) ? `<li>${thumbHtml(x[1], 'fact')}${x[0]}</li>` : `<li>${x}</li>`).join('');
$('honest').textContent = HONEST;
$('rows').innerHTML = OBJECTS.map((o) => `<button type="button" data-id="${o.id}" aria-pressed="false" title="${o.name}"><i style="background:${KINDS[o.kind].color}"></i>${o.id === 'sun' ? 'The Sun' : TAGS[o.id][0]}</button>`).join('');

const zoom$ = { at: (v) => W_LO * (W_HI / W_LO) ** (v / 1000), of: (w) => 1000 * Math.log(w / W_LO) / Math.log(W_HI / W_LO) };

function pickText() {
  const o = byId(sel);
  if (!o) return 'Choose one to fly to it, or click a marker in the picture. Each is drawn where it has been measured to be.';
  const links = o.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ');
  const photo = o.photo ? thumbHtml(o.photo, 'pick') : '';
  if (o.id === 'sun') return `${photo}<b>The Sun</b> · ${o.sub}. ${ly(R0)} from the center. ${links}.`;
  // Heights are from the middle plane of the disk; the Sun, where latitude is measured from, is 65 light-years above it.
  const [x, y] = o.pos, z = o.pos[2] + SUN_Z, rc = Math.hypot(x, y, o.pos[2]);
  const height = Math.abs(z) < 30 ? 'about level with the middle of the disk' : `${ly(Math.abs(z))} ${z > 0 ? 'above' : 'below'} the middle of the disk`;
  const where = o.id === 'sgra' ? `${ly(o.d)} from the Sun` : `${ly(o.d, o.d < 100 ? 3 : 2)} from the Sun, ${ly(rc)} from the center, ${height}`;
  return `${photo}<b>${o.name}</b> · ${KINDS[o.kind].name.toLowerCase()}. ${o.sub}. It is ${where}. ${links}.`;
}

const EARTH = [[-66, 'when an asteroid ended the age of the dinosaurs'], [-150, 'the time of the giant long-necked dinosaurs'], [-230, 'when the first dinosaurs appeared'], [-250, 'the time of the largest mass extinction known']];
function thenText() {
  if (!t) return '';
  const frac = Math.abs(t) * 1e6 / SUN_PERIOD, far = Math.abs(t) * 1e6 * V0 / 299792.458;
  const earth = EARTH.find(([at]) => Math.abs(at - t) <= 9);
  const when = t < 0 ? `${sig(-t, 3)} million years ago` : `${sig(t, 3)} million years from now`;
  const share = frac > 1 ? 'a little over one full circuit' : `${Math.round(frac * 100)}% of a circuit`;
  const where = t < 0 ? `was ${ly(far)} back along its orbit` : `will be ${ly(far)} farther along its orbit`;
  return `${when[0].toUpperCase()}${when.slice(1)} the Sun ${where}: ${share} from where it is now.${earth ? ` On Earth this is about ${earth[1]}.` : ''} Only the Sun is moved here: the arms, the bar and everything else turn too, each at its own rate.`;
}

function render() {
  const p = PARTS[part];
  for (const b of $('parts').children) b.setAttribute('aria-pressed', String(b.dataset.part === part));
  for (const b of $('views').children) b.setAttribute('aria-pressed', String(want.tilt === (b.dataset.view === 'above' ? 0 : 90)));
  $('zoom').value = zoom$.of(want.w);
  $('zoomOut').textContent = ly(want.w);
  $('time').value = t;
  $('timeOut').textContent = !t ? 'today' : t < 0 ? `${sig(-t, 3)} million years ago` : `${sig(t, 3)} million years on`;
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));

  if ($('lit').textContent !== p.title) {
    $('lit').textContent = p.title;
    $('text').textContent = p.text;
    if (p.photo) $('text').insertAdjacentHTML('afterbegin', thumbHtml(p.photo, 'part'));
    $('vitals').innerHTML = p.vitals.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('links').innerHTML = `${p.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
  }
  const then = thenText();
  $('then').textContent = then; $('then').hidden = !then;

  const R = ringKly / KLY, s = speeds(R), at = Math.abs(ringKly - R0_KPC * KLY) < 0.3 ? 'At the Sun’s distance' : `At ${sig(ringKly * 1000)} light-years`;
  const inner = R < 5 ? ' This close in, the bar pulls orbits out of round, so the figure is rough.' : R > 25 ? ' Nothing is firmly measured this far out: recent surveys disagree on how fast the curve falls.' : '';
  $('rcText').innerHTML = `<b>${at}:</b> ${sig(s.total, 2)} km/s, one circuit in ${sig(period(R, s.total) / 1e6, 2)} million years. Stars and gas alone would give ${sig(s.visible, 2)} km/s, so ${Math.round((1 - (s.visible / s.total) ** 2) * 100)}% of the pull at this distance is from matter we cannot see.${inner}`;
  $('pick').innerHTML = pickText();
  for (const b of $('rows').children) b.setAttribute('aria-pressed', String(b.dataset.id === sel));
  address();
  dirty = true;
}

let addressTimer = 0;
/** Keep the address in step, so a link reopens the same part, view and object. */
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (part !== 'whole') q.set('part', part);
    if (sel) q.set('o', sel);
    if (want.tilt === 0) q.set('view', 'above'); else if (want.tilt === 90) q.set('view', 'side');
    const look = LOOK[part];
    if (!sel && Math.abs(Math.log(want.w / look.w)) > 0.05) q.set('w', String(Number(want.w.toPrecision(2))));
    if (t) q.set('t', String(Math.round(t)));
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}

function setPart(next, fly = true) {
  if (!PARTS[next]) return;
  part = next;
  if (fly) {
    const look = LOOK[part];
    want.w = look.w; want.tilt = look.tilt;
    want.focus = part === 'center' || part === 'bar' ? CENTER : SUN;
    sel = part === 'center' ? 'sgra' : null;
  }
  render();
}
function select(id, fly = true) {
  const o = byId(id);
  sel = o ? id : null;
  if (o && fly) { want.focus = o.id === 'sgra' ? CENTER : o.pos; want.w = o.zoom; }
  render();
}
function setTime(next) {
  t = clamp(Math.round(next), -250, 250);
  // The orbit is the size of the galaxy: step back far enough to see it.
  if (t && want.w < 90000) { want.w = 115000; want.focus = SUN; }
  render();
}

$('parts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setPart(b.dataset.part); });
$('views').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { want.tilt = b.dataset.view === 'above' ? 0 : 90; render(); } });
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.id === sel ? null : b.dataset.id); });
$('zoom').addEventListener('input', () => { want.w = zoom$.at(Number($('zoom').value)); render(); });
$('time').addEventListener('input', () => { playing = false; setTime(Number($('time').value)); });
$('play').addEventListener('click', () => {
  if (!playing && t >= 250) t = 0;
  playing = !playing;
  if (playing && want.w < 90000) { want.w = 115000; want.focus = SUN; }
  render();
});

// ---------- the rotation chart ----------

const rc = $('rc'), rctx = rc.getContext('2d');
let rw = 0, rh = 0, rcDown = false;
function ringTo(e) {
  const r = rc.getBoundingClientRect();
  ringKly = clamp(curveFrame(rw, rh).kly(e.clientX - r.left), 1.5, 100);
  // Close to the Sun's distance it snaps there.
  if (Math.abs(ringKly - R0_KPC * KLY) < 1.2) ringKly = R0_KPC * KLY;
  render();
}
rc.addEventListener('pointerdown', (e) => { rcDown = true; rc.setPointerCapture(e.pointerId); ringTo(e); });
rc.addEventListener('pointermove', (e) => { if (rcDown) ringTo(e); });
for (const type of ['pointerup', 'pointercancel']) rc.addEventListener(type, () => { rcDown = false; });

// ---------- the sky and the galaxy ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
renderer.autoClear = false;
const skyScene = new THREE.Scene(), skyCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
skyCamera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(skyScene);

const FOV = 30, HALF = Math.tan(FOV / 2 * Math.PI / 180);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e9);
const galaxy = buildGalaxy();
scene.add(galaxy.group);
const dims = Object.fromEntries(LAYERS.map((k) => [k, k === 'dark' ? 0 : 1]));

let W = 0, H = 0, dpr = 1;
const box = { cx: 0, cy: 0, U: 100, bottom: 0 };
/** Work out the free part of the window, where the picture goes. */
function place() {
  const dock = document.querySelector('.dock').getBoundingClientRect();
  let x0, x1, y0, y1;
  if (phone.matches) {
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    x0 = 0; x1 = W; y0 = top + 6; y1 = dock.top - 40;
  } else {
    // The faint outer disk may run under the text on the left; the bright part stays clear of it.
    x0 = document.querySelector('.ident').getBoundingClientRect().right - 30;
    x1 = $('panel').getBoundingClientRect().left - 10;
    y0 = 20; y1 = dock.top - 44;
  }
  box.cx = (x0 + x1) / 2; box.cy = (y0 + y1) / 2; box.bottom = y1 + 14;
  box.x0 = phone.matches ? 0 : x0 + 30; box.x1 = x1; box.y0 = y0;
  box.U = Math.max(60, Math.min((x1 - x0) / 2 * (phone.matches ? 1.15 : 1.3), (y1 - y0) / 2));
  const r = rc.getBoundingClientRect();
  if (r.width && (Math.round(r.width) !== rw || Math.round(r.height) !== rh)) {
    rw = Math.round(r.width); rh = Math.round(r.height);
    rc.width = Math.round(rw * dpr); rc.height = Math.round(rh * dpr);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  for (const k of LAYERS) {
    const l = galaxy.layers[k];
    l.uniforms.uScale.value = H * dpr / 2 / HALF;
    l.uniforms.uMin.value = l.min * dpr; l.uniforms.uMax.value = l.max * dpr;
  }
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', place);
new ResizeObserver(place).observe(rc);

const tmp = new THREE.Vector3();
function project(p) {
  tmp.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse);
  if (tmp.z > -camera.near) return null;
  tmp.applyMatrix4(camera.projectionMatrix);
  return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H];
}

const view = { project, objects: marks, box, sun: { pos: SUN, moved: false, beta: 0, label: 'Sun' }, names: 1 };
let pxPerLy = 1;
function aim() {
  pxPerLy = 2 * box.U / now.w;
  const dist = H / 2 / HALF / pxPerLy;
  // Wide views turn about the center of the galaxy; close ones about whatever is being looked at.
  const k = 1 - clamp(Math.log(now.w / 40000) / Math.log(4)), kk = k * k * (3 - 2 * k);
  const tx = now.focus[0] * kk, ty = now.focus[1] * kk, tz = now.focus[2] * kk;
  const T = now.tilt * Math.PI / 180, A = now.az * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
  const dy = -Math.sin(T), dz = Math.cos(T), uy = Math.cos(T), uz = Math.sin(T);
  camera.position.set(tx - s * dy * dist, ty + c * dy * dist, tz + dz * dist);
  camera.up.set(-s * uy, c * uy, uz);
  camera.lookAt(tx, ty, tz);
  camera.near = dist * 0.02; camera.far = dist * 60 + 1e7;
  camera.setViewOffset(W, H, W / 2 - box.cx, H / 2 - box.cy, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
}

// ---------- turning, zooming and picking ----------

const pointers = new Map();
let moved = 0, pinch = 0;
function hit(x, y, reach) {
  let best = null, score = reach;
  for (const o of marks) { if (!o.shown) continue; const d = Math.hypot(o.sx - x, o.sy - y); if (d < score) { score = d; best = o.id; } }
  if (Math.hypot(view.sun.sx - x, view.sun.sy - y) < score * 0.8) best = 'sun';
  return best;
}
stage.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  stage.setPointerCapture(e.pointerId);
  if (pointers.size === 1) moved = 0;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
});
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) {
    if (e.pointerType === 'mouse') { const h = hit(e.clientX, e.clientY, 14); if (h !== hover) { hover = h; stage.style.cursor = h ? 'pointer' : ''; dirty = true; } }
    return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch > 0 && d > 0) { want.w = now.w = clamp(want.w * pinch / d, W_LO, W_HI); render(); }
    pinch = d; moved = 99;
    return;
  }
  moved += Math.abs(dx) + Math.abs(dy);
  if (moved < 4) return;
  want.az = now.az = now.az - dx * 0.35;
  want.tilt = now.tilt = clamp(now.tilt - dy * 0.3, 0, 90);
  render();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => {
  const had = pointers.delete(e.pointerId);
  if (type === 'pointerup' && had && moved < 4 && pointers.size === 0) { const h = hit(e.clientX, e.clientY, 18); if (h || sel) select(h, false); }
});
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  // A trackpad pinch arrives with ctrlKey set and much smaller numbers than a scroll.
  want.w = clamp(want.w * Math.exp(clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.016 : 0.0022)), W_LO, W_HI);
  render();
}, { passive: false });

// ---------- the frame ----------

const t0 = performance.now();
let last = t0;
function frame(time) {
  const sec = (time - t0) / 1000, dt = Math.min(0.1, Math.max(0, (time - last) / 1000));
  last = time;
  if (playing) {
    // One circuit takes about nine seconds.
    const next = t + dt * 25;
    if (next >= 250) { playing = false; setTime(250); } else { t = next; $('time').value = t; $('timeOut').textContent = `${sig(Math.round(t), 3)} million years on`; $('then').textContent = ''; $('then').hidden = true; dirty = true; }
  }
  // Glide toward what was asked for.
  const ease = still ? 1 : 1 - Math.exp(-dt * 5);
  const lw = Math.log(now.w), tw = Math.log(want.w);
  if (Math.abs(lw - tw) > 1e-4) { now.w = Math.exp(lw + (tw - lw) * ease); dirty = true; } else now.w = want.w;
  for (const k of ['tilt', 'az']) { if (Math.abs(now[k] - want[k]) > 0.01) { now[k] += (want[k] - now[k]) * ease; dirty = true; } else now[k] = want[k]; }
  // The aim arrives before the zoom does, so the thing flown to stays in view on the way in.
  const quick = still ? 1 : 1 - Math.exp(-dt * 16);
  for (let i = 0; i < 3; i++) { const d = want.focus[i] - now.focus[i]; if (Math.abs(d) > 1e-3 * now.w) { now.focus[i] += d * quick; dirty = true; } else now.focus[i] = want.focus[i]; }
  const look = LOOK[part].dim, side = Math.sin(now.tilt * Math.PI / 180) ** 2;
  for (const k of LAYERS) {
    const to = look[k] ?? (k === 'dark' ? 0 : 1);
    if (Math.abs(dims[k] - to) > 0.002) { dims[k] += (to - dims[k]) * ease; dirty = true; } else dims[k] = to;
    galaxy.layers[k].uniforms.uDim.value = dims[k] * (EDGE[k] ? 1 + EDGE[k] * side : 1);
  }
  galaxy.layers.dark.mesh.visible = dims.dark > 0.003;
  // Seen from the side the dots pile up along the line of sight and the flat sheet turns to a line, so the
  // sheet steps back; zoomed far in, its grain would only be blur, and it steps back there too.
  const cosT = Math.cos(now.tilt * Math.PI / 180), su = galaxy.sheet.uniforms;
  su.uAll.value = clamp((cosT - 0.04) / 0.3) * clamp(Math.log(now.w / 5000) / Math.log(4));
  su.uYoung.value = dims.arms; su.uOld.value = dims.thin; su.uBulge.value = dims.bar; su.uDust.value = dims.dust;

  skyCamera.rotation.y = 2.4 + (still ? 0 : sec * 0.003);
  background.update(sec, renderer.getPixelRatio(), still);
  aim();
  renderer.clear();
  renderer.render(skyScene, skyCamera);
  renderer.render(scene, camera);

  if (dirty && W > 0) {
    dirty = false;
    const beta = 360 * t * 1e6 / SUN_PERIOD, [sx, sy] = onPlane(beta, R0);
    Object.assign(view, { w: now.w, pxPerLy, tilt: now.tilt / 90, part, sel, hover, ringR: ringKly * 1000 });
    Object.assign(view.sun, { pos: [sx, sy, 0], moved: Math.abs(t) > 0.5, beta, label: Math.abs(t) > 0.5 ? (t < 0 ? 'Sun, then' : 'Sun, later') : 'Sun' });
    ctx.clearRect(0, 0, W, H);
    drawOverlay(ctx, view);
    if (rw > 0) drawCurve(rctx, rw, rh, ringKly, part === 'dark');
  }
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
if (PARTS[q.get('part')]) setPart(q.get('part'));
if (byId(q.get('o'))) select(q.get('o'));
if (q.get('view') === 'above') want.tilt = 0; else if (q.get('view') === 'side') want.tilt = 90;
if (Number(q.get('w'))) want.w = clamp(Number(q.get('w')), W_LO, W_HI);
if (Number(q.get('t'))) t = clamp(Math.round(Number(q.get('t'))), -250, 250);
Object.assign(now, { w: want.w, tilt: want.tilt, az: want.az, focus: [...want.focus] });
for (const k of LAYERS) dims[k] = LOOK[part].dim[k] ?? (k === 'dark' ? 0 : 1);
render();
resize();
requestAnimationFrame(frame);
// The fonts change the height of the title, and so where the picture fits.
document.fonts?.ready.then(() => { place(); dirty = true; });

fadeWhenMore(document.querySelector('.about'));
window.__galaxy = {
  setPart, select, setTime,
  set(p) {
    if (p.w) want.w = clamp(p.w, W_LO, W_HI);
    if (p.tilt != null) want.tilt = clamp(p.tilt, 0, 90);
    if (p.az != null) want.az = p.az;
    if (p.ring) ringKly = clamp(p.ring / 1000, 1.5, 100);
    render();
  },
  get state() { return { part, sel, t, w: want.w, tilt: want.tilt, az: want.az, ringKly }; },
  view, layers: galaxy.layers,
};
