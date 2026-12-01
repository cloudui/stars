import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import '../event.css';
import './home.css';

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
function years(y) {
  if (y >= 1e12) return `${sig(y / 1e12)} trillion years`;
  if (y >= 1e9) return `${sig(y / 1e9)} billion years`;
  return `${sig(y / 1e6)} million years`;
}

// ---------- layout, in viewBox units ----------

const X_CLOUD = 70, X_PROTO = 215, X_FAN = 340, X_MS = 400, X_END = 1110, Y_MID = 262;
const LANE_Y = { bh: 78, sn: 172, edge: 262, pn: 352, fade: 442 };
const Y_BROWN = 522;

START[0].x = X_CLOUD; START[1].x = X_PROTO;
START[0].y = START[1].y = Y_MID;
BROWN.x = X_MS; BROWN.y = Y_BROWN;
for (const lane of LANES) {
  lane.y = LANE_Y[lane.fate];
  lane.color = FATES.find((f) => f.id === lane.fate).color;
  lane.nodes.forEach((n, i) => {
    n.x = X_MS + ((X_END - X_MS) * i) / (lane.nodes.length - 1);
    n.y = lane.y;
    n.lane = lane.fate;
    if (i === 0) n.mass = lane.mass;
  });
}
const NODES = [...START, ...LANES.flatMap((l) => l.nodes), BROWN];
const fan = (y, x1) => `M${X_PROTO},${Y_MID} C${X_PROTO + 62},${Y_MID} ${X_FAN - 62},${y} ${X_FAN},${y} L${x1},${y}`;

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
      return `<circle r="${n.r}" fill="${c}" style="color:${c}" class="body"/>`;
  }
}

function nodeSvg(n) {
  const below = n.kind === 'cloud' ? 36 : n.kind === 'proto' ? 44 : Math.max(n.r || 0, 10) + 19;
  const above = Math.max(n.r || 0, 9) + 9;
  return `<a class="node" data-node="${n.id}" data-lane="${n.lane || ''}" href="${n.links[0].href}" transform="translate(${n.x},${n.y})" aria-label="${n.name}: ${n.sub}">
    <circle class="hit" r="30"/>
    <circle class="halo" r="${Math.max(n.r || 0, 10) + 8}"/>
    ${glyph(n)}
    ${n.mass ? `<text class="massLabel" y="${-above}">${n.mass}</text>` : ''}
    <text class="name" y="${below}">${n.name}</text>
    <text class="sub" y="${below + 15}">${n.sub}</text>
  </a>`;
}

const map = $('lifeMap');
map.innerHTML = `
  <text class="col" x="${X_MS}" y="14">Prime of life</text>
  <text class="col" x="${(X_MS + X_END) / 2}" y="14">Late life and ending</text>
  <text class="col" x="${X_END}" y="14">What is left</text>
  <path class="trunk" d="M${X_CLOUD + 30},${Y_MID}H${X_PROTO}"/>
  <path class="lane brown" d="${fan(Y_BROWN, X_MS)}"/>
  ${LANES.map((l) => `<path class="lane" data-lane="${l.fate}" d="${fan(l.y, X_END)}"/>`).join('')}
  ${LANES.map((l) => `<path class="laneHit" data-lane="${l.fate}" d="${fan(l.y, X_END)}"/>`).join('')}
  ${LANES.map((l) => `<path class="route" id="route-${l.fate}" d="M${X_CLOUD},${Y_MID}L${X_PROTO},${Y_MID}${fan(l.y, X_END).replace(/^M[^C]+/, '')}"/>`).join('')}
  ${NODES.map(nodeSvg).join('')}
  <circle id="traveller" r="4.5"/>
  <text class="scaleNote" x="1190" y="568">Sizes are not to scale. A red supergiant is tens of millions of times wider than a neutron star.</text>`;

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
  $('sum').innerHTML = `Fuses hydrogen for about <b>${years(o.life)}</b>, then leaves a <b>${f.remnant.toLowerCase()}</b> of ${f.id === 'bh' ? 'about ' : ''}<b>${suns(o.remMass)}</b>.`;
  const m = sig(mass, 3).replace(/,/g, '');
  $('goBirth').href = `birth.html?m=${m}`;
  $('goDeath').href = `death.html?m=${m}`;
  for (const el of map.querySelectorAll('[data-lane]')) el.classList.toggle('on', el.dataset.lane === f.id);
  map.style.setProperty('--lane', LANES.find((l) => l.fate === f.id).color);
}

function setMass(m) {
  mass = clamp(m, M_LO, M_HI);
  renderMass();
}

function show(id) {
  if (current?.id === id) return;
  current = NODES.find((n) => n.id === id);
  for (const el of map.querySelectorAll('.node')) el.classList.toggle('sel', el.dataset.node === id);
  $('stageInfo').innerHTML = `
    <h2>${current.name}${current.mass ? ` <small>${current.mass}</small>` : ''}</h2>
    <p>${current.text}</p>
    <p class="go">${current.links.map((l) => `<a href="${l.href}">${l.label}</a>`).join('')}</p>`;
}

$('mass').addEventListener('input', () => setMass(massOf($('mass').value / 1000)));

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
  const hit = e.target.closest('.laneHit');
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

const traveller = $('traveller');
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
  traveller.setAttribute('cx', p.x);
  traveller.setAttribute('cy', p.y);
  traveller.style.opacity = travel > 1 ? Math.max(0, 1 - (travel - 1) / 0.08) : Math.min(1, travel / 0.03);
  requestAnimationFrame(frame);
}

renderMass();
show('sunlike');
requestAnimationFrame(frame);

window.__home = { setMass, show };
