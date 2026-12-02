import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { blackbodyCss } from '../scene/star.js';
import { STARS, GROUPS } from '../data/index.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

// ---------- the ways in ----------

const rays = (r0, r1, n = 8) => Array.from({ length: n }, (_, i) => `<path d="M0,${-r0}V${-r1}" transform="rotate(${(i * 360) / n})"/>`).join('');
const CARDS = [
  {
    href: 'life', title: 'The life of a star', tag: 'Start here',
    text: 'One map of every path a star can take, from cold cloud to white dwarf, neutron star or black hole. Pick a mass and follow it.',
    art: `<g fill="none" stroke="rgba(190,205,240,.35)" stroke-width="1.5">
        <path d="M14,48H50C74,48 70,14 96,14H206"/><path d="M50,48H206"/><path d="M50,48C74,48 70,82 96,82H206"/></g>
      <path d="M14,48H206" fill="none" stroke="#ffc65c" stroke-width="2"/>
      <circle cx="14" cy="48" r="9" fill="rgba(150,172,230,.35)"/><circle cx="50" cy="48" r="5" fill="#ff9a5c"/>
      <circle cx="104" cy="14" r="6" fill="#a9c4ff"/><circle cx="156" cy="14" r="9" fill="#ff8a5a"/><circle cx="206" cy="14" r="5" fill="#000" stroke="#ffab5c" stroke-width="1.5"/>
      <circle cx="104" cy="48" r="5" fill="#fff1dc"/><circle cx="156" cy="48" r="8" fill="#ffb37a"/><circle cx="206" cy="48" r="3" fill="#dbe8ff"/>
      <circle cx="104" cy="82" r="3.5" fill="#ff7a4a"/><circle cx="206" cy="82" r="2.5" fill="#ffe2c4"/>`,
  },
  {
    href: 'star', title: 'Inside a star', tag: 'Eight real stars in 3D',
    text: 'Rotate a star, cut it open layer by layer, and run its whole life from birth to remnant. Switch to true size to see how big it really is.',
    art: `<circle cx="110" cy="48" r="40" fill="#ffb060"/>
      <path d="M110,48L150,48A40,40 0 0 0 110,8Z" fill="#b8431c"/>
      <path d="M110,48L139,48A29,29 0 0 0 110,19Z" fill="#e8742c"/>
      <path d="M110,48L128,48A18,18 0 0 0 110,30Z" fill="#ffc65c"/>
      <path d="M110,48L119,48A9,9 0 0 0 110,39Z" fill="#fff6dc"/>`,
  },
  {
    href: 'compare', title: 'Compare stars', tag: 'Size, lifetime, brightness',
    text: 'Eight stars side by side at one scale, from a neutron star the size of a city to a supergiant wider than the orbit of Mars. Race their lifetimes and see which is truly brightest.',
    art: `<path d="M0,74H220" stroke="rgba(190,205,240,.3)"/>
      <circle cx="26" cy="71" r="3" fill="#dbe8ff"/><circle cx="52" cy="65" r="9" fill="#ff9a5c"/>
      <circle cx="92" cy="54" r="20" fill="#fff1dc"/><circle cx="246" cy="-44" r="118" fill="#ff8a5a"/>`,
  },
  {
    href: 'birth', title: 'How stars are born', tag: 'Five acts',
    text: 'A cold cloud collapses, breaks into clumps and lights up. The mass of a clump decides what it becomes, from brown dwarf to blue giant.',
    art: `<g class="blur" fill="rgba(150,172,230,.3)"><ellipse cx="96" cy="50" rx="56" ry="30"/><ellipse cx="132" cy="40" rx="44" ry="26"/></g>
      <ellipse cx="110" cy="48" rx="34" ry="7" fill="rgba(255,170,110,.2)" stroke="rgba(255,180,120,.8)"/>
      <path d="M110,36V6M110,60V90" stroke="rgba(150,200,255,.8)" stroke-width="2" stroke-linecap="round"/>
      <circle cx="110" cy="48" r="10" fill="#ff9a5c"/>`,
  },
  {
    href: 'death', title: 'How stars die', tag: 'Five endings',
    text: 'Fade out, shed a nebula, or explode. See which ending a star gets, what it leaves behind, and the mass limits that decide it.',
    art: `<g transform="translate(110,48)" stroke="#ffc65c" stroke-width="1.6" stroke-linecap="round">${rays(26, 40, 12)}
        <circle r="20" fill="rgba(255,198,92,.12)"/><circle r="5" fill="#dbe8ff" stroke="none"/></g>`,
  },
];

$('cards').innerHTML = CARDS.map((c, i) => `
  <a class="card${i === 0 ? ' lead' : ''}" href="${c.href}">
    <svg viewBox="0 0 220 96" aria-hidden="true">${c.art}</svg>
    <small>${c.tag}</small>
    <h2>${c.title}</h2>
    <p>${c.text}</p>
  </a>`).join('');

// ---------- the named stars ----------

$('starRow').innerHTML = GROUPS.flatMap((g) => STARS.filter((st) => st.group === g)).map((st) => `
  <a href="star?star=${st.id}">
    <i style="background:${blackbodyCss(st.today.Teff)};color:${blackbodyCss(st.today.Teff)}"></i>
    <span><b>${st.name}</b><small>${st.kind}</small></span>
  </a>`).join('');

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
