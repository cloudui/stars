import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';
import { blackbodyCss } from '../scene/star.js';
import { STARS, GROUPS } from '../data/index.js';
import { mountWordmark } from './wordmark.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

mountWordmark(document.querySelector('.hero h1'), { still });

// ---------- the ways in ----------

const rays = (r0, r1, n = 8) => Array.from({ length: n }, (_, i) => `<path d="M0,${-r0}V${-r1}" transform="rotate(${(i * 360) / n})"/>`).join('');
// A cluster for its card: a crowd of faint stars, thicker toward the middle, with a few bright blue ones and two
// orange giants. The same every time (a fixed seed).
function clusterArt() {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let out = '';
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.2832, d = 3 + 44 * r() ** 1.15;
    const x = (110 + Math.cos(a) * d * 1.75).toFixed(1), y = (48 + Math.sin(a) * d * 0.95).toFixed(1);
    const bright = i < 8, giant = i === 8 || i === 9;
    const size = (bright ? 2.6 + r() * 2 : giant ? 3 : 0.6 + r() * 0.9).toFixed(1);
    const fill = bright ? '#bcd0ff' : giant ? '#ff9a5c' : ['#fff1dc', '#ffd9a8', '#dbe8ff'][i % 3];
    if (bright) out += `<circle cx="${x}" cy="${y}" r="${(size * 2.6).toFixed(1)}" fill="rgba(150,180,255,.16)"/>`;
    out += `<circle cx="${x}" cy="${y}" r="${size}" fill="${fill}"${bright || giant ? '' : ` opacity="${(0.45 + r() * 0.5).toFixed(2)}"`}/>`;
  }
  return out;
}

const CARDS = [
  {
    href: 'life', title: 'The life of a star', tag: 'Start here',
    text: 'Every path a star can take, on one map.',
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
    text: 'Cut open eight real stars and run their lives.',
    art: `<circle cx="110" cy="48" r="40" fill="#ffb060"/>
      <path d="M110,48L150,48A40,40 0 0 0 110,8Z" fill="#b8431c"/>
      <path d="M110,48L139,48A29,29 0 0 0 110,19Z" fill="#e8742c"/>
      <path d="M110,48L128,48A18,18 0 0 0 110,30Z" fill="#ffc65c"/>
      <path d="M110,48L119,48A9,9 0 0 0 110,39Z" fill="#fff6dc"/>`,
  },
  {
    href: 'compare', title: 'Compare stars', tag: 'Size, lifetime, brightness',
    text: 'Eight stars side by side at one scale.',
    art: `<path d="M0,74H220" stroke="rgba(190,205,240,.3)"/>
      <circle cx="26" cy="71" r="3" fill="#dbe8ff"/><circle cx="52" cy="65" r="9" fill="#ff9a5c"/>
      <circle cx="92" cy="54" r="20" fill="#fff1dc"/><circle cx="246" cy="-44" r="118" fill="#ff8a5a"/>`,
  },
  {
    href: 'birth', title: 'How stars are born', tag: 'Five acts',
    text: 'A cold cloud collapses and lights up.',
    // A protostar seen edge-on, like L1527 in the James Webb image: the star is hidden behind a thin dark lane of
    // dust (its disk), and its light escapes up and down, lighting two hourglass lobes in the cloud. Faint jets run
    // out through the lobes, with knots where they ram into the gas.
    art: `<defs>
        <radialGradient id="bLobe" cx="110" cy="48" r="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff0d6"/><stop offset=".2" stop-color="#f7b278" stop-opacity=".8"/>
          <stop offset=".6" stop-color="#8fa6e0" stop-opacity=".3"/><stop offset="1" stop-color="#8fa6e0" stop-opacity="0"/></radialGradient>
        <radialGradient id="bCore"><stop offset="0" stop-color="#fff4e0"/><stop offset=".4" stop-color="#ffc890" stop-opacity=".7"/><stop offset="1" stop-color="#ffb877" stop-opacity="0"/></radialGradient>
        <linearGradient id="bJet" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".55"/><stop offset="1" stop-color="#8fb0ff" stop-opacity="0"/></linearGradient>
        <filter id="bSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
        <filter id="bLane" x="-30%" y="-300%" width="160%" height="700%"><feGaussianBlur stdDeviation="1.3"/></filter>
      </defs>
      <g class="blur" fill="rgba(150,172,230,.22)"><ellipse cx="92" cy="52" rx="58" ry="30"/><ellipse cx="134" cy="40" rx="46" ry="26"/></g>
      <g filter="url(#bSoft)" fill="url(#bLobe)">
        <path d="M110,47C103,43 93,31 91,12Q110,3 129,12C127,31 117,43 110,47Z"/>
        <path d="M110,47C103,43 93,31 91,12Q110,3 129,12C127,31 117,43 110,47Z" transform="translate(0,96) scale(1,-1)"/>
      </g>
      <path d="M109.6,42L109,2L111,2L110.4,42Z" fill="url(#bJet)"/>
      <path d="M109.6,42L109,2L111,2L110.4,42Z" fill="url(#bJet)" transform="rotate(180 110 48)"/>
      <g filter="url(#bLane)" fill="#e6eeff"><ellipse cx="110" cy="15" rx="1.6" ry="2.4" opacity=".45"/><ellipse cx="110" cy="81" rx="1.6" ry="2.4" opacity=".35"/></g>
      <circle cx="110" cy="48" r="9" fill="url(#bCore)"/>
      <ellipse cx="110" cy="48" rx="19" ry="2.1" fill="#0d0e18" opacity=".72" filter="url(#bLane)"/>`,
  },
  {
    href: 'death', title: 'How stars die', tag: 'Five endings',
    text: 'Fade out, shed a nebula, or explode.',
    // A planetary nebula, like the Ring Nebula: the shell a dying star throws off, blue-green inside and red at
    // its ragged edge, with the white dwarf left in the middle.
    art: `<defs>
        <radialGradient id="dNeb" cx="110" cy="48" r="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#7fa8ff" stop-opacity=".18"/><stop offset=".45" stop-color="#6fd6c4" stop-opacity=".32"/>
          <stop offset=".64" stop-color="#ffd690" stop-opacity=".8"/><stop offset=".76" stop-color="#ff9058" stop-opacity=".7"/>
          <stop offset=".88" stop-color="#c8404a" stop-opacity=".3"/><stop offset="1" stop-color="#c8404a" stop-opacity="0"/></radialGradient>
        <filter id="dRag" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="3" seed="4"/>
          <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".6"/></filter>
        <radialGradient id="dWd"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#dbe8ff" stop-opacity=".8"/><stop offset="1" stop-color="#dbe8ff" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="110" cy="48" rx="42" ry="36" fill="url(#dNeb)" filter="url(#dRag)" transform="rotate(-24 110 48)"/>
      <circle cx="110" cy="48" r="7" fill="url(#dWd)"/><circle cx="110" cy="48" r="1.8" fill="#fff"/>`,
  },
  {
    href: 'binary', title: 'Pairs of stars', tag: 'Seven real pairs',
    text: 'Two stars, one orbit. Swell one until it spills.',
    art: `<g fill="none" stroke="rgba(255,198,92,.5)" stroke-dasharray="2 4">
        <path d="M122,48C108,26 62,22 46,48C62,74 108,70 122,48Z"/><path d="M122,48C132,34 160,32 172,48C160,64 132,62 122,48Z"/></g>
      <path d="M118,47C134,46 142,42 150,40" fill="none" stroke="#ffe2be" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 5"/>
      <path d="M122,48C108,28 66,24 50,48C66,72 108,68 122,48Z" fill="#ff9a5c"/>
      <circle cx="154" cy="48" r="11" fill="none" stroke="rgba(255,170,110,.6)" stroke-width="5"/>
      <circle cx="154" cy="48" r="4" fill="#dbe8ff"/>`,
  },
  {
    href: 'typeia', title: 'Type Ia supernova', tag: 'One limit: 1.44 Suns',
    text: 'A white dwarf gains too much and is destroyed.',
    art: `<g transform="translate(126,48)">
        <circle r="38" fill="rgba(150,190,255,.08)" stroke="rgba(190,215,255,.7)" stroke-width="1.5"/>
        <g stroke="#ffc65c" stroke-width="1.4" stroke-linecap="round">${rays(14, 32, 20)}</g>
        <circle r="9" fill="#fff"/></g>
      <circle cx="44" cy="56" r="20" fill="#ff8a5a"/>`,
  },
  {
    href: 'nebula', title: 'Nebulae', tag: 'Five kinds of cloud',
    text: 'Heat a star and watch a dark cloud turn blue, then red.',
    art: `<g class="blur"><ellipse cx="96" cy="50" rx="58" ry="30" fill="rgba(255,80,110,.5)"/><ellipse cx="140" cy="42" rx="40" ry="24" fill="rgba(110,150,255,.5)"/>
        <ellipse cx="84" cy="58" rx="16" ry="10" fill="rgba(3,4,10,.9)"/></g>
      <path d="M118,34V58M106,46H130" stroke="rgba(255,255,255,.6)"/><circle cx="118" cy="46" r="3" fill="#fff"/>`,
  },
  {
    href: 'cluster', title: 'Star clusters', tag: 'Open and globular',
    text: 'A thousand stars born together, on one slider for their age.',
    art: clusterArt(),
  },
];

// The cards in groups, the same groups as the nav. A new kind of page gets a group here too.
const CARD_GROUPS = [
  ['Single stars', ['life', 'star', 'compare']],
  ['Births and deaths', ['birth', 'death']],
  ['Pairs of stars', ['binary', 'typeia']],
  ['Nebulae', ['nebula']],
  ['Clusters', ['cluster']],
];
$('cards').innerHTML = CARD_GROUPS.map(([name, hrefs]) => `
  <section class="cardGroup" style="--n:${hrefs.length}">
    <h2>${name}</h2>${hrefs.map((href) => CARDS.find((c) => c.href === href)).map((c) => `
    <a class="card${c.href === 'life' ? ' lead' : ''}" href="${c.href}">
      <svg viewBox="0 0 220 96" aria-hidden="true">${c.art}</svg>
      <small>${c.tag}</small>
      <h3>${c.title}</h3>
      <p>${c.text}</p>
    </a>`).join('')}
  </section>`).join('');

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
