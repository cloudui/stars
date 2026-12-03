import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { blackbodyCss } from '../scene/star.js';
import { FATES, M_LO, M_HI, fateOf, outcome } from '../death/fates.js';
import { START, BROWN, LANES } from './map.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const sig = (x, n = 2) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const suns = (m, n = 2) => `${sig(m, n)} ${m === 1 ? 'Sun' : 'Suns'}`;
function years(y, n = 2) {
  if (y >= 1e12) return `${sig(y / 1e12, n)} trillion years`;
  if (y >= 1e9) return `${sig(y / 1e9, n)} billion years`;
  return `${sig(y / 1e6, n)} million years`;
}

// ---------- layout ----------
// The map is laid out in screen pixels for whatever room it has, so the text
// stays one size and the lanes spread to fill the window.

const map = $('lifeMap'), wrap = $('mapWrap');
const G = {}; // geometry for the current size
for (const lane of LANES) {
  lane.color = FATES.find((f) => f.id === lane.fate).color;
  lane.nodes.forEach((n, i) => { n.lane = lane.fate; if (i === 0) n.mass = lane.mass; });
}
const NODES = [...START, ...LANES.flatMap((l) => l.nodes), BROWN];

// Phones: one path at a time, top to bottom, chosen with the mass slider.
function layoutVertical() {
  const W = wrap.clientWidth - 2 * parseFloat(getComputedStyle(wrap).paddingLeft);
  const H = Math.max(410, wrap.clientHeight);
  const gap = (H - 56) / 7;
  const lane = LANES.find((l) => l.fate === fateOf(mass).id);
  const column = [...START, ...lane.nodes];
  Object.assign(G, { W, H, k: 1, compact: false, lane, column, x: 40 });
  column.forEach((n, i) => { n.x = G.x; n.y = 26 + i * gap; });
  BROWN.x = G.x; BROWN.y = 26 + 7 * gap;
}

function layout() {
  const W = Math.max(1100, wrap.clientWidth - 2 * parseFloat(getComputedStyle(wrap).paddingLeft));
  const H = Math.max(428, wrap.clientHeight);
  const TOP = 64, gap = (H - TOP - 60) / 4; // five lanes; the brown dwarf hangs below the protostar
  Object.assign(G, {
    W, H,
    cloud: 70,
    proto: 70 + clamp(W * 0.11, 110, 210),
    k: clamp(gap / 92, 1, 1.35), // glyphs grow a little when there is room
    compact: gap < 92, // too tight for every lane's second line of text
  });
  G.fan = G.proto + clamp(W * 0.09, 100, 180);
  // Each lane's mass range gets a tag of its own on the straight run before the first star.
  const run = clamp(W * 0.1, 128, 160);
  G.ms = G.fan + run;
  G.tag = G.fan + run / 2 - 14;
  G.end = W - 96;
  LANES.forEach((lane, i) => {
    lane.y = TOP + i * gap;
    lane.nodes.forEach((n, j) => { n.x = G.ms + ((G.end - G.ms) * j) / (lane.nodes.length - 1); n.y = lane.y; });
  });
  G.mid = LANES[2].y;
  START[0].x = G.cloud; START[1].x = G.proto;
  START[0].y = START[1].y = G.mid;
  BROWN.x = G.proto; BROWN.y = LANES[4].y;
}
const fan = (y, x1) => `M${G.proto},${G.mid} C${G.proto + 70},${G.mid} ${G.fan - 70},${y} ${G.fan},${y} L${x1},${y}`;

// ---------- drawing ----------

function glyph(n) {
  const c = n.T ? blackbodyCss(n.T) : '#fff';
  switch (n.kind) {
    case 'cloud':
      return `<g class="cloudG"><ellipse cx="-8" cy="3" rx="26" ry="19"/><ellipse cx="12" cy="-6" rx="22" ry="17"/><ellipse cx="6" cy="9" rx="18" ry="12"/></g>`;
    case 'proto':
      return `<path class="jet" d="M0,-9V-27M0,9V27"/><ellipse class="disc" rx="21" ry="4.5"/><circle r="8" fill="#ff9a5c" style="color:#ff9a5c" class="body"/>`;
    case 'event':
      return `<g class="burst">${Array.from({ length: 8 }, (_, i) => `<path d="M0,-11V-17" transform="rotate(${i * 45})"/>`).join('')}<circle r="8"/><circle class="pip" r="2.6"/></g>`;
    case 'hole':
      return `<ellipse class="ring" rx="17" ry="4.5" transform="rotate(-18)"/><circle class="void" r="8"/>`;
    case 'ns':
      return `<path class="beam" d="M0,-24V24" transform="rotate(32)"/><circle r="4" fill="#dbe8ff" style="color:#9fc4ff" class="body"/>`;
    case 'wd':
      return `<circle r="4.5" fill="${c}" style="color:${c}" class="body"/>`;
    case 'brown':
      return `<circle r="6" fill="#8a3f3a" style="color:#8a3f3a" class="body"/>`;
    default:
      return `<circle r="${n.r * G.k}" fill="${c}" style="color:${c}" class="body"/>`;
  }
}

function nodeSvg(n) {
  if (G.vertical) {
    return `<a class="node" data-node="${n.id}" data-lane="${n.lane || ''}" href="${n.links[0].href}" transform="translate(${n.x},${n.y})" aria-label="${n.name}: ${n.sub}">
      <rect class="hit" x="-34" y="-24" width="${G.W - 8}" height="48"/>
      <circle class="halo" r="${Math.max(n.r || 0, 10) + 7}"/>
      <g class="glyph">${glyph(n)}</g>
      <text class="name" x="38" y="-1">${n.name}</text>
      <text class="sub" x="38" y="16">${n.sub}</text>
    </a>`;
  }
  const r = (n.r || 0) * G.k;
  const below = n.kind === 'cloud' ? 38 : n.kind === 'proto' ? 46 : Math.max(r, 10) + 21;
  return `<a class="node" data-node="${n.id}" data-lane="${n.lane || ''}" href="${n.links[0].href}" transform="translate(${n.x},${n.y})" aria-label="${n.name}: ${n.sub}">
    <circle class="hit" r="30"/>
    <circle class="halo" r="${Math.max(r, 10) + 8}"/>
    <g class="glyph">${glyph(n)}</g>
    <text class="name" y="${below}">${n.name}</text>
    <text class="sub" y="${below + 17}">${n.sub}</text>
  </a>`;
}

function drawVertical() {
  layoutVertical();
  const first = G.column[0], last = G.column[G.column.length - 1];
  map.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
  map.style.width = `${G.W}px`;
  map.style.height = `${G.H}px`;
  map.classList.remove('compact');
  map.innerHTML = `
    <path class="lane on" data-lane="${G.lane.fate}" d="M${G.x},${first.y + 22}V${last.y}"/>
    <path class="route" id="route-${G.lane.fate}" d="M${G.x},${first.y}V${last.y}"/>
    <text class="massLabel" x="${G.W - 2}" y="${G.column[2].y - 26}">${G.lane.mass}</text>
    ${[...G.column, BROWN].map(nodeSvg).join('')}
    <circle id="traveller" r="4.5"/>`;
}

function draw() {
  G.passing = undefined;
  G.vertical = wrap.clientWidth < 700;
  map.classList.toggle('vertical', G.vertical);
  if (G.vertical) return drawVertical();
  layout();
  map.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
  map.style.width = `${G.W}px`;
  map.style.height = `${G.H}px`;
  map.classList.toggle('compact', G.compact);
  map.innerHTML = `
    <text class="col" x="${G.ms}" y="16">Prime of life</text>
    <text class="col" x="${(G.ms + G.end) / 2}" y="16">Late life and ending</text>
    <text class="col" x="${G.end}" y="16">What is left</text>
    <path class="trunk" d="M${G.cloud + 30},${G.mid}H${G.proto}"/>
    <path class="lane brown" d="M${G.proto},${G.mid + 74}V${BROWN.y - 16}"/>
    ${LANES.map((l) => `<path class="lane" data-lane="${l.fate}" d="${fan(l.y, G.end)}"/>`).join('')}
    ${LANES.map((l) => `<path class="laneHit" data-lane="${l.fate}" d="${fan(l.y, G.end)}"/>`).join('')}
    ${LANES.map((l) => `<path class="route" id="route-${l.fate}" d="M${G.cloud},${G.mid}L${G.proto},${G.mid}${fan(l.y, G.end).replace(/^M[^C]+/, '')}"/>`).join('')}
    ${NODES.map(nodeSvg).join('')}
    ${LANES.map((l) => {
      const w = l.mass.length * 7.1 + 24;
      return `<g class="massTag" data-lane="${l.fate}" transform="translate(${G.tag},${l.y})">
        <rect x="${-w / 2}" y="-13" width="${w}" height="26" rx="9"/><text y="4.5">${l.mass}</text></g>`;
    }).join('')}
    <circle id="traveller" r="4.5"/>`;
}

// ---------- state ----------

const massOf = (v) => M_LO * Math.pow(M_HI / M_LO, v);
const sliderOf = (m) => Math.log(m / M_LO) / Math.log(M_HI / M_LO);
const params = new URLSearchParams(location.search);
let mass = clamp(Number(params.get('m')) || 1, M_LO, M_HI);
let current = null;
let travel = 0.34; // 0..1 along the active route; starts on the main sequence

function renderMass() {
  const o = outcome(mass), f = o.fate;
  $('mass').value = sliderOf(mass) * 1000;
  $('massOut').textContent = suns(mass);
  const m = sig(mass, 3).replace(/,/g, '');
  $('sum').innerHTML = `${mass < 0.35 ? 'Burns nearly all of its hydrogen over' : 'Runs out of hydrogen in its core after'} about <b>${years(o.life, o.lifeDigits)}</b>, then leaves a <b>${f.remnant.toLowerCase()}</b> of ${f.id === 'bh' ? 'about ' : ''}<b>${suns(o.remMass)}</b>. See <a href="birth?m=${m}">its birth</a> or <a href="death?m=${m}">its ending</a>.`;
  for (const el of map.querySelectorAll('[data-lane]')) el.classList.toggle('on', el.dataset.lane === f.id);
  for (const b of $('fateRow').children) b.setAttribute('aria-pressed', String(b.dataset.lane === f.id));
  map.style.setProperty('--lane', LANES.find((l) => l.fate === f.id).color);
}

function setMass(m) {
  const before = fateOf(mass);
  mass = clamp(m, M_LO, M_HI);
  // On a phone only one path is drawn, so a new fate means a new drawing.
  if (G.vertical && fateOf(mass) !== before) {
    current = LANES.find((l) => l.fate === fateOf(mass).id).nodes[0];
    return redraw();
  }
  renderMass();
}

function show(id, force) {
  if (current?.id === id && !force) return;
  current = NODES.find((n) => n.id === id);
  for (const el of map.querySelectorAll('.node')) el.classList.toggle('sel', el.dataset.node === id);
  $('stageInfo').innerHTML = `
    <h2>${current.name}${current.mass ? ` <small>${current.mass}</small>` : ''}</h2>
    <p>${current.text}</p>
    <p class="go">${current.links.map((l) => `<a href="${l.href}">${l.label}</a>`).join('')}</p>`;
}

$('mass').addEventListener('input', () => setMass(massOf($('mass').value / 1000)));

// Phones draw one path at a time, so a row of the five endings says the others
// are there and jumps to one. Lightest first, as on the slider.
const ENDS = { fade: 'Helium dwarf', pn: 'White dwarf', edge: 'Oxygen–neon dwarf', sn: 'Neutron star', bh: 'Black hole' };
$('fateRow').innerHTML = [...LANES].reverse().map((l) =>
  `<button type="button" data-lane="${l.fate}" style="--c:${l.color}" aria-label="${FATES.find((f) => f.id === l.fate).remnant}, ${l.mass}"><i></i>${ENDS[l.fate]}</button>`).join('');
$('fateRow').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) setMass(LANES.find((l) => l.fate === b.dataset.lane).pick);
});

// Hovering or focusing a stage describes it below; it stays until another one is chosen,
// so the links in the description can be reached. On touch, the first tap describes
// and the second follows the link.
map.addEventListener('pointerover', (e) => {
  const a = e.target.closest('.node');
  if (a && e.pointerType !== 'touch') show(a.dataset.node);
});
map.addEventListener('focusin', (e) => {
  const a = e.target.closest('.node');
  if (a) show(a.dataset.node);
});
map.addEventListener('click', (e) => {
  const a = e.target.closest('.node');
  if (a) {
    const lane = LANES.find((l) => l.fate === a.dataset.lane);
    if (touch && current?.id !== a.dataset.node) {
      e.preventDefault();
      show(a.dataset.node);
      if (lane && fateOf(mass).id !== lane.fate) setMass(lane.pick);
    }
    return;
  }
  const hit = e.target.closest('.laneHit, .massTag');
  if (hit) setMass(LANES.find((l) => l.fate === hit.dataset.lane).pick);
});

// ---------- the sky ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
camera.rotation.set(0.1, 0.9, 0, 'YXZ');
const background = createBackground(scene);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let last = performance.now();
const t0 = last;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const time = (now - t0) / 1000;
  camera.rotation.y = 0.9 + (still ? 0 : time * 0.003);
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  // A marker runs the chosen path from cloud to remnant, over and over.
  if (!still) travel = (travel + dt / 18) % 1.08;
  const route = $(`route-${fateOf(mass).id}`);
  const p = route.getPointAtLength(Math.min(1, travel) * route.getTotalLength());
  const traveller = $('traveller');
  traveller.setAttribute('cx', p.x);
  traveller.setAttribute('cy', p.y);
  traveller.style.opacity = travel > 1 ? Math.max(0, 1 - (travel - 1) / 0.08) : Math.min(1, travel / 0.03);
  // Each stage lights up while the marker passes through it.
  const lane = LANES.find((l) => l.fate === fateOf(mass).id);
  let at = null;
  if (!still && travel <= 1) for (const n of [...START, ...lane.nodes]) if (Math.hypot(n.x - p.x, n.y - p.y) < 22) at = n.id;
  if (at !== G.passing) {
    G.passing = at;
    for (const el of map.querySelectorAll('.node')) el.classList.toggle('passing', el.dataset.node === at);
  }
  requestAnimationFrame(frame);
}

function redraw() {
  draw();
  renderMass();
  show(current?.id || LANES.find((l) => l.fate === fateOf(mass).id).nodes[0].id, true);
}
// The dock is as tall as the longest stage's text needs at this width, so no stage's
// text has to scroll. Phones keep their fixed dock, where the text scrolls.
const dock = document.querySelector('.homeDock');
function fitDock() {
  dock.style.height = '';
  wrap.style.bottom = '';
  if (innerWidth <= 860) return;
  const st = $('stageInfo'), keep = current, gap = innerHeight <= 800 ? 12 : 16;
  let over = 0;
  for (const n of NODES) {
    show(n.id, true);
    over = Math.max(over, st.scrollHeight - st.clientHeight);
  }
  current = keep;
  if (keep) show(keep.id, true);
  if (over <= 0) return;
  // Never so tall that the map drops below the height it is laid out for (428 in layout()).
  const r = dock.getBoundingClientRect(), room = r.bottom - gap - wrap.getBoundingClientRect().top - 428;
  const h = Math.min(r.height + over + 2, Math.max(r.height, room));
  dock.style.height = `${h}px`;
  wrap.style.bottom = `calc(var(--edge) + ${h + gap}px)`;
}
fitDock();
addEventListener('resize', fitDock);
document.fonts.ready.then(fitDock);
redraw();
new ResizeObserver(() => { if (wrap.clientWidth !== G.seenW || wrap.clientHeight !== G.seenH) { G.seenW = wrap.clientWidth; G.seenH = wrap.clientHeight; redraw(); } }).observe(wrap);
requestAnimationFrame(frame);

window.__home = { setMass, show };
