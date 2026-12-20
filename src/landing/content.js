// The landing page's cards and its row of named stars, as HTML. The build writes them into index.html
// (see site.js), so they are there on the first paint and the page does not jump when its script runs.
// It runs in Node, not the browser: keep it free of three.js and the DOM.

import { blackbodyCss } from '../scene/color.js';
import { STARS, GROUPS } from '../data/index.js';
import { SKY_CARD } from '../sky/card.js';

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

// The Milky Way for its card: a tilted spiral, painted from soft dabs of light. A warm bar in the middle, four
// blue arms winding out of it (two of them stronger), a few pink knots where stars are forming, and a gold dot
// a little over halfway out for the Sun. The same every time (a fixed seed).
function galaxyArt() {
  let s = 29;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const at = (rad, a) => { const x = rad * Math.cos(a), y = rad * Math.sin(a) * 0.46, c = Math.cos(-0.2), q = Math.sin(-0.2); return [(110 + x * c - y * q).toFixed(1), (48 + x * q + y * c).toFixed(1)]; };
  let haze = '', arms = '', knots = '';
  for (let k = 0; k < 4; k++) {
    const strong = k % 2 === 0;
    for (let i = 0; i < 64; i++) {
      const t = i / 63, a = k * Math.PI / 2 + 0.5 + t * 4.3, rad = 13 * Math.exp(0.235 * t * 4.3) + (r() - 0.5) * 4;
      if (rad > 78) continue;
      const [x, y] = at(rad, a), fade = (1 - t * 0.75) * (strong ? 1 : 0.6);
      haze += `<circle cx="${x}" cy="${y}" r="${(3 + r() * 3).toFixed(1)}" opacity="${(0.2 * fade).toFixed(2)}"/>`;
      arms += `<circle cx="${x}" cy="${y}" r="${(0.5 + r() * 1.1).toFixed(1)}" opacity="${(0.35 + 0.6 * fade * r()).toFixed(2)}"/>`;
      if (r() < 0.09) knots += `<circle cx="${x}" cy="${y}" r="${(0.9 + r() * 0.7).toFixed(1)}"/>`;
    }
  }
  const [sx, sy] = at(40, 1.75);
  return `<defs>
        <radialGradient id="gCore"><stop offset="0" stop-color="#fff6e0"/><stop offset=".35" stop-color="#ffd9a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffb877" stop-opacity="0"/></radialGradient>
        <radialGradient id="gDisk"><stop offset="0" stop-color="#ffe2b8" stop-opacity=".4"/><stop offset=".5" stop-color="#9fb6ee" stop-opacity=".16"/><stop offset="1" stop-color="#8fa6e0" stop-opacity="0"/></radialGradient>
        <filter id="gSoft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2"/></filter>
      </defs>
      <ellipse cx="110" cy="48" rx="84" ry="38" fill="url(#gDisk)" transform="rotate(-11.5 110 48)"/>
      <g fill="#8fb2ff" filter="url(#gSoft)">${haze}</g>
      <g fill="#e4ecff">${arms}</g>
      <g fill="#ff7f9c" opacity=".9">${knots}</g>
      <ellipse cx="110" cy="48" rx="26" ry="8.5" fill="url(#gCore)" transform="rotate(14 110 48)"/>
      <ellipse cx="110" cy="48" rx="11" ry="7" fill="url(#gCore)"/>
      <circle cx="${sx}" cy="${sy}" r="3.2" fill="#03040a" opacity=".7"/><circle cx="${sx}" cy="${sy}" r="1.9" fill="#ffc65c"/>`;
}

// Active galaxies for its card: a galaxy seen nearly edge-on with its middle blazing, and two thin jets leaving along
// its axis to end in faint clouds, painted like the other galaxy cards. Not to scale: real jets that reach this far
// are hair-thin beside the galaxy.
// Two galaxies after a close pass, in the manner of the Mice: each has thrown a tail, and a bridge joins them.
function mergersArt() {
  let s = 29;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => r() + r() + r() - 1.5;
  let warm = '', blue = '', stars = '';
  const dot = (x, y, rad, op) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" opacity="${op.toFixed(2)}"/>`;
  // Each galaxy: a tilted disk of dots, yellow in the middle and blue outside, and a long curved tail.
  for (const [cx, cy, rot, dir] of [[78, 56, -24, 1], [140, 40, -24, -1]]) {
    const c = Math.cos(rot * Math.PI / 180), sn = Math.sin(rot * Math.PI / 180);
    for (let i = 0; i < 130; i++) {
      const d = Math.sqrt(r()) * 19, a = r() * 6.283, x = d * Math.cos(a), y = d * Math.sin(a) * 0.36;
      const o = dot(cx + x * c - y * sn, cy + x * sn + y * c, 0.5 + r() * 0.7, 0.25 + 0.5 * r());
      if (d < 8) warm += o; else blue += o;
    }
    for (let i = 0; i < 90; i++) {
      // The tail leaves the far end of the disk and bends away, thinning as it goes.
      const t = r() ** 0.8, len = 16 + 62 * t, bend = 0.011 * (len - 16) ** 2;
      const x = -dir * len, y = dir * (bend - 2) + g() * (1.2 + 3 * t);
      blue += dot(cx + x * c - y * sn, cy + x * sn + y * c, 0.4 + r() * 0.6, (0.5 - 0.38 * t) * (0.5 + r()));
    }
  }
  for (let i = 0; i < 26; i++) { const t = r(); blue += dot(92 + 36 * t + g() * 1.5, 51 - 9 * t + g() * 2.2, 0.4 + r() * 0.5, 0.15 + 0.2 * r()); }
  for (let i = 0; i < 9; i++) stars += dot(8 + r() * 204, 6 + r() * 84, 0.4 + r() * 0.5, 0.3 + r() * 0.4);
  return `<defs>
        <radialGradient id="mCore"><stop offset="0" stop-color="#fff6e0"/><stop offset=".3" stop-color="#ffd596" stop-opacity=".6"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
        <filter id="mSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6"/></filter>
      </defs>
      <g fill="#fff">${stars}</g>
      <g fill="#a9c4ff" filter="url(#mSoft)" opacity=".7">${blue}</g>
      <g fill="#c4d6ff">${blue}</g>
      <g fill="#ffdca8">${warm}</g>
      <ellipse cx="78" cy="56" rx="11" ry="5" transform="rotate(-24 78 56)" fill="url(#mCore)"/>
      <ellipse cx="140" cy="40" rx="11" ry="5" transform="rotate(-24 140 40)" fill="url(#mCore)"/>`;
}

// The active Sun for its card: the top of the disk, white with a darker, warmer edge, two groups of spots (each a
// pair, each spot a dark middle in a paler fringe), and a prominence arching off the edge in hydrogen's red.
function sunArt() {
  const spot = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.86).toFixed(1)}" fill="#b98a58" opacity=".85"/><ellipse cx="${x}" cy="${y}" rx="${(r * 0.5).toFixed(1)}" ry="${(r * 0.42).toFixed(1)}" fill="#24130a"/>`;
  return `<defs>
        <radialGradient id="sDisk" cx="110" cy="118" r="96" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffdf6"/><stop offset=".72" stop-color="#fff4d6"/><stop offset=".93" stop-color="#ffd993"/><stop offset="1" stop-color="#eda651"/></radialGradient>
        <radialGradient id="sGlow" cx="110" cy="118" r="128" gradientUnits="userSpaceOnUse"><stop offset=".74" stop-color="#ffd9a0" stop-opacity=".32"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
        <filter id="sSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.3"/></filter>
      </defs>
      <g fill="#fff"><circle cx="18" cy="14" r=".7" opacity=".6"/><circle cx="200" cy="22" r=".8" opacity=".7"/><circle cx="176" cy="8" r=".6" opacity=".5"/></g>
      <circle cx="110" cy="118" r="128" fill="url(#sGlow)"/>
      <g fill="none" stroke-linecap="round">
        <path d="M56,39C49,27 60,19 66,24C71,28 74,27 77,28" stroke="#ff4f66" stroke-width="5" opacity=".55" filter="url(#sSoft)"/>
        <path d="M56.5,39C50,27 60,20 66,25M60,37C56,29 62,24 67,27C71,30 74,28 76.5,28M64,34C63,30 67,29 70,31" stroke="#ff8f9a" stroke-width=".8" opacity=".9"/>
        <path d="M153,32C154,27 158,27 159,34" stroke="#ff4f66" stroke-width="2.6" opacity=".5" filter="url(#sSoft)"/>
        <path d="M153,32C154,27 158,27 159,34" stroke="#ff8f9a" stroke-width=".7"/>
      </g>
      <circle cx="110" cy="118" r="96" fill="url(#sDisk)"/>
      ${spot(131, 58, 4.6)}${spot(118, 55, 3.2)}${spot(124.5, 61.5, 1.3)}${spot(113, 59, 1)}
      ${spot(86, 76, 2.5)}${spot(78.5, 73.5, 1.7)}`;
}

// The Sun, Earth and Moon for its card: Earth lit from the right with the Moon's small shadow on it, the Moon's
// path as a tilted ring, and the Moon as a thin crescent on the near side of it.
function moonArt() {
  const night = (id) => `<linearGradient id="${id}" x1="0" y1=".62" x2="1" y2=".38"><stop offset="0" stop-color="#03040a" stop-opacity=".96"/><stop offset=".4" stop-color="#03040a" stop-opacity=".9"/><stop offset=".62" stop-color="#03040a" stop-opacity="0"/></linearGradient>`;
  return `<defs>
        ${night('lN')}
        <radialGradient id="lE" cx=".68" cy=".38" r=".75"><stop offset="0" stop-color="#7fb6ff"/><stop offset=".6" stop-color="#2f6fd0"/><stop offset="1" stop-color="#1b4aa0"/></radialGradient>
        <radialGradient id="lS"><stop offset="0" stop-color="#03040a" stop-opacity=".95"/><stop offset=".3" stop-color="#03040a" stop-opacity=".55"/><stop offset="1" stop-color="#03040a" stop-opacity="0"/></radialGradient>
        <clipPath id="lC"><circle cx="76" cy="50" r="27"/></clipPath>
      </defs>
      <g fill="#fff"><circle cx="20" cy="16" r=".7" opacity=".6"/><circle cx="196" cy="78" r=".8" opacity=".6"/><circle cx="150" cy="12" r=".6" opacity=".5"/><circle cx="40" cy="84" r=".6" opacity=".5"/></g>
      <ellipse cx="76" cy="50" rx="96" ry="22" transform="rotate(-9 76 50)" fill="none" stroke="#efe8d8" stroke-width=".7" opacity=".35"/>
      <circle cx="76" cy="50" r="28.3" fill="#6fa8ff" opacity=".25"/>
      <circle cx="76" cy="50" r="27" fill="url(#lE)"/>
      <g clip-path="url(#lC)">
        <path d="M80,26c7,1 13,5 15,11c1,5 -4,6 -7,9c-3,3 -1,7 -4,9c-3,1 -5,-3 -6,-7c-1,-5 -5,-8 -4,-13c1,-4 3,-8 6,-9zM86,58c4,0 7,3 7,8c0,5 -3,10 -6,13c-3,-3 -5,-8 -5,-13c0,-4 1,-8 4,-8z" fill="#6aa772" opacity=".8"/>
        <ellipse cx="92" cy="45" rx="9" ry="8" fill="url(#lS)"/>
        <circle cx="76" cy="50" r="27" fill="url(#lN)"/>
      </g>
      <circle cx="170" cy="36" r="7.4" fill="#d9d4c8"/><circle cx="168" cy="34" r="1.6" fill="#a8a397"/><circle cx="173" cy="39" r="1.1" fill="#a8a397"/>
      <circle cx="170" cy="36" r="7.5" fill="url(#lN)"/>
      <g stroke="#ffc65c" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".85"><path d="M216,58h-13m3,-2.5l-3,2.5l3,2.5M216,70h-13m3,-2.5l-3,2.5l3,2.5M216,82h-13m3,-2.5l-3,2.5l3,2.5"/></g>`;
}

function activeArt() {
  let s = 71;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let lobes = '', stars = '';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.283, d = Math.sqrt(r());
      const x = (110 + side * (74 + d * 17 * Math.cos(a))).toFixed(1), y = (48 - side * 17 + d * 11 * Math.sin(a)).toFixed(1);
      lobes += `<circle cx="${x}" cy="${y}" r="${(3 + r() * 4).toFixed(1)}" opacity="${(0.1 + 0.14 * r()).toFixed(2)}"/>`;
    }
  }
  for (let i = 0; i < 9; i++) stars += `<circle cx="${(8 + r() * 204).toFixed(1)}" cy="${(6 + r() * 84).toFixed(1)}" r="${(0.4 + r() * 0.5).toFixed(1)}" opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`;
  return `<defs>
        <radialGradient id="aOld"><stop offset="0" stop-color="#fff3d6" stop-opacity=".8"/><stop offset=".3" stop-color="#ffd596" stop-opacity=".5"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
        <radialGradient id="aCore"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="#eaf2ff" stop-opacity=".95"/><stop offset=".5" stop-color="#9cc0ff" stop-opacity=".35"/><stop offset="1" stop-color="#7fa8ff" stop-opacity="0"/></radialGradient>
        <linearGradient id="aJet" x1="0" x2="1"><stop offset="0" stop-color="#b9d3ff" stop-opacity=".25"/><stop offset=".42" stop-color="#e6f0ff" stop-opacity=".95"/><stop offset=".58" stop-color="#e6f0ff" stop-opacity=".95"/><stop offset="1" stop-color="#b9d3ff" stop-opacity=".25"/></linearGradient>
        <filter id="aSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter>
      </defs>
      <g fill="#fff">${stars}</g>
      <g fill="#8fb2ff" filter="url(#aSoft)">${lobes}</g>
      <g transform="rotate(-13 110 48)">
        <rect x="36" y="47.1" width="148" height="1.8" rx=".9" fill="url(#aJet)" filter="url(#aSoft)" opacity=".8"/>
        <rect x="36" y="47.6" width="148" height=".8" rx=".4" fill="url(#aJet)"/>
      </g>
      <g transform="rotate(64 110 48)">
        <ellipse cx="110" cy="48" rx="30" ry="9" fill="url(#aOld)"/>
        <rect x="88" y="47.4" width="44" height="1.2" rx=".6" fill="#1a0f0a" opacity=".6"/>
      </g>
      <circle cx="110" cy="48" r="13" fill="url(#aCore)"/>
      <circle cx="110" cy="48" r="1.7" fill="#fff"/>`;
}

// Kinds of galaxy for its card: three of them side by side, painted the same way as the Milky Way's card. A smooth
// yellow elliptical, a blue spiral seen face-on, and a disk seen edge-on with its lane of dust.
function galaxiesArt() {
  let s = 53;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let haze = '', arms = '', knots = '';
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 46; i++) {
      const t = i / 45, a = k * Math.PI + 0.4 + t * 4.6, rad = 4.5 * Math.exp(0.3 * t * 4.6) + (r() - 0.5) * 2.2;
      if (rad > 27) continue;
      const x = (110 + rad * Math.cos(a)).toFixed(1), y = (48 + rad * Math.sin(a) * 0.86).toFixed(1), fade = 1 - t * 0.7;
      haze += `<circle cx="${x}" cy="${y}" r="${(2.2 + r() * 2).toFixed(1)}" opacity="${(0.22 * fade).toFixed(2)}"/>`;
      arms += `<circle cx="${x}" cy="${y}" r="${(0.4 + r() * 0.9).toFixed(1)}" opacity="${(0.35 + 0.6 * fade * r()).toFixed(2)}"/>`;
      if (r() < 0.1) knots += `<circle cx="${x}" cy="${y}" r="${(0.7 + r() * 0.6).toFixed(1)}"/>`;
    }
  }
  return `<defs>
        <radialGradient id="kOld"><stop offset="0" stop-color="#fff3d6"/><stop offset=".25" stop-color="#ffd596" stop-opacity=".8"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
        <radialGradient id="kDisk"><stop offset="0" stop-color="#ffe2b8" stop-opacity=".45"/><stop offset=".55" stop-color="#9fb6ee" stop-opacity=".16"/><stop offset="1" stop-color="#8fa6e0" stop-opacity="0"/></radialGradient>
        <linearGradient id="kEdge"><stop offset="0" stop-color="#cfdcff" stop-opacity="0"/><stop offset=".3" stop-color="#e9e2d0" stop-opacity=".8"/><stop offset=".7" stop-color="#e9e2d0" stop-opacity=".8"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></linearGradient>
        <filter id="kSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6"/></filter>
      </defs>
      <ellipse cx="38" cy="48" rx="27" ry="20" fill="url(#kOld)" transform="rotate(-18 38 48)"/>
      <circle cx="110" cy="48" r="30" fill="url(#kDisk)"/>
      <g fill="#8fb2ff" filter="url(#kSoft)">${haze}</g>
      <g fill="#e4ecff">${arms}</g>
      <g fill="#ff7f9c" opacity=".9">${knots}</g>
      <circle cx="110" cy="48" r="7" fill="url(#kOld)"/>
      <g transform="rotate(-24 182 48)">
        <rect x="152" y="46.6" width="60" height="2.8" rx="1.4" fill="url(#kEdge)" filter="url(#kSoft)"/>
        <rect x="154" y="47.2" width="56" height="1.6" rx=".8" fill="url(#kEdge)"/>
        <ellipse cx="182" cy="48" rx="11" ry="7.5" fill="url(#kOld)"/>
        <rect x="160" y="47.6" width="44" height=".9" rx=".45" fill="#1a0f0a" opacity=".75"/>
      </g>`;
}

// Other drawings that were tried for these cards are kept in scripts/cards.html.
export const CARDS = [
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
    text: 'Cut open nine real stars and run their lives.',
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
    href: 'remnants', title: 'Stellar remnants',
    text: 'White dwarfs, neutron stars and black holes: what is left when a star dies.',
    // A flat diagram, like the page: the three kinds side by side, heaviest to the right. A white dwarf cut open to
    // its freezing core, a neutron star the size of a dot with its beams and field, and a black hole with its disk.
    art: `<defs>
        <linearGradient id="rDisk" x1="0" x2="1"><stop offset="0" stop-color="#ff8a4c" stop-opacity="0"/><stop offset=".3" stop-color="#ffb070"/><stop offset=".5" stop-color="#fff1dc"/><stop offset=".7" stop-color="#ffb070"/><stop offset="1" stop-color="#ff8a4c" stop-opacity="0"/></linearGradient>
        <radialGradient id="rGlow"><stop offset="0" stop-color="#ffb070" stop-opacity=".35"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
      </defs>
      <circle cx="44" cy="50" r="24" fill="#dbe8ff"/>
      <path d="M44,50L44,26A24,24 0 0 1 68,50Z" fill="#ffd9a8"/>
      <path d="M44,50L44,37A13,13 0 0 1 57,50Z" fill="#cde4ff"/>
      <path d="M44,26A24,24 0 0 1 68,50" fill="none" stroke="#96beff" stroke-width="1.5"/>
      <g fill="none" stroke="rgba(160,200,255,.45)" stroke-width=".8"><path d="M112,46C96,30 96,66 112,54"/><path d="M112,46C128,30 128,66 112,54"/><path d="M112,46C88,16 86,80 112,54"/><path d="M112,46C136,16 138,80 112,54"/></g>
      <path d="M111,46L100,14L106,13Z" fill="rgba(220,235,255,.55)"/><path d="M113,54L124,86L118,87Z" fill="rgba(220,235,255,.35)"/>
      <circle cx="112" cy="50" r="4.5" fill="#cfe4ff"/>
      <circle cx="180" cy="50" r="30" fill="url(#rGlow)"/>
      <ellipse cx="180" cy="50" rx="34" ry="7" fill="none" stroke="url(#rDisk)" stroke-width="4"/>
      <circle cx="180" cy="50" r="10" fill="#000" stroke="rgba(255,190,120,.6)" stroke-width="1"/>
      <path d="M146,50A34,7 0 0 0 214,50" fill="none" stroke="url(#rDisk)" stroke-width="4"/>`,
  },
  {
    href: 'binary', title: 'Binary stars',
    text: 'Two stars in orbit: gas spilling from one onto the other, stars that touch, and X-ray binaries.',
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
    // The scene on the page, in the page's colors: a cloud with a star in it. Near the star the gas glows red
    // (emission), farther off the dust scatters its blue light (reflection), and a lane of dust in front is dark.
    art: `<defs>
        <filter id="n1Cloud" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/>
          <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="8"/>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.8 0 0 0 -.8" result="m"/>
          <feComposite in="b" in2="m" operator="in"/></filter>
        <filter id="n1Dust" x="-30%" y="-60%" width="160%" height="220%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="21"/>
          <feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2"/></filter>
        <radialGradient id="n1Glow"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#dfe9ff" stop-opacity=".4"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient>
        <radialGradient id="n1Spike" cx="0" cy="0" r="9" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfe9ff" stop-opacity="0"/></radialGradient>
      </defs>
      <g filter="url(#n1Cloud)">
        <ellipse cx="66" cy="60" rx="42" ry="22" fill="#e8506e"/><ellipse cx="108" cy="48" rx="46" ry="30" fill="#e8506e"/><ellipse cx="92" cy="26" rx="30" ry="14" fill="#e8506e"/>
        <ellipse cx="158" cy="36" rx="44" ry="24" fill="#6f95ff"/><ellipse cx="182" cy="60" rx="22" ry="13" fill="#6f95ff"/>
        <ellipse cx="118" cy="46" rx="28" ry="18" fill="#ffb4a4"/></g>
      <path d="M44,74C66,54 84,68 102,58C111,53 118,59 110,66C92,77 70,72 54,84Z" fill="#05060e" opacity=".88" filter="url(#n1Dust)"/>
      <g fill="#fff"><circle cx="40" cy="26" r=".8" opacity=".7"/><circle cx="186" cy="70" r=".9" opacity=".8"/><circle cx="164" cy="16" r=".7" opacity=".6"/><circle cx="72" cy="20" r=".6" opacity=".5"/></g>
      ${glint(126, 42, 1.6, 'n1')}`,
  },
  {
    href: 'cluster', title: 'Star clusters',
    text: 'A thousand stars born together, on one slider for their age.',
    art: clusterArt(),
  },
  {
    href: 'galaxy', title: 'The Milky Way',
    text: 'The galaxy all of this is in: turn it, light up its parts, and find the Sun.',
    art: galaxyArt(),
  },
  {
    href: 'galaxies', title: 'Kinds of galaxy',
    text: 'Hubble’s tuning fork on one slider, from smooth ellipticals to ragged irregulars.',
    art: galaxiesArt(),
  },
  {
    href: 'active', title: 'Active galaxies',
    text: 'A giant black hole being fed: zoom from its horizon to the ends of its jets.',
    art: activeArt(),
  },
  {
    href: 'mergers', title: 'Galaxy mergers',
    text: 'Send two galaxies at each other and follow every star: tails, rings and what is left.',
    art: mergersArt(),
  },
  {
    href: 'sun', title: 'The active Sun',
    text: 'Spots, loops, flares and the corona, in five kinds of light, through the 11-year cycle.',
    art: sunArt(),
  },
  {
    href: 'moon', title: 'Sun, Earth and Moon',
    text: 'Phases, eclipses and tides on any date, to scale, from space and from the ground.',
    art: moonArt(),
  },
  {
    href: 'constellations', title: 'Constellations',
    text: 'The real sky from anywhere on any night, and figures that are not really there.',
    art: SKY_CARD,
  },
];

// The site's groups of pages, ordered from small to large: the nav's wide menu and the landing page's cards
// both come from this list, so the two cannot disagree. A group can have sections, each with a small heading.
// Pages are given by path (a page's `path` in site.js, a card's `href`). Reorder or regroup freely here.
export const GROUPS_OF_PAGES = [
  { label: 'Stars', sections: [
    { label: 'A star\u2019s life', pages: ['life', 'star', 'compare'] },
    { label: 'Beginnings and ends', pages: ['birth', 'death', 'remnants', 'nebula'] },
  ] },
  { label: 'Binaries & clusters', sections: [{ pages: ['binary', 'typeia', 'cluster'] }] },
  { label: 'Galaxies', sections: [{ pages: ['galaxy', 'galaxies', 'active', 'mergers'] }] },
  { label: 'Solar System', sections: [{ pages: ['sun', 'moon'] }] },
  { label: 'The night sky', sections: [{ pages: ['constellations'] }] },
];

const amp = (s) => s.replace(/&/g, '&amp;');

// Each section of a group is one block of cards under its own heading ("Stars · A star's life", "Galaxies"),
// spanning as many of the five columns as it has cards. Blocks are never split: two sit side by side when
// both fit in a row, and otherwise the next one starts a new row. A block of more than five wraps inside itself.
export const cardsHtml = () => GROUPS_OF_PAGES.flatMap((g) => g.sections.map((s) => `
  <section class="cardGroup" style="--n:${Math.min(s.pages.length, 5)}">
    <h2>${amp(g.label)}${s.label ? ` <span>\u00b7 ${s.label}</span>` : ''}</h2>${s.pages.map((href) => CARDS.find((c) => c.href === href)).map((c) => `
    <a class="card${c.href === 'life' ? ' lead' : ''}" href="${c.href}">
      <svg viewBox="0 0 220 96" aria-hidden="true">${c.art}</svg>
      ${c.tag ? `<small>${c.tag}</small>` : ''}
      <h3>${c.title}</h3>
      <p>${c.text}</p>
    </a>`).join('')}
  </section>`)).join('');

// ---------- the named stars ----------

export const starRowHtml = () => GROUPS.flatMap((g) => STARS.filter((st) => st.group === g)).map((st) => `
  <a href="star?star=${st.id}">
    <i style="background:${blackbodyCss(st.today.Teff)};color:${blackbodyCss(st.today.Teff)}"></i>
    <span><b>${st.name}</b><small>${st.kind}</small></span>
  </a>`).join('');
