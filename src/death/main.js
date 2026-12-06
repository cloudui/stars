import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { FATES, M_LO, M_HI, fateOf, outcome } from './fates.js';
import { ACT_ENDS } from './stage.js';
import { drawEnding } from './draw.js';
import { fadeWhenMore } from '../fade.js';
import { stripHtml } from '../photo.js';

// Real photographs for each ending. A helium white dwarf has none: no star that light has lived long enough to make one.
const PHOTOS_OF = {
  pn: [['ring', 'The Ring Nebula'], ['helix', 'The Helix Nebula'], ['catseye', 'The Cat’s Eye Nebula']],
  edge: [['crab', 'The Crab Nebula, perhaps one']],
  sn: [['casa', 'Cassiopeia A'], ['sn1987a', 'Supernova 1987A'], ['veil', 'The Veil Nebula']],
  bh: [['n6946', 'A star that vanished'], ['etacar', 'Eta Carinae, a candidate']],
};

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- formatting ----------

const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const suns = (m, n = 2) => `${sig(m, n)} ${m === 1 ? 'Sun' : 'Suns'}`;
function years(y, n = 2) {
  if (y >= 1e12) return `${sig(y / 1e12, n)} trillion years`;
  if (y >= 1e9) return `${sig(y / 1e9, n)} billion years`;
  return `${sig(y / 1e6, n)} million years`;
}
function width(km) {
  const earths = km / 12742;
  if (earths >= 0.3) return `${sig(km)} km <small>${sig(earths)}× Earth</small>`;
  return `${sig(km)} km <small>the size of a city</small>`;
}

// ---------- state ----------

const massOf = (v) => M_LO * Math.pow(M_HI / M_LO, v);
const sliderOf = (m) => Math.log(m / M_LO) / Math.log(M_HI / M_LO);

const params = new URLSearchParams(location.search);
let mass = clamp(Number(params.get('m')) || 1, M_LO, M_HI);
// &p=<0..1> opens the page stopped at that moment (for links and for checking the drawing).
const p0 = params.has('p') ? clamp(Number(params.get('p')) || 0, 0, 1) : null;
let p = p0 !== null ? p0 : still ? 1 : 0;
let playing = !still && p0 === null;

// ---------- the mass scale ----------

const Y0 = 306, Y1 = 22; // bottom and top of the scale, in viewBox units
const my = (m) => Y0 + (Y1 - Y0) * sliderOf(m);
const KNOWN = [['Proxima', 0.12], ['The Sun', 1], ['Sirius A', 2.06], ['Delta Cephei', 4.8], ['Betelgeuse', 18], ['Eta Carinae', 100]];
const EDGES = [[0.08, '0.08 Suns'], [0.5, '0.5'], [25, 'about 25']];

$('map').innerHTML = `
  <text class="axisTitle" x="2" y="12">mass at birth</text>
  ${FATES.map((f) => `<rect class="band" data-fate="${f.id}" x="70" y="${my(f.hi)}" width="16" height="${my(f.lo) - my(f.hi)}" fill="${f.color}" rx="2"/>`).join('')}
  ${EDGES.map(([m, label]) => `<line class="tick" x1="86" x2="92" y1="${my(m)}" y2="${my(m)}"/><text class="edge" x="96" y="${my(m) + 3.5}">${label}</text>`).join('')}
  ${FATES.map((f) => {
    const y = f.id === 'edge' ? my(9) : (my(f.lo) + my(f.hi)) / 2;
    return `<text class="name" data-fate="${f.id}" x="96" y="${y + 4}">${f.mapName}${f.id === 'edge' ? ' (8 to 10)' : ''}</text>`;
  }).join('')}
  ${KNOWN.map(([name, m]) => `<g class="known" data-m="${m}"><circle cx="78" cy="${my(m)}" r="3.2"/><text x="60" y="${my(m) + 3.5}" text-anchor="end">${name}</text></g>`).join('')}
  <text class="edge" x="96" y="${my(0.08) + 17}">below that: a brown dwarf, never a star</text>
  <line class="hereLine" id="hereLine" x1="66" x2="92"/>
  <circle class="here" id="here" cx="78" r="5"/>`;

function massFromPointer(e) {
  const box = $('map').getBoundingClientRect();
  const y = ((e.clientY - box.top) / box.height) * 330;
  return massOf(clamp((y - Y0) / (Y1 - Y0), 0, 1));
}
let dragging = false;
$('map').addEventListener('pointerdown', (e) => {
  const known = e.target.closest('.known');
  setMass(known ? Number(known.dataset.m) : massFromPointer(e));
  dragging = !known;
  if (dragging) $('map').setPointerCapture(e.pointerId);
});
$('map').addEventListener('pointermove', (e) => { if (dragging) setMass(massFromPointer(e)); });
$('map').addEventListener('pointerup', () => { dragging = false; });

// Remnant mass against the two limits.
const lx = (m) => 14 + (Math.min(m, 3.2) / 3.2) * 272;
$('limits').innerHTML = `
  <rect class="zone" data-zone="wd" x="${lx(0)}" y="26" width="${lx(1.4) - lx(0)}" height="10" fill="#f0a050" rx="2"/>
  <rect class="zone" data-zone="ns" x="${lx(1.4)}" y="26" width="${lx(2.2) - lx(1.4)}" height="10" fill="#ff5d4a" rx="2"/>
  <rect class="zone" data-zone="bh" x="${lx(2.2)}" y="26" width="${lx(3.2) - lx(2.2)}" height="10" fill="#8db4ff" rx="2"/>
  <text x="${(lx(0) + lx(1.4)) / 2}" y="18" text-anchor="middle">White dwarf</text>
  <text x="${(lx(1.4) + lx(2.2)) / 2}" y="18" text-anchor="middle">Neutron star</text>
  <text x="${(lx(2.2) + lx(3.2)) / 2}" y="18" text-anchor="middle">Black hole</text>
  <line class="lim" x1="${lx(1.4)}" x2="${lx(1.4)}" y1="22" y2="46"/>
  <line class="lim" x1="${lx(2.2)}" x2="${lx(2.2)}" y1="22" y2="46"/>
  <text class="faint" x="${lx(1.4)}" y="58" text-anchor="middle">1.4 Suns</text>
  <text class="faint" x="${lx(2.2)}" y="58" text-anchor="middle">about 2.2</text>
  <text class="faint" x="${lx(0)}" y="70">mass of what is left</text>
  <circle class="here" id="limHere" cy="31" r="5"/>`;

// ---------- rendering the panels ----------

let fateKey = '';
function render() {
  const o = outcome(mass), f = o.fate;
  const act = p < ACT_ENDS[0] ? 0 : p < ACT_ENDS[1] ? 1 : 2;

  $('mass').value = sliderOf(mass) * 1000;
  $('massOut').textContent = suns(mass);
  $('scrub').value = p * 1000;

  if (fateKey !== f.id) {
    fateKey = f.id;
    $('fate').textContent = f.title;
    $('know').innerHTML = f.facts.map((t) => `<li>${t}</li>`).join('');
    $('photos').innerHTML = PHOTOS_OF[f.id] ? stripHtml(PHOTOS_OF[f.id]) : '<p class="none">None to show: no star this light has lived long enough to end this way.</p>';
    $('track').innerHTML = f.acts.map((a, i) => `<div class="seg" style="flex:${ACT_ENDS[i] - (ACT_ENDS[i - 1] || 0)} 0 0"><span>${a.name}</span></div>`).join('');
    $('examples').innerHTML = f.examples.length
      ? `Watch it happen from the inside: ${f.examples.map((x) => `<a href="star?star=${x.star}&u=${x.u}">${x.name}</a>`).join(' or ')}.`
      : '';
    $('examples').insertAdjacentHTML('beforeend', ` <a id="birthLink" href="birth">How a star of this mass is born</a>. <a id="remLink" href="remnants">What it leaves: ${{ wd: 'the white dwarf', ns: 'the neutron star', bh: 'the black hole' }[f.zone]}</a>.`);
    for (const el of document.querySelectorAll('#map [data-fate]')) el.classList.toggle('on', el.dataset.fate === f.id);
    for (const el of document.querySelectorAll('#limits [data-zone]')) el.classList.toggle('on', el.dataset.zone === f.zone);
  }
  // Some acts are a quick run of stages; show whichever one is on screen.
  let shown = f.acts[act];
  if (shown.steps) {
    const sub = (p - (ACT_ENDS[act - 1] || 0)) / (ACT_ENDS[act] - (ACT_ENDS[act - 1] || 0));
    shown = shown.steps(o.t).find((s) => sub < s.until) || shown;
  }
  $('act').textContent = shown.name;
  $('actText').textContent = shown.text;
  $('ageBubble').textContent = f.acts[act].when;
  $('ageBubble').style.left = `${p * 100}%`;
  $('ageBubble').dataset.edge = p < 0.14 ? 'l' : p > 0.8 ? 'r' : '';

  $('vMass').textContent = suns(mass);
  // A red dwarf below about 0.35 Suns is stirred right through and burns nearly all of its hydrogen, not just the core's.
  $('vLifeLabel').textContent = mass < 0.35 ? 'Burns hydrogen for' : 'Core hydrogen lasts';
  $('vLife').textContent = `about ${years(o.life, o.lifeDigits)}`;
  $('vRem').textContent = f.remnant;
  $('vRemMass').textContent = f.id === 'bh' ? `about ${suns(o.remMass)}` : suns(o.remMass);
  $('vRemSize').innerHTML = width(o.widthKm);
  $('vEject').innerHTML = o.ejected < 0.005 ? 'almost nothing' : `${suns(o.ejected)} <small>${Math.round((o.ejected / mass) * 100)}% of the star</small>`;

  $('birthLink').href = `birth?m=${sig(mass, 3).replace(/,/g, '')}`;
  $('remLink').href = `remnants?m=${+o.remMass.toPrecision(3)}${f.zone === 'ns' && o.remMass < 1.44 ? '&k=ns' : ''}`;
  $('here').setAttribute('cy', my(mass));
  $('hereLine').setAttribute('y1', my(mass)); $('hereLine').setAttribute('y2', my(mass));
  $('limHere').setAttribute('cx', lx(o.remMass));
}

function setMass(m) {
  const before = fateOf(mass);
  mass = clamp(m, M_LO, M_HI);
  // A different ending starts from its beginning.
  if (fateOf(mass) !== before && !still) { p = 0; setPlaying(true); }
  history.replaceState(null, '', `?m=${sig(mass, 3).replace(/,/g, '')}`);
  render();
}
function setPlaying(on) {
  playing = on;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(on));
}

$('mass').addEventListener('input', () => setMass(massOf($('mass').value / 1000)));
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
function frame(now) { draw(now); requestAnimationFrame(frame); }
function draw(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const time = (now - t0) / 1000;
  if (playing) {
    p = Math.min(1, p + dt / 16);
    if (p >= 1) setPlaying(false);
    render();
  }
  camera.rotation.y = 2.4 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  ctx.clearRect(0, 0, W, H);
  const o = outcome(mass);
  drawEnding(ctx, W, H, o.fate, o.t, p, still ? 0 : time);
}

setPlaying(playing);
render();
requestAnimationFrame(frame);

window.__death = { setMass, setP(v) { p = v; setPlaying(false); render(); }, frame: draw };

fadeWhenMore(document.querySelector('.about'));
