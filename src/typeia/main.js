// The Type Ia page: a white dwarf gaining mass until its carbon ignites. Two
// routes (fed by a companion, or merging with another white dwarf), a slider
// for the mass, and a timeline in three acts, laid out like the death page.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { stripHtml } from '../photo.js';
import { ROUTES, LIMIT, IGNITE, ACT_ENDS, CURVE_IA, CURVE_II, FACTS, outcome, widthKm, magAt } from './model.js';
import { drawIa } from './stage.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 3) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const suns = (m) => `${sig(m)} ${sig(m) === '1' ? 'Sun' : 'Suns'}`;

// ---------- state ----------

const params = new URLSearchParams(location.search);
let route = ROUTES[params.get('route')] ? params.get('route') : 'feed';
let mass = clamp(Number(params.get('m')) || ROUTES[route].start, ROUTES[route].lo, ROUTES[route].hi);
let p = still ? 0.3 : 0;
let playing = !still;

// ---------- the right panel ----------

const G0 = 0.4, G1 = 1.6;
const gx = (m) => 12 + (clamp(m, G0, G1) - G0) / (G1 - G0) * 276;
$('gauge').innerHTML = `
  <rect x="${gx(G0)}" y="26" width="${gx(IGNITE) - gx(G0)}" height="10" fill="#f0a050" rx="2"/>
  <rect x="${gx(IGNITE)}" y="26" width="${gx(LIMIT) - gx(IGNITE)}" height="10" fill="#ff5d4a"/>
  <rect x="${gx(LIMIT)}" y="26" width="${gx(G1) - gx(LIMIT)}" height="10" fill="rgba(190,205,240,.14)" rx="2"/>
  <text x="${gx(0.85)}" y="18" text-anchor="middle">A white dwarf can hold itself up</text>
  <text x="${gx(G1)}" y="18" text-anchor="end" class="faint">too heavy</text>
  <line class="lim" x1="${gx(LIMIT)}" x2="${gx(LIMIT)}" y1="22" y2="46"/>
  <text class="faint" x="${gx(LIMIT) + 3}" y="58" text-anchor="end">the limit: 1.44</text>
  <text class="faint" x="${gx(G0)}" y="72">mass of the white dwarf</text>
  <text class="faint" x="${gx(0.6)}" y="50" text-anchor="middle">0.6</text><text class="faint" x="${gx(1)}" y="50" text-anchor="middle">1.0</text>
  <circle class="other" id="gOther" cy="31" r="3.5"/>
  <circle class="here" id="gHere" cy="31" r="5"/>`;

const CX0 = 36, CX1 = 292, CY0 = 12, CY1 = 136, DAYS = 150, MAG0 = -20, MAG1 = -13;
const px = (d) => CX0 + (d / DAYS) * (CX1 - CX0), py = (m) => CY0 + ((m - MAG0) / (MAG1 - MAG0)) * (CY1 - CY0);
const path = (curve) => curve.filter(([, m]) => m >= MAG0 && m <= MAG1 + 2).map(([d, m], i) => `${i ? 'L' : 'M'}${px(d).toFixed(1)},${Math.min(py(m), CY1).toFixed(1)}`).join('');
$('curve').innerHTML = `
  <rect class="plot" x="${CX0}" y="${CY0}" width="${CX1 - CX0}" height="${CY1 - CY0}" rx="3"/>
  ${[50, 100].map((d) => `<line class="grid" x1="${px(d)}" x2="${px(d)}" y1="${CY0}" y2="${CY1}"/>`).join('')}
  ${[0, 50, 100, 150].map((d) => `<text class="faint" x="${px(d)}" y="${CY1 + 13}" text-anchor="middle">${d}</text>`).join('')}
  ${[[-19.3, '5 billion Suns'], [-16.8, '450 million']].map(([m, t]) => `<line class="grid" x1="${CX0}" x2="${CX1}" y1="${py(m)}" y2="${py(m)}"/><text class="faint" x="${CX1 - 4}" y="${py(m) - 3}" text-anchor="end">${t}</text>`).join('')}
  <text class="faint" x="${(CX0 + CX1) / 2}" y="${CY1 + 27}" text-anchor="middle">days since the explosion</text>
  <text class="faint" x="${CX0 - 6}" y="${CY0 + 8}" text-anchor="end">bright</text><text class="faint" x="${CX0 - 6}" y="${CY1}" text-anchor="end">faint</text>
  <path class="ii" d="${path(CURVE_II)}"/>
  <path class="ia" d="${path(CURVE_IA)}"/>
  <text class="lab" x="${px(30)}" y="${py(-19.4)}">Type Ia</text>
  <text x="${px(6)}" y="${py(-15.85)}">Type II, a collapsing giant</text>
  <circle class="here" id="cHere" r="5"/>`;
$('know').innerHTML = FACTS.map((t) => `<li>${t}</li>`).join('');
$('photos').innerHTML = stripHtml([['sn1994d', 'SN 1994D in its galaxy'], ['sn1006', 'SN 1006'], ['tycho', 'Tycho’s, 1572'], ['kepler', 'Kepler’s, 1604']]);
$('routes').innerHTML = Object.entries(ROUTES).map(([id, r]) => `<button type="button" data-route="${id}" aria-pressed="false">${r.name}</button>`).join('');

// ---------- rendering the panels ----------

let storyKey = '';
function render() {
  const o = outcome(route, mass, p), r = ROUTES[route];

  $('mass').value = ((mass - r.lo) / (r.hi - r.lo)) * 1000;
  $('massLabel').textContent = r.slider;
  $('massOut').textContent = suns(mass);
  $('scrub').value = p * 1000;
  for (const b of $('routes').children) b.setAttribute('aria-pressed', String(b.dataset.route === route));

  if (storyKey !== o.story.title) {
    storyKey = o.story.title;
    $('fate').textContent = o.story.title;
    $('track').innerHTML = o.story.acts.map((a, i) => `<div class="seg" style="flex:${ACT_ENDS[i] - (ACT_ENDS[i - 1] || 0)} 0 0"><span>${a.name}</span></div>`).join('');
  }
  const act = o.story.acts[o.act];
  $('act').textContent = act.name;
  $('actText').textContent = act.text;
  $('ageBubble').textContent = o.gone && o.day >= 1 ? `${Math.round(o.day)} days after the explosion` : act.when || 'the weeks after';
  $('ageBubble').style.left = `${p * 100}%`;
  $('ageBubble').dataset.edge = p < 0.14 ? 'l' : p > 0.8 ? 'r' : '';

  const km = widthKm(o.now), mag = magAt(CURVE_IA, o.day);
  const vitals = [];
  if (route === 'feed') {
    vitals.push(['White dwarf’s mass now', o.gone ? 'gone' : suns(o.now)]);
    vitals.push(['Still to gain', o.gone || o.now >= IGNITE - 0.0005 ? 'nothing: the carbon has lit' : suns(IGNITE - o.now)]);
  } else {
    vitals.push(['The two white dwarfs', `${sig(o.heavy)} and ${sig(o.light)} Suns`]);
    vitals.push(['Together', `${suns(mass)} <small>${o.explodes ? 'more than one white dwarf can hold' : 'less than the limit'}</small>`]);
  }
  vitals.push(['Its width now', o.gone ? 'a cloud, growing 1.7 billion km a day' : `${sig(km, 2)} km <small>${sig(km / 12742, 2)}× Earth</small>`]);
  vitals.push(['The limit', `1.44 Suns <small>carbon ignites near 1.38</small>`]);
  if (o.explodes) {
    vitals.push(['Brightness now', o.gone ? `${brightness(mag)} Suns` : 'a faint white dwarf']);
    vitals.push(['At its brightest', '5 billion Suns <small>about 18 days after</small>']);
    vitals.push(['Leaves behind', 'nothing <small>a cloud of nickel, iron and silicon</small>']);
    vitals.push(['Thrown out at', 'about 10,000 km/s <small>3% of the speed of light</small>']);
  } else {
    vitals.push(['Explosion', 'none']);
    vitals.push(['Leaves behind', `one white dwarf <small>about ${suns(mass)}</small>`]);
  }
  $('vitals').innerHTML = vitals.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const drawn = ' The supernova on screen brightens and fades with the light curve beside it (compressed, or its first days would be too faint to see) and reddens as it cools; its clumps and threads are illustration.';
  $('honest').textContent = (route === 'feed'
    ? 'Masses compare with the Sun. Nothing on screen is to scale: the giant is tens of thousands of times wider than the white dwarf. No one has yet caught a companion star next to a Type Ia, and in many real pairs nova outbursts blow the gained gas off again, so how often this route works is an open question.'
    : 'Masses compare with the Sun. Nothing on screen is to scale. The rule used here (explode if the two together reach 1.38 Suns) is a simplification: lighter pairs may also explode if helium on the surface detonates first, and some heavy mergers may collapse to a neutron star instead.') + (o.explodes ? drawn : '');
  $('examples').innerHTML = `${route === 'feed'
    ? '<a href="binary?pair=tcrb">A pair where a white dwarf is feeding now</a>'
    : '<a href="binary?pair=psr">Two dead stars spiraling together</a>'} · <a href="death?m=3">How a white dwarf is made</a> · <a href="star?star=siriusb">Inside a white dwarf</a>.`;

  $('gHere').setAttribute('cx', gx(o.now));
  $('gHere').style.display = o.gone ? 'none' : '';
  $('gOther').setAttribute('cx', gx(o.light));
  $('gOther').style.display = route === 'merge' && p < ACT_ENDS[0] + (ACT_ENDS[1] - ACT_ENDS[0]) * o.boom ? '' : 'none';
  $('curve').classList.toggle('off', !o.explodes);
  $('cHere').style.display = o.gone ? '' : 'none';
  $('cHere').setAttribute('cx', px(Math.max(o.day, 0.4)));
  $('cHere').setAttribute('cy', Math.min(py(mag), CY1));
  $('curveNote').textContent = o.explodes
    ? 'Representative curves in visible light. A Type Ia rises for about 18 days, then fades at the pace of its radioactive nickel and cobalt. Most Type II supernovae are fainter and hold level for about 100 days while their thick hydrogen envelope clears.'
    : 'This pair is too light to explode, so there is no light curve to follow. Raise the combined mass to 1.38 Suns or more.';
}
function brightness(mag) {
  const L = 10 ** (0.4 * (4.83 - mag));
  if (L >= 1e9) return `${sig(L / 1e9, 2)} billion`;
  if (L >= 1e6) return `${sig(L / 1e6, 2)} million`;
  return sig(L, 2);
}

function setPlaying(on) {
  playing = on;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(on));
}
function link() {
  history.replaceState(null, '', `?route=${route}&m=${+mass.toPrecision(3)}`);
}
function setMass(m) {
  const before = outcome(route, mass, 0).explodes;
  mass = clamp(m, ROUTES[route].lo, ROUTES[route].hi);
  // A different ending starts from its beginning.
  if (outcome(route, mass, 0).explodes !== before && !still) { p = 0; setPlaying(true); }
  link(); render();
}
function setRoute(id) {
  if (id === route) return;
  route = id; mass = ROUTES[id].start;
  p = still ? 0.3 : 0; setPlaying(!still);
  link(); render();
}

$('routes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setRoute(b.dataset.route); });
$('mass').addEventListener('input', () => { const r = ROUTES[route]; setMass(r.lo + ($('mass').value / 1000) * (r.hi - r.lo)); });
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
camera.rotation.set(0.2, 2.4, 0, 'YXZ');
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
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const time = (now - t0) / 1000;
  if (playing) {
    p = Math.min(1, p + dt / 18);
    if (p >= 1) setPlaying(false);
    render();
  }
  camera.rotation.y = 2.4 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  ctx.clearRect(0, 0, W, H);
  if (W > 0 && H > 0) drawIa(ctx, W, H, outcome(route, mass, p), still ? 0 : time);
  requestAnimationFrame(frame);
}

setPlaying(playing);
render();
requestAnimationFrame(frame);

window.__typeia = { setRoute, setMass, setP(v) { p = v; setPlaying(false); render(); } };

fadeWhenMore(document.querySelector('.about'));
