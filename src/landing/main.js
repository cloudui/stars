import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { mountWordmark } from './wordmark.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

// The opening waits for the sky's first frame (below), or 2.5 seconds if the sky never comes up.
let skyDrawn;
const ready = Promise.race([new Promise((r) => { skyDrawn = r; }), new Promise((r) => setTimeout(r, 2500))]);
mountWordmark(document.querySelector('.hero h1'), { still, ready });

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
// The first frame of the sky is the costly one: its shaders compile and its clouds are baked into a texture,
// which on a browser that has not seen the site before held the opening up for half a second partway through.
// So it is drawn now, while the page is still dark, and the opening waits for the GPU to finish it (reading
// back a pixel waits) and for a frame or two after. The text's fonts get a moment to arrive too.
frame(t0);
const gl = renderer.getContext();
gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
skyDrawn(Promise.all([
  nextFrame().then(nextFrame),
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]),
]));
