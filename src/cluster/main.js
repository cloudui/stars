// The star clusters page: one slider for the cluster's age, a picture of the
// cluster, and its stars sorted on a Hertzsprung–Russell diagram. The picture
// and the diagram show the same stars, and a star picked in one is ringed in
// the other.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import { KINDS, REAL, FACTS, AGE_LO, AGE_HI, M_MAX, cluster, evolve, turnoff, msLife, phaseName, path, shareAbove } from './model.js';
import { drawCluster, drawHR } from './stage.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 860px)');
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const count = (n) => n.toLocaleString('en-US');
function years(y, n = 2) {
  if (y >= 1e9) return `${sig(y / 1e9, y >= 1e10 ? 3 : n)} billion years`;
  if (y >= 1e6) return `${sig(y / 1e6, n)} million years`;
  return `${sig(y, n)} years`;
}
function kelvin(T) { return `${Number(T.toPrecision(T >= 1e4 ? 2 : 3)).toLocaleString('en-US')} K`; }
function suns(L) {
  if (L >= 1e6) return `${sig(L / 1e6)} million Suns`;
  if (L >= 100) return `${sig(L)} Suns`;
  if (L >= 0.95) return `${sig(L)} times the Sun`;
  return `1/${sig(1 / L)} of the Sun`;
}
const masses = (m) => `${sig(m, m < 0.1 ? 1 : 2)} Suns`;

// ---------- state ----------

const PH = ['pre', 'ms', 'sub', 'rgb', 'he', 'agb', 'wd', 'ns', 'bh'];
const age$ = { at: (v) => AGE_LO * (AGE_HI / AGE_LO) ** v, of: (x) => Math.log(x / AGE_LO) / Math.log(AGE_HI / AGE_LO) };

let kind = 'open', feh = 0, age = 1.2e8, core = KINDS.open.core;
let playing = false, dirty = true;
// The view both drawings share.
const view = { cl: null, L: null, T: null, ph: null, sx: null, sy: null, sr: null, hxs: null, hys: null, ref: 1, px: 0, gas: 0, fade: 1, sel: -1, hover: -1, flashes: [], to: null, track: null, age, wide: true };
let stats = null, lastAge = age;

function setCluster() {
  const cl = cluster(kind, feh, core), n = cl.stars.length;
  if (view.cl === cl) return;
  view.cl = cl;
  for (const k of ['L', 'T', 'sx', 'sy', 'sr', 'hxs', 'hys']) view[k] = new Float32Array(n);
  view.ph = new Uint8Array(n);
  view.sel = view.hover = -1; view.track = null; view.flashes = [];
  view.fade = still ? 1 : 0;
  lastAge = age;
}

const out = {};
/** Move every star to the current age, and count what the cluster holds. */
function update() {
  const { stars, z } = view.cl, n = stars.length, c = new Array(PH.length).fill(0);
  let total = 0, top = -1, offHot = 0;
  for (let i = 0; i < n; i++) {
    const s = stars[i];
    evolve(s, age, out);
    const p = PH.indexOf(out.phase);
    view.L[i] = out.L; view.T[i] = out.T; view.ph[i] = p; c[p]++;
    total += out.L;
    if (out.T > 50119) offHot++;
    if (top < 0 || out.L > view.L[top]) top = i;
    // A heavy star that died since the last frame, while playing forward, goes off as a supernova.
    if (playing && s.rem !== 'wd' && s.t4 > lastAge && s.t4 <= age && view.flashes.length < 12) view.flashes.push({ x: s.x, y: s.y, t: 0, strength: s.rem === 'ns' ? 1 : 0.45 });
  }
  lastAge = age;
  // How few stars give half of the light.
  const sorted = Float32Array.from(view.L).sort(), half = total / 2;
  let sum = 0, few = 0;
  for (let i = n - 1; i >= 0 && sum < half; i--) { sum += sorted[i]; few++; }
  const to = turnoff(age, z);
  view.to = to && { ...to, text: `turnoff: ${masses(to.m)}, type ${to.cls}` };
  // The exposure follows the turnoff, or the heaviest star while nothing has left yet.
  view.ref = to ? to.L : stars[n - 1].Lt;
  view.gas = 1 - clamp((Math.log10(age) - 6.3) / 0.75) ** 1.5;
  view.age = age;
  stats = { c, total, few, top, to, offHot };
}

// ---------- the panels ----------

$('kinds').innerHTML = Object.entries(KINDS).map(([id, k]) => `<button type="button" data-kind="${id}" aria-pressed="false">${k.short}</button>`).join('');
$('know').innerHTML = FACTS.map((t) => `<li>${t}</li>`).join('');
// Six buttons, so all of them are in sight under the diagram; the chosen one's details go under the row.
$('rows').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" aria-pressed="false" title="${r.name}, ${r.when} old">${r.short}</button>`).join('');

// The same clusters as marks along the slider, each at its age.
$('marks').innerHTML = REAL.map((r) => `<button type="button" data-id="${r.id}" class="${r.id === 'm13' ? 'after' : r.id === '47tuc' ? 'before' : ''}" style="--at:${age$.of(r.age).toFixed(4)}" aria-pressed="false" title="${r.name}, ${r.when} old">${r.short}</button>`).join('');

const coreOf = (r) => r.core ?? KINDS[r.kind].core;
const matches = (r) => r.kind === kind && r.feh === feh && coreOf(r) === core && Math.abs(Math.log(r.age / age)) < 0.004;

function metals() {
  if (feh > -0.05) return 'the same share as the Sun';
  return `1/${sig(10 ** -feh, 1)} of the Sun’s share`;
}

function pickText() {
  const i = view.sel;
  if (i < 0) return `Click a star, here or in the picture, to follow it. ${phone.matches ? '' : 'The gold ring marks the turnoff: the heaviest stars still fusing hydrogen in their cores.'}`;
  const s = view.cl.stars[i], ph = PH[view.ph[i]], L = view.L[i], T = view.T[i];
  const name = phaseName(s, ph, T);
  const links = `<a href="birth?m=${+Math.min(s.m, 60).toPrecision(3)}">Its birth</a> · <a href="death?m=${+s.m.toPrecision(3)}">its ending</a>`;
  const born = `born with ${masses(s.m)}`;
  const ends = s.rem === 'wd' ? `will leave a white dwarf of ${s.remMass > 1.2 ? `${s.remMass.toFixed(2)} Suns` : masses(s.remMass)}` : s.rem === 'ns' ? 'will explode and leave a neutron star' : 'will collapse into a black hole';
  if (ph === 'ns' || ph === 'bh') return `<b>${name[0].toUpperCase()}${name.slice(1)}</b>, ${born}. It died ${years(age - s.t4)} ago and gives off too little light to draw. ${links}.`;
  const now = `${T > 99500 ? 'Over 100,000 K' : kelvin(T)}, ${suns(L)} in brightness`;
  const left = s.remMass > 1.2 ? `${s.remMass.toFixed(2)} Suns` : masses(s.remMass);
  let then;
  if (ph === 'wd') then = `It stopped fusing ${years(Math.max(age - s.t4, 1e4))} ago, holds ${left}, and has been cooling since.`;
  else if (ph === 'pre') then = `It reaches the main sequence at ${years(s.tArr)} and ${ends}.`;
  else if (ph === 'ms') then = s.tMs > 1.38e10 ? `Its hydrogen will outlast the present age of the universe, 13.8 billion years.` : `It runs out of core hydrogen at ${years(s.tMs)} and ${ends}.`;
  else then = `It left the main sequence ${years(age - s.tMs)} ago and ${ends} at ${years(s.t4)}.`;
  return `<b>${name[0].toUpperCase()}${name.slice(1)}</b>, ${born}. ${now}. ${then} ${links}.`;
}

let shownKind = '';
function render() {
  setCluster();
  update();
  const k = KINDS[kind], { c, total, few, to } = stats, n = view.cl.stars.length;
  const real = REAL.find(matches);

  // The dock.
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  $('age').value = age$.of(age) * 1000;
  $('ageOut').textContent = years(age, 3);
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));

  // The left column.
  $('name').textContent = k.name;
  $('lit').textContent = to ? `Stars born heavier than ${masses(to.m)} have used up their core hydrogen` : 'Newborn: nothing has burned out yet';
  const odd = kind === 'open' && age > 1.5e9
    ? `Few open clusters last this long. Most drift apart within a few hundred million years; Messier 67 is one of the rare survivors, and the oldest known are 8 to 10 billion years old.`
    : kind === 'globular' && age < 8e9
      ? `The Milky Way has almost no globular clusters this young. Nearly all of its own are 10 to 13 billion years old, and the few younger ones came in with small galaxies it swallowed. Clusters this rich still form in galaxies that are colliding or bursting with new stars.`
      : '';
  $('odd').textContent = odd; $('odd').hidden = !odd;
  $('text').textContent = k.text;
  const giants = c[3] + c[4] + c[5];
  const settling = c[0] ? ` <small>${count(c[0])} more still settling onto it</small>` : '';
  const crossing = c[2] ? ` <small>and ${count(c[2])} subgiant${c[2] === 1 ? '' : 's'} on the way</small>` : '';
  $('vitals').innerHTML = [
    ['Age', years(age, 3)],
    ['Turnoff', to ? `${masses(to.m)} <small>spectral type ${to.cls}, ${kelvin(to.T)}</small>` : `none yet <small>the heaviest stars there are, ${M_MAX} Suns, last ${years(msLife(M_MAX, view.cl.z))}</small>`],
    ['On the main sequence', `${count(c[1])} of ${count(n)}${settling}`],
    ['Giants and supergiants', `${count(giants)}${crossing}`],
    ['White dwarfs', count(c[6])],
    ['Neutron stars, black holes', `${count(c[7])} and ${count(c[8])} <small>dark: not drawn</small>`],
    ['All its light', `${suns(total)}`],
    ['Half of that comes from', `${count(few)} star${few === 1 ? '' : 's'}`],
    ['Elements heavier than helium', metals()],
    ['The gas it formed from', view.gas > 0.6 ? 'still around it' : view.gas > 0.03 ? 'being blown away' : 'long gone'],
  ].map(([key, v]) => `<div><dt>${key}</dt><dd>${v}</dd></div>`).join('');
  $('honest').textContent = `${k.drawn} Single stars only: real clusters are full of pairs, which thicken the main sequence. Each star’s path is an approximation, built from published lifetimes and a few landmarks, not from a full model of a star, and white dwarfs cool by a simple rule. The picture is a made-up cluster of this kind, to the scale on its ruler, not a map of a real one. Nothing in it moves and no star escapes. Real clusters shed their lightest stars over time, and most neutron stars are thrown out by the kick of the explosion that makes them, so the counts of dark remnants here are upper limits. Dot sizes stand for brightness, not width, and the exposure is turned up as the cluster fades.${kind === 'globular' ? ' Real globulars also formed their stars in more than one burst.' : ''}`;
  $('links').innerHTML = `${k.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;

  // The right panel.
  $('pick').innerHTML = pickText();
  $('counts').innerHTML = `Heaviest star still shining: ${masses(view.cl.stars[stats.top].m)}. Born heavier than the turnoff: ${to ? `${sig(shareAbove(to.m) * 100, 2)}% of all stars` : 'none yet'}.`;
  // The key is always two lines tall, so nothing under the diagram moves.
  $('keyDash').textContent = view.cl.z > 0.05 ? 'Dashed line: the main sequence of stars with the Sun’s metals.' : 'Pale band: the main sequence, where cores fuse hydrogen.';
  $('keyHot').classList.toggle('off', !stats.offHot);
  $('real').innerHTML = real
    ? `${thumbHtml(real.photo, 'real')}<b>${real.name}</b> · ${real.sub}`
    : 'None of these right now. Choose one to set the age, the kind and the metals to match it.';
  for (const b of document.querySelectorAll('#rows button, #marks button')) b.setAttribute('aria-pressed', String(b.dataset.id === real?.id));
  if (shownKind !== kind) { shownKind = kind; $('stage').setAttribute('aria-label', `A ${k.name.toLowerCase()}, drawn at the age chosen below`); }

  address();
  dirty = true;
}

/** Keep the address in step, so a link reopens the same cluster, age and picked star. */
function address() {
  const real = REAL.find(matches), url = new URL(location.href);
  url.search = `${real ? `?c=${real.id}` : `?kind=${kind}&age=${Number(age.toPrecision(3))}`}${view.sel >= 0 ? `&star=${view.sel}` : ''}`;
  // Not while playing: browsers limit how often the address can be rewritten.
  if (!playing) history.replaceState(null, '', url);
}

function select(i) {
  view.sel = i;
  view.track = i >= 0 ? path(view.cl.stars[i]) : null;
  $('pick').innerHTML = pickText();
  address();
  dirty = true;
}

function setKind(next) {
  if (next === kind) return;
  kind = next; feh = KINDS[kind].feh; core = KINDS[kind].core; playing = false;
  render();
}
function load(id) {
  const r = REAL.find((x) => x.id === id);
  if (!r) return;
  ({ kind, feh, age } = r); core = coreOf(r); playing = false;
  render();
}

$('kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setKind(b.dataset.kind); });
for (const id of ['rows', 'marks']) $(id).addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) load(b.dataset.id); });
$('age').addEventListener('input', () => { age = age$.at($('age').value / 1000); playing = false; render(); });
$('play').addEventListener('click', () => {
  // From the end, Play starts again from the beginning.
  if (!playing && age >= AGE_HI * 0.999) age = AGE_LO;
  playing = !playing;
  render();
});

// ---------- picking a star, in the picture or on the diagram ----------

function nearest(xs, ys, x, y, reach, weigh) {
  let best = -1, score = reach;
  for (let i = 0; i < xs.length; i++) {
    if (!(view.L[i] > 0) || (weigh && view.sr[i] === 0)) continue;
    // In the picture a bright star is easier to hit than a faint one beside it.
    const d = Math.hypot(xs[i] - x, ys[i] - y) - (weigh ? view.sr[i] * 1.6 : 0);
    if (d < score) { score = d; best = i; }
  }
  return best;
}
function hoverTo(i) { if (i !== view.hover) { view.hover = i; dirty = true; } }
const stage = $('stage'), hr = $('hr');
stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') hoverTo(nearest(view.sx, view.sy, e.clientX, e.clientY, 12, true)); });
stage.addEventListener('pointerleave', () => hoverTo(-1));
stage.addEventListener('click', (e) => select(nearest(view.sx, view.sy, e.clientX, e.clientY, 16, true)));
const inHr = (e) => { const r = hr.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
hr.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') hoverTo(nearest(view.hxs, view.hys, ...inHr(e), 10, false)); });
hr.addEventListener('pointerleave', () => hoverTo(-1));
hr.addEventListener('click', (e) => select(nearest(view.hxs, view.hys, ...inHr(e), 16, false)));

// ---------- the sky, the stage and the diagram ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
camera.rotation.set(0.2, 2.4, 0, 'YXZ');
const background = createBackground(scene);

const ctx = stage.getContext('2d'), hctx = hr.getContext('2d');
let W = 0, H = 0, hw = 0, hh = 0;
const box = { cx: 0, cy: 0, U: 100, dot: 1 };

/** On a phone the diagram leaves the panel and sits above the dock, so it and the picture are seen together. */
function fold() {
  const fig = $('hrBox');
  if (phone.matches) document.body.append(fig); else $('panel').insertBefore(fig, $('key'));
  view.wide = !phone.matches;
}
/** Work out the free part of the window, where the picture goes. */
function place() {
  const dock = document.querySelector('.dock').getBoundingClientRect();
  let x0, x1, y0, y1;
  if (phone.matches) {
    const fig = $('hrBox');
    fig.style.bottom = `${Math.round(H - dock.top + 8)}px`;
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    x0 = 0; x1 = W; y0 = top + 4; y1 = fig.getBoundingClientRect().top - 54;
  } else {
    x0 = document.querySelector('.ident').getBoundingClientRect().right + 8;
    x1 = $('panel').getBoundingClientRect().left - 8;
    y0 = 24; y1 = dock.top - 52;
  }
  box.cx = (x0 + x1) / 2; box.cy = (y0 + y1) / 2;
  box.U = Math.max(60, Math.min((x1 - x0) / 2 - 6, (y1 - y0) / 2));
  box.dot = phone.matches ? 0.8 : clamp(box.U / 250, 0.8, 1.15);
  const r = hr.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
  if (r.width && (Math.round(r.width) !== hw || Math.round(r.height) !== hh)) {
    hw = Math.round(r.width); hh = Math.round(r.height);
    hr.width = Math.round(hw * dpr); hr.height = Math.round(hh * dpr);
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  dirty = true;
}
function resize() {
  const dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', () => { fold(); place(); });
new ResizeObserver(place).observe(hr);

const t0 = performance.now();
let last = t0;
function frame(t) {
  const time = (t - t0) / 1000, dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
  last = t;
  if (playing) {
    // The whole span in about 26 seconds, at an even pace along the slider.
    const v = Math.min(1, age$.of(age) + dt / 26);
    age = age$.at(v);
    if (v >= 1) playing = false;
    render();
  }
  // The scale glides to its new value when the kind of cluster changes; everything else is still unless touched.
  const want = box.U / view.cl.k.frame;
  if (!view.px || still) view.px = want;
  if (Math.abs(view.px - want) > want * 0.002) { view.px += (want - view.px) * (1 - Math.exp(-dt * 7)); dirty = true; } else view.px = want;
  if (view.fade < 1) { view.fade = Math.min(1, view.fade + dt / 0.35); dirty = true; }
  if (view.flashes.length) {
    for (const f of view.flashes) f.t += dt / 1.1;
    view.flashes = view.flashes.filter((f) => f.t < 1);
    dirty = true;
  }
  camera.rotation.y = 2.4 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);
  if (dirty && W > 0 && H > 0) {
    dirty = false;
    ctx.clearRect(0, 0, W, H);
    drawCluster(ctx, box, view);
    if (hw > 0) drawHR(hctx, hw, hh, view);
  }
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
const first = REAL.find((r) => r.id === q.get('c'));
if (first) { ({ kind, feh, age } = first); core = coreOf(first); }
else {
  if (KINDS[q.get('kind')]) { kind = q.get('kind'); feh = KINDS[kind].feh; core = KINDS[kind].core; }
  if (Number(q.get('age'))) age = clamp(Number(q.get('age')), AGE_LO, AGE_HI);
  else if (!q.get('kind')) { ({ kind, feh, age } = REAL[1]); core = coreOf(REAL[1]); }
}
fold();
render();
const picked = Number(q.get('star'));
if (q.get('star') && picked >= 0 && picked < view.cl.stars.length) select(Math.floor(picked));
resize();
requestAnimationFrame(frame);
// The fonts change the height of the title, and so where the picture fits.
document.fonts?.ready.then(place);

fadeWhenMore(document.querySelector('.about'));
window.__cluster = {
  load, select,
  set(p) {
    if (p.kind && KINDS[p.kind]) { kind = p.kind; feh = KINDS[kind].feh; core = KINDS[kind].core; }
    if (p.feh != null) feh = p.feh;
    if (p.age) age = clamp(p.age, AGE_LO, AGE_HI);
    playing = false; render();
  },
  get state() { return { kind, feh, age, ...stats, selected: view.sel, stars: view.cl.stars.length }; },
  view,
};
