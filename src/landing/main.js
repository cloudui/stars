import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { mountWordmark } from './wordmark.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

mountWordmark(document.querySelector('.hero h1'), { still });

// ---------- headings for rows that carry a group on ----------

// The cards run on from group to group, so where a row breaks depends on the width. The first card of a row
// that continues a group gets the group's heading too ("Stars · Beginnings and ends"); every card keeps a
// heading's height, so filling one in moves nothing. With one column every card would be a row start, so
// there only the group and section starts are labeled, as written at build time.
function labelRows() {
  const cells = [...document.querySelectorAll('.cardCell')];
  const cols = getComputedStyle(document.querySelector('.cards')).gridTemplateColumns.split(' ').length;
  let top = null;
  for (const cell of cells) {
    const h = cell.firstElementChild;
    const rowStart = cell.offsetTop !== top;
    top = cell.offsetTop;
    if (h.dataset.built == null) h.dataset.built = h.innerHTML;
    const { group, section } = cell.dataset;
    h.innerHTML = h.dataset.built || (rowStart && cols > 1 ? `${group.replace(/&/g, '&amp;')}${section ? ` <span>· ${section}</span>` : ''}` : '');
  }
}
labelRows();
new ResizeObserver(labelRows).observe(document.querySelector('.cards'));

// ---------- the sky, which leans with the pointer ----------

const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
const background = createBackground(scene);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let aimX = 0, aimY = 0, lookX = 0, lookY = 0;
addEventListener('pointermove', (e) => {
  aimX = e.clientX / innerWidth - 0.5;
  aimY = e.clientY / innerHeight - 0.5;
});

const t0 = performance.now();
function frame(now) {
  const time = (now - t0) / 1000;
  lookX += (aimX - lookX) * 0.04;
  lookY += (aimY - lookY) * 0.04;
  camera.rotation.set(0.25 - (still ? 0 : lookY * 0.12), 2.1 + (still ? 0 : time * 0.004 - lookX * 0.18), 0, 'YXZ');
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
