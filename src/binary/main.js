// The pairs page: two stars in orbit, seen from above. Four sliders (the two
// masses, the gap, and how far the first star has swelled) and a list of real
// pairs; the page works out the orbit and names the kind of pair it makes.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import { fmtKm, fmtYears, fmtRatio, starRgb, rgba } from '../compare/common.js';
import { KINDS, PAIRS, CLASSES, A_LO, A_HI, W_HI, AU_KM, R_SUN_KM, baseRadius, minSeparation, solve, compact } from './model.js';
import { drawPair } from './stage.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// ---------- formatting ----------

const suns = (m) => `${sig(m, 3)} ${m === 1 ? 'Sun' : 'Suns'}`;
function period(yr) {
  if (yr >= 2) return `${sig(yr, 3)} years`;
  const d = yr * 365.25;
  if (d >= 2) return `${sig(d, 3)} days`;
  const h = d * 24;
  if (h >= 2) return `${sig(h, 3)} hours`;
  const m = h * 60;
  if (m >= 2) return `${sig(m)} minutes`;
  const s = m * 60;
  return s >= 1 ? `${sig(s)} seconds` : `${sig(s * 1000)} thousandths of a second`;
}
function gap(au) {
  if (au >= 0.1) return `${sig(au, 3)} AU`;
  return fmtKm(au * AU_KM);
}
function forHowLong(yr) {
  if (yr >= 1e13) return `${fmtRatio(yr / 1.38e10)} times the age of the universe`;
  if (yr >= 1) return fmtYears(yr / 1e9);
  return period(yr);
}

// ---------- state ----------

let s = null; // { k1, m1, k2, m2, a, w, fill1, fill2, r1, r2 }
let pair = null; // the real pair this still is, if nothing has been changed
let o = null;

const log = (lo, hi) => ({ at: (v) => lo * (hi / lo) ** v, of: (x) => Math.log(x / lo) / Math.log(hi / lo) });
const massScale = (kind) => log(KINDS[kind].lo, KINDS[kind].hi);
const gapScale = log(A_LO, A_HI);
const swellScale = () => log(1, Math.max(1.01, W_HI / baseRadius('ms', s.m1)));

function load(p) {
  pair = p;
  s = { k1: p.k1, m1: p.m1, k2: p.k2, m2: p.m2, a: p.a, w: 1, fill1: p.fill1, fill2: p.fill2, r1: p.r1, r2: p.r2 };
  update();
}
/** The pair has been changed by hand: let go of the real pair's measured sizes, keeping what is on screen. */
function custom(changed) {
  if (pair) {
    if (s.k1 === 'ms') s.w = o.R1 / baseRadius('ms', s.m1);
    if (s.fill2) s.r2 = o.R2;
    s.fill1 = s.fill2 = false; s.r1 = null;
    pair = null;
  }
  if (changed === 2) s.r2 = null;
}
function setKind(i, kind) {
  custom(i);
  const k = KINDS[kind];
  s[`k${i}`] = kind;
  s[`m${i}`] = clamp(s[`m${i}`], k.lo, k.hi);
  if (i === 1) s.w = 1;
  update();
}

// ---------- the panels ----------

$('rows').innerHTML = PAIRS.map((p) => {
  const made = solve({ ...p, w: 1 });
  const dot = (kind, T) => (kind === 'bh' ? 'background:#000;box-shadow:inset 0 0 0 1px #ffab5c' : `background:${rgba(starRgb(T))}`);
  // Two of the pairs are close enough to photograph as two stars.
  const photo = { sirius: 'sirius', alphacen: 'alphacen' }[p.id];
  return `<li${photo ? ' class="withPhoto"' : ''}><button type="button" data-pair="${p.id}" aria-pressed="false">
      <i style="${dot(p.k1, made.T1)}"></i>
      <span>${p.name}<small>${p.tag}</small></span>
      <em>${period(made.periodYr)}</em>
    </button>${photo ? thumbHtml(photo) : ''}</li>`;
}).join('');
$('rows').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-pair]');
  if (b) load(PAIRS.find((p) => p.id === b.dataset.pair));
});

for (const i of [1, 2]) {
  $(`kind${i}`).innerHTML = Object.entries(KINDS).map(([id, k]) => `<button type="button" data-kind="${id}" aria-pressed="false">${k.name}</button>`).join('');
  $(`kind${i}`).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) setKind(i, b.dataset.kind);
  });
}

$('know').innerHTML = [
  '<b>The heavier the star, the likelier a partner.</b> About 44% of stars like the Sun are in pairs or larger groups, and more than 90% of the heaviest, O-type stars. Only about a quarter of red dwarfs are.',
  '<b>Binaries are how stars are weighed.</b> Kepler’s third law gives the combined mass from just the distance apart and the time for one trip around. Almost every star mass we know comes from a pair.',
  '<b>Both orbit the balance point,</b> the center of mass. The heavier one moves in the smaller circle, and the lighter one moves faster.',
  '<b>The Roche lobe</b> is the teardrop of space where a star’s own gravity wins. Gas beyond it belongs to the companion, or to neither. It is named for Édouard Roche, who worked it out in the mid-1800s.',
  '<b>The heavier star ages first,</b> so it is the first to swell and spill. That is how a pair can end up with the more evolved star being the lighter one, as in Algol.',
  '<b>Three ways to find them:</b> visual binaries are seen as two points; spectroscopic binaries show their motion as shifting lines in the spectrum; eclipsing binaries dim as one crosses the other.',
  '<b>A white dwarf that gains enough</b> from its partner can be destroyed in a <a href="typeia">Type Ia supernova</a>.',
].map((t) => `<li>${t}</li>`).join('');

function names() {
  if (pair) return [cap(pair.n1), cap(pair.n2)];
  const n = (k, word) => (k === 'ms' ? `${word} star` : s.k1 === s.k2 ? `${word} ${KINDS[k].name.toLowerCase()}` : KINDS[k].name);
  return [n(s.k1, 'First'), n(s.k2, 'Second')];
}

function update() {
  s.a = clamp(s.a, Math.max(A_LO, minSeparation(s)), A_HI);
  o = solve(s);
  const c = CLASSES[o.cls];
  const [n1, n2] = names();

  // The dock.
  $('m1').value = massScale(s.k1).of(s.m1) * 1000; $('m1Out').textContent = suns(s.m1);
  $('m2').value = massScale(s.k2).of(s.m2) * 1000; $('m2Out').textContent = suns(s.m2);
  $('a').value = gapScale.of(s.a) * 1000; $('aOut').textContent = gap(s.a);
  const canSwell = s.k1 === 'ms';
  $('w').disabled = !canSwell;
  $('w').value = canSwell ? swellScale().of(clamp(o.R1 / baseRadius('ms', s.m1), 1, 1e9)) * 1000 : 0;
  $('wOut').textContent = canSwell ? `${sig(o.R1)}× the Sun’s width` : `${KINDS[s.k1].a} cannot swell`;

  // The left column.
  let title = c.title;
  if (o.cls === 'xray' || o.cls === 'wind') title = title.replace('A dead star', cap(KINDS[compact(s.k2) ? s.k2 : s.k1].a));
  $('name').textContent = pair ? pair.name : title;
  $('cls').textContent = pair && o.cls === 'compact' ? `${c.sub}: ${pair.tag.toLowerCase()}` : c.sub;
  $('text').textContent = pair ? `${pair.note} ${c.text}` : c.text;

  const pct = (f) => (f >= 0.999 ? 'all of it: it overflows' : f >= 0.1 ? `${Math.round(f * 100)}%` : f >= 0.001 ? `${sig(f * 100)}%` : 'almost none');
  const width = (R) => fmtKm(2 * R * R_SUN_KM);
  const the = (n) => (pair ? n.replace(/^(The|Its) /, (m) => m.toLowerCase()) : `the ${n.toLowerCase()}`);
  const inside = o.cm < o.R1 ? `inside ${the(n1)}` : o.aR - o.cm < o.R2 ? `inside ${the(n2)}` : `${Math.round((o.cm / o.aR) * 100)}% of the way from the first to the second`;
  const vitals = [
    ['One trip around takes', period(o.periodYr)],
    ['Distance apart', s.a >= 0.1 ? `${sig(s.a, 3)} AU <small>${fmtKm(s.a * AU_KM)}</small>` : `${fmtKm(s.a * AU_KM)} <small>${sig(o.aR / 2, 3)} Suns side by side would span it</small>`],
    [`${n1}: speed`, `${sig(o.v1, 3)} km/s`],
    [`${n2}: speed`, `${sig(o.v2, 3)} km/s`],
    [`${n1}: width`, width(o.R1)],
    [`${n2}: width`, width(o.R2)],
    ['Balance point', inside],
    ['Combined mass', suns(o.M)],
  ];
  if (o.cls === 'compact') vitals.push(['Gravitational waves merge them in', forHowLong(o.mergeYr)]);
  else {
    if (s.k1 === 'ms') vitals.push([`${n1}: lobe filled`, pct(o.fill1)]);
    if (s.k2 === 'ms') vitals.push([`${n2}: lobe filled`, pct(o.fill2)]);
  }
  $('vitals').innerHTML = vitals.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const tiny = Math.min(o.R1, o.R2) / o.aR < 0.012;
  $('honest').textContent = `Seen from above the orbit. Masses compare with the Sun. The gap and the stars are drawn at one scale${tiny ? ', except that anything too small to see is drawn as a dot a few pixels wide' : ''}. Orbits are drawn as circles and sped up, wide pairs far more than close ones; many real orbits are stretched ellipses. Star sizes and colors away from the real pairs come from rough rules for ordinary stars.${o.cls === 'envelope' ? ' A common envelope does not last: the orbit shrinks within years to centuries. This is one moment of it, held still at the gap you set, so the trip time shown would not stay true for long.' : ''}`;

  const links = (pair?.links || []).map(([href, text]) => `<a href="${href}">${text}</a>`);
  const wd = s.k1 === 'wd' ? s.m1 : s.k2 === 'wd' ? s.m2 : 0;
  if (o.cls === 'cv') links.push(`<a href="typeia?m=${sig(Math.min(wd, 1.35), 3)}">Where this can lead: a Type Ia supernova</a>`);
  if (s.k1 === 'wd' && s.k2 === 'wd') links.push(`<a href="typeia?route=merge&m=${sig(clamp(o.M, 1, 2.4), 3)}">What happens when two white dwarfs merge</a>`);
  $('links').innerHTML = links.length ? `${links.join(' · ')}.` : '';

  for (const b of $('rows').querySelectorAll('button')) b.setAttribute('aria-pressed', String(pair?.id === b.dataset.pair));
  for (const i of [1, 2]) for (const b of $(`kind${i}`).children) b.setAttribute('aria-pressed', String(b.dataset.kind === s[`k${i}`]));

  const url = new URL(location.href);
  url.search = pair ? `?pair=${pair.id}` : `?k1=${s.k1}&m1=${+s.m1.toPrecision(3)}&k2=${s.k2}&m2=${+s.m2.toPrecision(3)}&a=${+s.a.toPrecision(3)}&w=${+(o.R1 / baseRadius(s.k1, s.m1)).toPrecision(3)}`;
  history.replaceState(null, '', url);
}

$('m1').addEventListener('input', () => { custom(1); s.m1 = massScale(s.k1).at($('m1').value / 1000); update(); });
$('m2').addEventListener('input', () => { custom(2); s.m2 = massScale(s.k2).at($('m2').value / 1000); update(); });
$('a').addEventListener('input', () => { custom(0); s.a = gapScale.at($('a').value / 1000); update(); });
$('w').addEventListener('input', () => { custom(1); s.w = swellScale().at($('w').value / 1000); update(); });

// ---------- the sky and the stage ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
const background = createBackground(scene);

const stage = $('stage');
const ctx = stage.getContext('2d');
let W = 0, H = 0;
let R = { x: 0, y: 0, w: 1, h: 1 };

function layout() {
  const edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edge')) || 20;
  const dockTop = document.querySelector('.dock').getBoundingClientRect().top;
  if (W <= 860) {
    const tabs = document.querySelector('.sheetTabs');
    const top = (tabs ? tabs.getBoundingClientRect().bottom : 120) + 14;
    R = { x: 14, y: top, w: W - 28, h: dockTop - top - 12 };
  } else {
    const left = document.querySelector('.ident').getBoundingClientRect().right + 28;
    const right = $('panel').getBoundingClientRect().left - 28;
    R = { x: left, y: edge + 6, w: right - left, h: dockTop - edge - 22 };
  }
  R.w = Math.max(R.w, 40); R.h = Math.max(R.h, 40);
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
  layout();
}
addEventListener('resize', resize);
new ResizeObserver(layout).observe(document.querySelector('.dock'));

let last = performance.now(), phase = 0.5;
const t0 = last;
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const time = (now - t0) / 1000;
  camera.rotation.set(0.2, 2.4 + (still ? 0 : time * 0.003), 0, 'YXZ');
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  // One trip around on screen takes from 2 to 26 seconds, growing with the logarithm of the real time.
  const turn = clamp(5 + 2.6 * Math.log10(o.periodYr * 365.25), 2.2, 26);
  if (!still) phase = (phase + (dt * 2 * Math.PI) / turn) % (2 * Math.PI);
  ctx.clearRect(0, 0, W, H);
  drawPair(ctx, R, s, o, phase, still ? 0 : time, [...names(), gap(s.a)]);
  if (W > 860) {
    const shade = ctx.createLinearGradient(0, 0, R.x + 30, 0);
    shade.addColorStop(0, 'rgba(3,4,10,.9)'); shade.addColorStop(0.8, 'rgba(3,4,10,.8)'); shade.addColorStop(1, 'rgba(3,4,10,0)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, R.x + 30, H);
  }
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
const start = PAIRS.find((p) => p.id === q.get('pair'));
resize();
if (start || !q.get('m1')) load(start || PAIRS[0]);
else {
  const kind = (v) => (KINDS[v] ? v : 'ms');
  const k1 = kind(q.get('k1')), k2 = kind(q.get('k2'));
  const num = (key, lo, hi, d) => clamp(Number(q.get(key)) || d, lo, hi);
  s = { k1, m1: num('m1', KINDS[k1].lo, KINDS[k1].hi, 1), k2, m2: num('m2', KINDS[k2].lo, KINDS[k2].hi, 1), a: num('a', A_LO, A_HI, 1), w: num('w', 1, 1e5, 1) };
  update();
}
document.fonts.ready.then(layout);
requestAnimationFrame(frame);

fadeWhenMore(document.querySelector('.about'));
window.__binary = { load: (id) => load(PAIRS.find((p) => p.id === id)), set(patch) { custom(patch.m2 || patch.k2 ? 2 : 1); Object.assign(s, patch); update(); }, get state() { return { s, o }; } };
