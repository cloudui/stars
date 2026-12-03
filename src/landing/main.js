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

// A star as a telescope shows it: a small hard core, a faint glow, and hairline spikes that fade out.
// It uses two gradients, <prefix>Glow and <prefix>Spike, from the drawing's defs.
const glint = (x, y, s, prefix) => `<g transform="translate(${x} ${y}) scale(${s})">
        <circle r="7" fill="url(#${prefix}Glow)"/>
        <g stroke="url(#${prefix}Spike)" stroke-width=".55"><path d="M-9,0H9M0,-9V9"/><path d="M-9,0H9M0,-9V9" transform="rotate(45) scale(.5)" opacity=".7"/></g>
        <circle r="1.1" fill="#fff"/></g>`;

// Streaks of light flying out of an explosion: thin lines from the center, uneven in angle and length.
const rays = (cx, cy, list) => list.map(([deg, len]) => {
  const a = deg * Math.PI / 180;
  return `<path d="M${cx},${cy}L${(cx + len * Math.cos(a)).toFixed(1)},${(cy + len * Math.sin(a)).toFixed(1)}"/>`;
}).join('');

// Other drawings that were tried for these cards are kept in scripts/cards.html.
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
    href: 'star', title: 'Inside a star',
    text: 'Cut open eight real stars and run their lives.',
    art: `<circle cx="110" cy="48" r="40" fill="#ffb060"/>
      <path d="M110,48L150,48A40,40 0 0 0 110,8Z" fill="#b8431c"/>
      <path d="M110,48L139,48A29,29 0 0 0 110,19Z" fill="#e8742c"/>
      <path d="M110,48L128,48A18,18 0 0 0 110,30Z" fill="#ffc65c"/>
      <path d="M110,48L119,48A9,9 0 0 0 110,39Z" fill="#fff6dc"/>`,
  },
  {
    href: 'compare', title: 'Compare stars',
    text: 'Compare stars\u2019 size, brightness, and lifespan.',
    art: `<path d="M0,74H220" stroke="rgba(190,205,240,.3)"/>
      <circle cx="26" cy="71" r="3" fill="#dbe8ff"/><circle cx="52" cy="65" r="9" fill="#ff9a5c"/>
      <circle cx="92" cy="54" r="20" fill="#fff1dc"/><circle cx="246" cy="-44" r="118" fill="#ff8a5a"/>`,
  },
  {
    href: 'birth', title: 'How stars are born',
    text: 'How a cold cloud of gas collapses into a star.',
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
    href: 'death', title: 'How stars die',
    text: 'See whether a star ends as a white dwarf, a neutron star, or a black hole.',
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
    href: 'binary', title: 'Pairs of stars',
    text: 'Binary orbits, gas spilling from one star onto the other, and X-ray binaries.',
    // A flat diagram, like the other pages you work with: a giant that fills its Roche lobe is pulled into a
    // teardrop pointing at its partner, and gas leaves from the tip, curves round and lands on the disk around a
    // white dwarf, seen from above as on the page. The thin outline is the dwarf's own lobe.
    art: `<g transform="translate(110 48) scale(1.12) translate(-116 -48)">
        <path d="M122,48C127,40 140,27 160,27A21,21 0 0 1 160,69C140,69 127,56 122,48Z" fill="none" stroke="rgba(190,205,240,.4)" stroke-width="1.2"/>
        <circle cx="160" cy="48" r="13" fill="#ffc65c" opacity=".38"/><circle cx="160" cy="48" r="8" fill="#ffc65c" opacity=".6"/>
        <path d="M112,47C132,47 141,58 150.5,56.5" fill="none" stroke="#ff9a5c" stroke-width="3" stroke-linecap="round"/>
        <path d="M122,48C115,37 100,18 80,18A30,30 0 0 0 80,78C100,78 115,59 122,48Z" fill="#ff9a5c"/>
        <circle cx="80" cy="48" r="19" fill="#ffb877"/>
        <circle cx="160" cy="48" r="3.2" fill="#eef3ff"/></g>`,
  },
  {
    href: 'typeia', title: 'Type Ia supernova',
    text: 'How a white dwarf pushed past 1.44 Suns blows itself apart.',
    // The explosion itself: the white dwarf is destroyed outright, so there is nothing but a fireball, white-hot in
    // the middle and ragged at the edge, with streaks flying out.
    art: `<defs>
        <radialGradient id="t1Ball" cx="110" cy="48" r="45" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#fff"/><stop offset=".36" stop-color="#dfe9ff" stop-opacity=".95"/>
          <stop offset=".54" stop-color="#ffd690" stop-opacity=".8"/><stop offset=".72" stop-color="#ff8a4c" stop-opacity=".55"/>
          <stop offset=".88" stop-color="#c8404a" stop-opacity=".25"/><stop offset="1" stop-color="#c8404a" stop-opacity="0"/></radialGradient>
        <radialGradient id="t1Ray" cx="110" cy="48" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#ffe6c4" stop-opacity=".45"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
        <filter id="t1Rag" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="3" seed="7"/>
          <feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".5"/></filter>
        <filter id="t1Glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      <g stroke="url(#t1Ray)" stroke-width="1.1" stroke-linecap="round">${rays(110, 48, [[8, 64], [37, 50], [63, 46], [98, 44], [124, 52], [158, 58], [189, 62], [221, 50], [252, 46], [283, 44], [311, 52], [340, 58]])}</g>
      <circle cx="110" cy="48" r="45" fill="url(#t1Ball)" filter="url(#t1Rag)"/>
      <circle cx="110" cy="48" r="10" fill="#fff" filter="url(#t1Glow)"/>`,
  },
  {
    href: 'nebula', title: 'Nebulae',
    text: 'Clouds of gas and dust, where stars are born and what\u2019s left when they die.',
    // Pillars of cold gas and dust standing in a glowing cloud, in the colors of Hubble's picture of the Eagle
    // Nebula: the glow is teal, the pillars brown, and their tops are lit gold by hot stars off the top of the frame.
    art: `<defs>
        <filter id="n2Cloud" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>
          <feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="4" seed="5"/>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3 0 0 0 -.8" result="m"/>
          <feComposite in="b" in2="m" operator="in"/></filter>
        <filter id="n2Rag" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="3" seed="14"/>
          <feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".35"/></filter>
        <filter id="n2Mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="31"/>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3 0 0 0 -1.25"/>
          <feComposite in="SourceGraphic" operator="in"/><feGaussianBlur stdDeviation=".8"/></filter>
        <filter id="n2Halo" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2"/></filter>
        <linearGradient id="n2Body" x1="0" y1="10" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#c08a48"/><stop offset=".22" stop-color="#8a5a32"/><stop offset=".6" stop-color="#4a2a1e"/><stop offset="1" stop-color="#170c0d"/></linearGradient>
        <linearGradient id="n2Rim" x1="0" y1="8" x2="0" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff0a8"/><stop offset=".35" stop-color="#e8c060" stop-opacity=".7"/><stop offset="1" stop-color="#c08a48" stop-opacity="0"/></linearGradient>
        <linearGradient id="n2Fade" x1="0" y1="74" x2="0" y2="97" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <mask id="n2Foot"><rect x="-20" y="-20" width="260" height="140" fill="url(#n2Fade)"/></mask>
        <radialGradient id="n2Glow"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc4ec" stop-opacity=".35"/><stop offset="1" stop-color="#ff9ae0" stop-opacity="0"/></radialGradient>
        <radialGradient id="n2Spike" cx="0" cy="0" r="9" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffc4ec" stop-opacity="0"/></radialGradient>
      </defs>
      <g mask="url(#n2Foot)">
        <g filter="url(#n2Cloud)">
          <ellipse cx="96" cy="40" rx="62" ry="34" fill="#1f6f78"/><ellipse cx="160" cy="34" rx="52" ry="24" fill="#2c8a9a"/><ellipse cx="176" cy="66" rx="34" ry="16" fill="#1f6f78"/>
          <ellipse cx="86" cy="22" rx="36" ry="20" fill="#6fc0a0"/><ellipse cx="44" cy="58" rx="30" ry="20" fill="#256a6a"/><ellipse cx="122" cy="44" rx="20" ry="14" fill="#4fa596"/></g>
        <path d="M60,112C62,88 58,70 64,54C60,46 62,36 70,30C70,22 76,14 84,13C90,8 98,12 100,18C106,22 106,30 100,34C96,40 98,46 96,52C100,62 96,72 100,84C102,94 102,102 104,112ZM106,112C108,96 106,84 110,70C108,60 110,48 116,42C118,36 126,35 129,41C134,46 133,54 130,60C134,72 132,86 136,96L138,112ZM140,112C142,98 141,88 144,78C143,70 146,62 151,60C156,58 160,62 160,68C163,76 161,86 164,96L166,112Z" fill="none" stroke="url(#n2Rim)" stroke-width="8" opacity=".8" filter="url(#n2Halo)"/>
        <g filter="url(#n2Rag)">
          <path d="M60,112C62,88 58,70 64,54C60,46 62,36 70,30C70,22 76,14 84,13C90,8 98,12 100,18C106,22 106,30 100,34C96,40 98,46 96,52C100,62 96,72 100,84C102,94 102,102 104,112ZM106,112C108,96 106,84 110,70C108,60 110,48 116,42C118,36 126,35 129,41C134,46 133,54 130,60C134,72 132,86 136,96L138,112ZM140,112C142,98 141,88 144,78C143,70 146,62 151,60C156,58 160,62 160,68C163,76 161,86 164,96L166,112Z" fill="url(#n2Body)" stroke="url(#n2Rim)" stroke-width="1.5"/>
          <path d="M60,112C62,88 58,70 64,54C60,46 62,36 70,30C70,22 76,14 84,13C90,8 98,12 100,18C106,22 106,30 100,34C96,40 98,46 96,52C100,62 96,72 100,84C102,94 102,102 104,112ZM106,112C108,96 106,84 110,70C108,60 110,48 116,42C118,36 126,35 129,41C134,46 133,54 130,60C134,72 132,86 136,96L138,112ZM140,112C142,98 141,88 144,78C143,70 146,62 151,60C156,58 160,62 160,68C163,76 161,86 164,96L166,112Z" fill="#160b0c" opacity=".7" filter="url(#n2Mottle)"/></g>
        <g fill="#ffd6f0"><circle cx="40" cy="30" r=".7"/><circle cx="178" cy="22" r=".8"/><circle cx="190" cy="58" r=".6" opacity=".8"/><circle cx="122" cy="16" r=".6" opacity=".8"/><circle cx="34" cy="60" r=".5" opacity=".7"/></g>
        ${glint(180, 40, .8, 'n2')}${glint(30, 14, .55, 'n2')}</g>`,
  },
];

// The cards in groups, the same groups as the nav. A new kind of page gets a group here too.
const CARD_GROUPS = [
  ['Single stars', ['life', 'star', 'compare']],
  ['Births and deaths', ['birth', 'death']],
  ['Pairs of stars', ['binary', 'typeia']],
  ['Nebulae', ['nebula']],
];
$('cards').innerHTML = CARD_GROUPS.map(([name, hrefs]) => `
  <section class="cardGroup" style="--n:${hrefs.length}">
    <h2>${name}</h2>${hrefs.map((href) => CARDS.find((c) => c.href === href)).map((c) => `
    <a class="card${c.href === 'life' ? ' lead' : ''}" href="${c.href}">
      <svg viewBox="0 0 220 96" aria-hidden="true">${c.art}</svg>
      ${c.tag ? `<small>${c.tag}</small>` : ''}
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
