// The nebulae page: five kinds of cloud. Three of them are one scene, a cloud
// and a star you can heat and move; the other two are shells you can age. The
// panel shows the spectrum that tells the kinds apart.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { KINDS, LINES, FACTS, INTRO, AGE, T_LO, T_HI, D_HI, CLOUD_R, IONIZE_T, cloud, planetary, remnant, spectralType, oxygen } from './model.js';
import { drawNebula } from './stage.js';
import { thumbHtml } from '../photo.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const ly = (x) => (x >= 0.95 ? `${sig(x)} light-years` : `${sig(x)} of a light-year`);
const years = (y) => `${sig(y)} years`;
function kelvin(T) {
  if (T >= 1e6) return `${sig(T / 1e6)} million K`;
  return `${Number(T.toPrecision(T >= 1e4 ? 2 : 3)).toLocaleString('en-US')} K`;
}
function suns(L) {
  if (L >= 1e6) return `${sig(L / 1e6)} million Suns`;
  if (L >= 1) return `${sig(L)} Suns`;
  return `1/${sig(1 / L)} of the Sun`;
}

// ---------- state ----------

// The cloud scene: the star's temperature and its distance from the middle of the cloud.
let T = 39000, d = 0;
// The two shells: years since the gas was thrown off.
const age = { planetary: 7000, remnant: 972 };
// Which of the two scenes with an age is showing, or null for the cloud scene.
let shellKind = null;
// The two shells can be played through their lives.
let playing = false;

const logScale = (lo, hi) => ({ at: (v) => lo * (hi / lo) ** v, of: (x) => Math.log(x / lo) / Math.log(hi / lo) });
const heat = logScale(T_LO, T_HI);
const far = { at: (v) => D_HI * v * v, of: (x) => Math.sqrt(x / D_HI) };

function now() {
  if (shellKind === 'planetary') return planetary(age.planetary);
  if (shellKind === 'remnant') return remnant(age.remnant);
  return cloud(T, d);
}

// ---------- the spectrum ----------

/** The color of light of one wavelength, in nanometers. */
function hue(nm) {
  const t = (a, b) => (nm - a) / (b - a);
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm < 490) { g = t(440, 490); b = 1; }
  else if (nm < 510) { g = 1; b = 1 - t(490, 510); }
  else if (nm < 580) { r = t(510, 580); g = 1; }
  else if (nm < 645) { r = 1; g = 1 - t(580, 645); }
  else r = 1;
  const edge = nm < 420 ? 0.4 + 0.6 * t(380, 420) : nm > 680 ? 0.4 + 0.6 * (720 - nm) / 40 : 1;
  return [r, g, b].map((v) => Math.round(255 * Math.max(0, v) * edge));
}
const SX0 = 8, SX1 = 292, NM0 = 400, NM1 = 700;
const sx = (nm) => SX0 + ((nm - NM0) / (NM1 - NM0)) * (SX1 - SX0);
const BAND = Array.from({ length: 31 }, (_, i) => NM0 + i * 10);

function drawSpectrum(shownKind, o) {
  // A planetary nebula whose core is still cool shows only reflected light.
  const kind = shownKind === 'planetary' && !o.glows ? 'reflection' : shownKind;
  const sp = KINDS[kind].spectrum;
  // Oxygen's green lines need a very hot star, so they fade out for cooler ones.
  const ox = kind === 'emission' || kind === 'planetary' ? oxygen(o.T) : 1;
  // Reflected light keeps the star's colors, with the blue end strengthened.
  const tilt = (nm) => (kind === 'reflection' ? clamp(0.35 + (700 - nm) / 330) * clamp(0.5 + (o.shine ?? 0.6) * 0.6) : sp.glow);
  const stops = BAND.map((nm) => `<stop offset="${((nm - NM0) / (NM1 - NM0)) * 100}%" stop-color="rgb(${hue(nm)})" stop-opacity="${tilt(nm).toFixed(2)}"/>`).join('');
  const strength = (id, s) => (id === 'O3' || id === 'O3b' ? s * ox : s);
  const lines = Object.entries(sp.lines).map(([id, s0]) => {
    const s = strength(id, s0), [nm] = LINES[id], c = hue(nm);
    if (s < 0.02) return '';
    return `<rect x="${sx(nm) - 1.4}" y="${50 - 34 * s}" width="2.8" height="${34 * s + 4}" fill="rgb(${c})" style="filter:drop-shadow(0 0 3px rgb(${c}))"/>`;
  }).join('');
  // The star's own dark lines, carried along in reflected light.
  const darkLines = kind === 'reflection' ? [656.3, 486.1, 434.0, 410.2].map((nm) => `<rect x="${sx(nm) - 0.8}" y="16" width="1.6" height="38" fill="#03040a" opacity=".85"/>`).join('') : '';
  const named = Object.entries(sp.lines).filter(([id, s]) => strength(id, s) >= 0.6 && LINES[id][1]).sort((a, b) => LINES[a[0]][0] - LINES[b[0]][0]);
  const names = named.map(([id], i) => {
    const [nm, name] = LINES[id];
    const anchor = i === 0 ? 'start' : i === named.length - 1 ? 'end' : 'middle';
    return `<text x="${clamp(sx(nm), SX0, SX1)}" y="${i % 2 ? 80 : 68}" text-anchor="${anchor}" fill="rgb(${hue(nm)})" style="fill:rgb(${hue(nm)})">${name}</text>`;
  }).join('');
  $('spectrum').innerHTML = `
    <defs><linearGradient id="band" x1="0" x2="1" y1="0" y2="0">${stops}</linearGradient></defs>
    <rect x="${SX0}" y="16" width="${SX1 - SX0}" height="38" fill="url(#band)" rx="2"/>
    ${darkLines}${lines}
    <rect class="frame" x="${SX0}" y="16" width="${SX1 - SX0}" height="38" rx="2"/>
    <text x="${SX0}" y="10">violet, 400 nm</text><text x="${SX1}" y="10" text-anchor="end">red, 700 nm</text>
    ${names || `<text x="${(SX0 + SX1) / 2}" y="70" text-anchor="middle">${kind === 'dark' ? 'nothing to see in visible light' : 'every color, no bright lines'}</text>`}`;
  $('specNote').textContent = shownKind === 'planetary' && !o.glows ? 'Not glowing yet. The core is still too cool to ionize the shell, so it shows only by reflected light, like a reflection nebula.' : sp.note;
}

// ---------- the panels ----------

$('kinds').innerHTML = Object.entries(KINDS).map(([id, k]) => `<button type="button" data-kind="${id}" aria-pressed="false">${k.short}</button>`).join('');
$('intro').textContent = INTRO;
$('know').innerHTML = FACTS.map((t) => `<li>${t}</li>`).join('');

let shown = '';
function render() {
  const o = now(), kind = o.kind, k = KINDS[kind];
  const shellScene = shellKind !== null;

  // The dock.
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  $('ctlB').style.display = shellScene ? 'none' : '';
  $('play').style.display = shellScene ? '' : 'none';
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));
  $('ctlA').classList.toggle('heat', !shellScene);
  if (shellScene) {
    const [lo, hi] = AGE[kind];
    $('aLabel').textContent = kind === 'planetary' ? 'Years since the star shed it' : 'Years since the explosion';
    $('a').value = logScale(lo, hi).of(o.age) * 1000;
    $('aOut').textContent = years(o.age);
  } else {
    $('aLabel').textContent = 'The star’s surface';
    $('a').value = heat.of(T) * 1000;
    $('aOut').textContent = kelvin(T);
    $('b').value = far.of(d) * 1000;
    $('bOut').textContent = d < CLOUD_R ? `inside the cloud` : `${sig(d - CLOUD_R)} light-years from its edge`;
  }

  // The left column.
  $('name').textContent = k.name;
  $('lit').textContent = o.mixed ? `${k.lit}, with ${o.inside ? 'a glowing patch around the star' : 'a glowing rim on the side facing it'}` : k.lit;
  $('text').textContent = k.text;
  let vitals, honest;
  if (!shellScene) {
    const sp = spectralType(T);
    const why = kind === 'emission' ? 'yes: its gas is ionized'
      : o.mixed ? (o.inside ? 'only a small patch around it' : 'only a thin rim on the side facing it')
        : o.Q ? 'no: too little ultraviolet reaches it'
          : `no: stars under about ${kelvin(IONIZE_T)} give off too little ultraviolet`;
    vitals = [
      ['The star', `${kelvin(T)} <small>${sp.name}, spectral type ${sp.letter}</small>`],
      ['Its brightness', suns(o.L)],
      ['Where it is', o.inside ? 'inside the cloud' : `${sig(o.gap)} light-years from the cloud’s edge`],
      ['Can it make the cloud glow?', why],
      ['Its ultraviolet gets into the cloud', o.depth >= 0.05 ? `${ly(o.depth)} <small>in gas of 100 atoms per cm³</small>` : 'almost nowhere'],
      ['The cloud looks', kind === 'emission' ? (o.share < 0.8 && o.shine > 0.3 ? 'red where it glows, blue beyond' : 'red and pink') : o.mixed ? `blue, with a red ${o.inside ? 'glow near the star' : 'rim'}` : kind === 'reflection' ? `blue, ${o.shine > 0.6 ? 'and bright' : o.shine > 0.3 ? 'and faint' : 'and very faint'}` : 'black against the sky'],
      ['Temperature of the cloud', kind === 'emission' ? 'about 10,000 K <small>where it glows</small>' : '10 to 20 K <small>about −260 °C</small>'],
      ['The cloud', `${CLOUD_R * 2} light-years across`],
    ];
    honest = 'One picture, to one scale, and the ruler shows it. The star’s brightness for its temperature is that of an ordinary star, not a giant. The 25,000 K line is a soft one: a slightly cooler star still lights a small patch. How far ultraviolet light gets depends strongly on how dense the gas is, and the space outside the cloud is treated as empty. The threshold for a cloud to show by reflected light is a simple rule, not a measurement.';
  } else if (kind === 'planetary') {
    vitals = [
      ['Age', years(o.age)],
      ['Width', ly(2 * o.radius)],
      ['Stage', o.stage],
      ['The star in the middle', `${kelvin(o.T)} <small>${o.glows ? 'a bare core, becoming a white dwarf' : 'not yet hot enough to light the shell'}</small>`],
      ['Growing at', `${o.speed} km/s`],
      ['Gas in the shell', 'about 0.1 to 0.5 Suns'],
      ['Seen for', 'about 20,000 years'],
      ['In our galaxy now', 'about 4,000 known'],
    ];
    honest = 'The shell grows far less on screen than in reality (about 3 times, against 250), so read its real width from the ruler. The speed is a typical value, and the central star’s temperature follows a middling track: heavier cores heat up much faster. Real planetary nebulae are rarely round: most have two lobes, rings or jets, shaped by a companion star or by magnetic fields.';
  } else {
    vitals = [
      ['Age', years(o.age)],
      ['Width', ly(2 * o.radius)],
      ['Stage', o.stage],
      ['Edge moving at', `${sig(o.speed)} km/s`],
      ['Gas behind the shock', o.T > 5e7 ? 'tens of millions of K <small>its electrons; the heavier particles are hotter still</small>' : kelvin(o.T)],
      ['Shines mostly in', o.T > 2e6 ? 'X-rays and radio waves' : o.T > 1e5 ? 'ultraviolet and visible threads' : 'visible threads, fading'],
      ['Energy of the explosion', '10⁴⁴ joules <small>the Sun’s whole output for 8 billion years</small>'],
      ['Gone after', 'about 100,000 years'],
    ];
    honest = 'The shell grows far less on screen than in reality, so read its real width from the ruler. Sizes and speeds are for a standard explosion in gas of 1 atom per cubic centimeter; real remnants differ by a factor of a few, larger in thinner gas. The dot in the middle is the neutron star a collapsing star leaves: a Type Ia leaves none, and a real one is kicked off center.';
  }
  $('vitals').innerHTML = vitals.map(([key, v]) => `<div><dt>${key}</dt><dd>${v}</dd></div>`).join('');
  $('honest').textContent = honest;
  $('links').innerHTML = k.links.length ? `${k.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.` : '';

  // The right panel.
  drawSpectrum(kind, o);
  if (shown !== kind) {
    shown = kind;
    // Each row sets the scene to match; the picture beside it opens a real photograph.
    $('rows').innerHTML = k.examples.map((x, i) => `
      <li class="withPhoto"><button type="button" data-i="${i}">
        <i style="background:${{ dark: '#1b1e2c', reflection: '#7f9dff', emission: '#ff5d74', planetary: '#46d7be', remnant: '#c9b6ff' }[kind]}"></i>
        <span>${x.name}<small>${x.sub}</small></span><em></em>
      </button>${thumbHtml(x.photo)}</li>`).join('');
    const tab = document.querySelector('.sheetTabs [data-sheet="panel"]');
    if (tab) tab.textContent = 'Spectrum';
  }

  const url = new URL(location.href);
  url.search = shellScene ? `?kind=${kind}&age=${Math.round(o.age)}` : `?t=${Math.round(T)}&d=${+d.toPrecision(2)}`;
  // Not while playing: browsers limit how often the address can be rewritten.
  if (!playing) history.replaceState(null, '', url);
}

/** Choosing a kind sets the scene up as a typical one of that kind. */
function choose(kind) {
  playing = false;
  const first = KINDS[kind].examples[0].set;
  if (kind === 'planetary' || kind === 'remnant') { shellKind = kind; }
  else { shellKind = null; T = first.T; d = first.d; }
  render();
}

$('kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b.dataset.kind); });
$('rows').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  const set = KINDS[now().kind].examples[Number(b.dataset.i)].set;
  playing = false;
  if (set.age) age[shellKind] = set.age; else { T = set.T; d = set.d; }
  render();
});
$('a').addEventListener('input', () => {
  const v = $('a').value / 1000;
  playing = false;
  if (shellKind) age[shellKind] = logScale(...AGE[shellKind]).at(v); else T = heat.at(v);
  render();
});
$('play').addEventListener('click', () => {
  if (!shellKind) return;
  const [lo, hi] = AGE[shellKind];
  // From the end, Play starts again from the beginning.
  if (!playing && age[shellKind] >= hi * 0.999) age[shellKind] = lo;
  playing = !playing;
  render();
});
$('b').addEventListener('input', () => { d = far.at($('b').value / 1000); render(); });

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

const t0 = performance.now();
let last = t0;
function frame(t) {
  const time = (t - t0) / 1000, dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
  last = t;
  if (playing && shellKind) {
    // The whole life in about 16 seconds, at an even pace along the slider.
    const sc = logScale(...AGE[shellKind]), v = Math.min(1, sc.of(age[shellKind]) + dt / 16);
    age[shellKind] = sc.at(v);
    if (v >= 1) playing = false;
    render();
  }
  camera.rotation.y = 2.4 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H);
  if (W > 0 && H > 0) drawNebula(ctx, W, H, now(), still ? 0 : time);
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
if (q.get('kind') === 'planetary' || q.get('kind') === 'remnant') {
  shellKind = q.get('kind');
  const [lo, hi] = AGE[shellKind];
  if (Number(q.get('age'))) age[shellKind] = clamp(Number(q.get('age')), lo, hi);
} else if (KINDS[q.get('kind')]) {
  ({ T, d } = KINDS[q.get('kind')].examples[0].set);
} else if (q.get('t')) {
  T = clamp(Number(q.get('t')) || T, T_LO, T_HI);
  d = clamp(Number(q.get('d')) || 0, 0, D_HI);
}
render();
requestAnimationFrame(frame);

fadeWhenMore(document.querySelector('.about'));
window.__nebula = { choose, set(p) { if (p.age) age[shellKind] = p.age; if (p.T) T = p.T; if (p.d != null) d = p.d; render(); }, get state() { return now(); } };
