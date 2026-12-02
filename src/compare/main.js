// The compare page: the eight stars side by side, three ways. Each view (sizes,
// lifetimes, brightness) draws on the shared 2D stage and fills the two panels;
// this file owns the sky, the dock and switching between them.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { fadeWhenMore } from '../fade.js';
import { $ } from './common.js';
import sizes from './sizes.js';
import lives from './lives.js';
import light from './light.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = [sizes, lives, light];
let view = null;

// ---------- the dock ----------

$('views').innerHTML = VIEWS.map((v) => `<button type="button" data-view="${v.id}" aria-pressed="false">${v.name}</button>`).join('');
const optButtons = [$('optA'), $('optB')];

/** Bring the slider, its readout and the two option buttons in line with the view. */
function refresh() {
  $('ctl').value = Math.round(view.value() * 1000);
  $('ctlOut').textContent = view.out();
  view.opts().forEach((o, i) => {
    optButtons[i].textContent = o.label;
    optButtons[i].setAttribute('aria-pressed', String(o.on));
  });
}

function show(v) {
  view = v;
  for (const b of $('views').children) b.setAttribute('aria-pressed', String(b.dataset.view === v.id));
  $('ctlLabel').textContent = v.sliderLabel;
  $('rows').innerHTML = '';
  const tab = document.querySelector('.sheetTabs [data-sheet="panel"]');
  if (tab) tab.textContent = v.tab;
  v.enter();
  refresh();
  $('panel').scrollTop = 0;
  const url = new URL(location.href);
  url.searchParams.set('view', v.id);
  history.replaceState(null, '', url);
  layout();
}

const ui = { refresh, view: () => view };
for (const v of VIEWS) v.init(ui);

$('views').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) show(VIEWS.find((v) => v.id === b.dataset.view));
});
$('ctl').addEventListener('input', () => { view.input($('ctl').value / 1000); refresh(); });
optButtons.forEach((b, i) => b.addEventListener('click', () => { view.opt(i); refresh(); }));

// ---------- the sky and the stage ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
const background = createBackground(scene);

const stage = $('stage');
const ctx = stage.getContext('2d');
let W = 0, H = 0;
// The part of the window the views draw in: between the two panels and above the dock.
let R = { x: 0, y: 0, w: 1, h: 1, W: 1, H: 1 };

function layout() {
  const edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edge')) || 20;
  const dockTop = document.querySelector('.dock').getBoundingClientRect().top;
  if (W <= 860) {
    const tabs = document.querySelector('.sheetTabs');
    const top = (tabs ? tabs.getBoundingClientRect().bottom : 120) + 14;
    R = { x: 14, y: top, w: W - 28, h: dockTop - top - 12, W, H };
  } else {
    const left = document.querySelector('.ident').getBoundingClientRect().right + 28;
    const right = $('panel').getBoundingClientRect().left - 28;
    R = { x: left, y: edge + 6, w: right - left, h: dockTop - edge - 22, W, H };
  }
  // A window with no size yet (a tab opened in the background) must not reach the drawing code.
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

let last = performance.now();
const t0 = last;
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const time = (now - t0) / 1000;
  camera.rotation.set(0.2, 2.4 + (still ? 0 : time * 0.003), 0, 'YXZ');
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H);
  view.draw(ctx, R, time, dt, still);
  // Anything that slides behind the left column is dimmed, so its text stays readable.
  if (W > 860) {
    const shade = ctx.createLinearGradient(0, 0, R.x + 30, 0);
    shade.addColorStop(0, 'rgba(3,4,10,.9)'); shade.addColorStop(0.8, 'rgba(3,4,10,.8)'); shade.addColorStop(1, 'rgba(3,4,10,0)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, R.x + 30, H);
  }
  requestAnimationFrame(frame);
}

resize();
show(VIEWS.find((v) => v.id === new URLSearchParams(location.search).get('view')) || sizes);
// The fonts set the height of the title, and so where the stage starts on a phone.
document.fonts.ready.then(layout);
requestAnimationFrame(frame);

fadeWhenMore(document.querySelector('.about'));
window.__compare = { show: (id) => show(VIEWS.find((v) => v.id === id)), input(v) { view.input(v); refresh(); }, opt(i) { view.opt(i); refresh(); } };
