import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import './distance.css';

import * as THREE from 'three';
import { createBackground } from '../scene/background.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

const PC_KM = 3.0857e13;
const PC_LY = 3.2616;
const C_KMS = 299792.458;
const H0 = 70; // km/s per megaparsec

const INK = { bone: '#efe8d8', dim: '#a9b0c4', faint: '#6f7893', gold: '#ffc65c', line: 'rgba(190,205,240,.22)', blue: '#7fb6ff' };
const SANS = "'Instrument Sans Variable', system-ui, sans-serif";

// ---------- small helpers ----------

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const logmap = (t, a, b) => a * Math.pow(b / a, t);
const unlog = (x, a, b) => Math.log(x / a) / Math.log(b / a);
const smooth = (t) => t * t * (3 - 2 * t);
const slider = (id) => $(id).value / 1000;

const sig = (x, n = 3) => Number(x.toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
function big(x, n = 3) {
  if (x >= 1e9) return `${sig(x / 1e9, n)} billion`;
  if (x >= 1e6) return `${sig(x / 1e6, n)} million`;
  return sig(x, n);
}
const parsecs = (pc) => `${big(pc)} parsec${pc === 1 ? '' : 's'}`;
const lightYears = (pc) => `${big(pc * PC_LY)} light-years`;
function duration(s) {
  if (s < 90) return `${sig(s)} seconds`;
  if (s < 5400) return `${sig(s / 60)} minutes`;
  return `${sig(s / 3600)} hours`;
}
const mag = (m) => `${m < 0 ? '−' : '+'}${Math.abs(m).toFixed(1)}`;

function read(id, rows) {
  const html = rows.map(([dt, dd, small, key]) =>
    `<div${key ? ' class="key"' : ''}><dt>${dt}</dt><dd>${dd}${small ? `<small>${small}</small>` : ''}</dd></div>`).join('');
  const el = $(id);
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
}

function picks(id, items, onPick) {
  const host = $(id);
  host.innerHTML = items.map((it, i) => `<button type="button" data-i="${i}" aria-pressed="false">${it.name}</button>`).join('');
  const set = (i) => { for (const b of host.children) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)); };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    set(Number(b.dataset.i));
    onPick(items[Number(b.dataset.i)], Number(b.dataset.i));
  });
  return set;
}

function text(g, str, x, y, { color = INK.dim, align = 'left', size = 12, weight = 400, base = 'alphabetic' } = {}) {
  g.font = `${weight} ${size}px ${SANS}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  g.fillText(str, x, y);
}
function line(g, x1, y1, x2, y2, color = INK.line, width = 1, dash = []) {
  g.save(); g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
}
function glowDot(g, x, y, r, color, strength = 1) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r * 4);
  grad.addColorStop(0, color); grad.addColorStop(0.25, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalAlpha = clamp(strength, 0, 1) * 0.5; g.fillStyle = grad;
  g.beginPath(); g.arc(x, y, r * 4, 0, 7); g.fill();
  g.globalAlpha = clamp(strength, 0, 1); g.fillStyle = color;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
}
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ---------- figures ----------

const figures = [];
function figure(canvasId, section, draw, dist) {
  const canvas = $(canvasId);
  const g = canvas.getContext('2d');
  const f = { canvas, section: $(section), visible: false, dist };
  f.paint = (time) => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    draw(g, w, h, time);
  };
  figures.push(f);
  return f;
}

// Rung 1: radar.
const TARGETS = [
  { name: 'The Moon', km: 384400, color: '#cfd3dc', r: 9 },
  { name: 'Venus at its closest', km: 4.0e7, color: '#f0d9a0', r: 12 },
  { name: 'Mars at its closest', km: 5.46e7, color: '#e07a4f', r: 10 },
  { name: 'Saturn’s moon Titan', km: 1.25e9, color: '#e5b866', r: 11 },
];
const radar = { target: TARGETS[0], t0: -10, now: 0 };
picks('radarPick', TARGETS, (t) => { radar.target = t; radar.t0 = radar.now; })(0);
$('radarFire').addEventListener('click', () => { radar.t0 = radar.now; });

figure('cRadar', 'radar', (g, w, h, time) => {
  radar.now = time;
  if (radar.t0 < 0) radar.t0 = time;
  const T = (2 * radar.target.km) / C_KMS;
  const p = still ? 1 : clamp((time - radar.t0) / 3.2, 0, 1);
  const x0 = 70, x1 = w - 80, cy = h * 0.52;
  line(g, x0, cy, x1, cy, INK.line, 1, [2, 5]);
  glowDot(g, x0, cy, 13, '#5fa8ff');
  text(g, 'Earth', x0, cy + 40, { align: 'center' });
  glowDot(g, x1, cy, radar.target.r, radar.target.color);
  text(g, radar.target.name, x1, cy + 40, { align: 'center' });
  if (p < 1) {
    const out = p < 0.5;
    const x = out ? lerp(x0, x1, p * 2) : lerp(x1, x0, (p - 0.5) * 2);
    g.save(); g.strokeStyle = INK.gold; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = (out ? 1 : 0.55) * (1 - i * 0.3);
      const xx = x - (out ? 1 : -1) * i * 9;
      g.beginPath(); g.arc(xx - (out ? 26 : -26), cy, 26, out ? -0.5 : Math.PI - 0.5, out ? 0.5 : Math.PI + 0.5); g.stroke();
    }
    g.restore();
    text(g, out ? 'Pulse on its way' : 'Faint echo coming back', w / 2, 28, { align: 'center', color: INK.bone, size: 13 });
  } else {
    text(g, 'Echo received', w / 2, 28, { align: 'center', color: INK.gold, size: 13 });
  }
  text(g, `Stopwatch: ${duration(T * p)}`, w / 2, h - 16, { align: 'center', color: INK.faint });
  read('rRadar', [
    ['Round trip', duration(T)],
    ['Distance', `${big(radar.target.km)} km`, 'speed of light × time ÷ 2', true],
    ['In Earth–Sun distances', `${sig(radar.target.km / 1.495978707e8)} AU`],
  ]);
}, () => radar.target.km / PC_KM);

// Rung 2: parallax.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const px = { playing: !still, theta: 0, last: 0 };
$('pxPlay').addEventListener('click', () => {
  px.playing = !px.playing;
  $('pxPlay').textContent = px.playing ? 'Pause orbit' : 'Play orbit';
  $('pxPlay').setAttribute('aria-pressed', String(px.playing));
});
if (still) $('pxPlay').textContent = 'Play orbit';
$('pxMonth').addEventListener('input', () => {
  px.playing = false; $('pxPlay').textContent = 'Play orbit';
  px.theta = slider('pxMonth') * Math.PI * 2;
});
const pxStars = (() => { const r = rng(11); return Array.from({ length: 60 }, () => [r(), r(), 0.4 + r() * 1.1]); })();

figure('cParallax', 'parallax', (g, w, h, time) => {
  const dt = Math.min(0.1, time - px.last); px.last = time;
  if (px.playing) {
    px.theta = (px.theta + dt * 0.9) % (Math.PI * 2);
    $('pxMonth').value = (px.theta / (Math.PI * 2)) * 1000;
  }
  const t = slider('pxDist');
  const d = logmap(t, 1.3, 100);
  const p = 1 / d;
  const side = Math.sin(px.theta); // Earth's offset across our line of sight, -1..1

  // Top: the geometry, seen from above.
  const top = h * 0.64, cy = top / 2 + 6;
  const sx = 84, orbit = Math.min(64, top * 0.34);
  const ex = sx + Math.cos(px.theta) * orbit * 0.34, ey = cy + side * orbit;
  const starX = lerp(w * 0.36, w * 0.74, t), wallX = w - 46;
  const hit = (y) => cy + ((cy - y) * (wallX - starX)) / (starX - sx);

  text(g, 'Seen from above', 14, 20, { color: INK.faint });
  line(g, wallX, 16, wallX, top - 6, INK.line);
  text(g, 'Far background stars', wallX - 8, 20, { align: 'right', color: INK.faint });
  const r = rng(5);
  for (let i = 0; i < 16; i++) glowDot(g, wallX + 6 + r() * 26, 24 + r() * (top - 40), 0.8 + r(), '#cfd8f0', 0.7);

  g.save(); g.strokeStyle = INK.line; g.beginPath(); g.ellipse(sx, cy, orbit * 0.34, orbit, 0, 0, 7); g.stroke(); g.restore();
  for (const s of [-1, 1]) line(g, sx, cy + s * orbit, wallX, hit(cy + s * orbit), 'rgba(190,205,240,.18)', 1, [4, 4]);
  line(g, sx, cy, starX, cy, 'rgba(190,205,240,.18)', 1, [1, 4]);
  line(g, ex, ey, wallX, hit(ey), INK.gold, 1.4);
  glowDot(g, sx, cy, 8, '#ffd27a');
  text(g, 'Sun', sx - 14, cy + 4, { align: 'right' });
  glowDot(g, ex, ey, 4.5, '#5fa8ff');
  text(g, `Earth, ${MONTHS[Math.floor((px.theta / (Math.PI * 2)) * 12) % 12]}`, sx, cy + orbit + 22, { align: 'center' });
  glowDot(g, starX, cy, 5, '#fff3d6');
  text(g, 'Nearby star', starX, cy - 16, { align: 'center', color: INK.bone });
  glowDot(g, wallX, hit(ey), 3, INK.gold);

  // The parallax angle, at the star.
  const ang = Math.atan2(orbit, starX - sx);
  g.save(); g.strokeStyle = INK.gold; g.lineWidth = 1.2;
  g.beginPath(); g.arc(starX, cy, 34, Math.PI - ang, Math.PI); g.stroke(); g.restore();
  text(g, 'p', starX - 46, cy + 16, { color: INK.gold, size: 14, weight: 600 });
  text(g, '1 AU', sx + orbit * 0.34 + 8, cy + orbit * 0.55, { color: INK.faint });

  // Bottom: what you actually see.
  const y0 = top + 12, vh = h - y0 - 10, mid = y0 + vh / 2;
  g.save(); g.fillStyle = 'rgba(3,4,10,.6)'; g.strokeStyle = INK.line;
  g.beginPath(); g.roundRect(10, y0, w - 20, vh, 8); g.fill(); g.stroke(); g.clip();
  for (const [a, b, s] of pxStars) glowDot(g, 10 + a * (w - 20), y0 + b * vh, s, '#cfd8f0', 0.75);
  const amp = Math.min(w * 0.36, 230) * (1.3 / d);
  line(g, w / 2 - amp, mid, w / 2 + amp, mid, 'rgba(255,198,92,.45)', 1, [3, 4]);
  for (const s of [-1, 1]) line(g, w / 2 + s * amp, mid - 7, w / 2 + s * amp, mid + 7, 'rgba(255,198,92,.6)');
  glowDot(g, w / 2 - side * amp, mid, 4.5, '#fff3d6');
  g.restore();
  text(g, 'Through the telescope', 22, y0 + 20, { color: INK.faint });
  text(g, `total shift = 2p = ${sig(2 * p)}″`, w / 2, y0 + vh - 12, { align: 'center', color: INK.gold });

  read('rParallax', [
    ['Parallax angle p', `${sig(p)} arcseconds`, `${sig(p / 3600, 2)} of a degree`],
    ['Distance = 1 ÷ p', parsecs(d), lightYears(d), true],
    ['Same thing in AU', `${big(d * 206265)} AU`],
  ]);
}, () => logmap(slider('pxDist'), 1.3, 100));

// Rung 3: magnitudes and the inverse-square law.
const BULBS = [
  { name: 'The Sun', M: 4.83, color: '#ffe6a8' },
  { name: 'Sirius', M: 1.42, color: '#cfe0ff' },
  { name: 'Vega', M: 0.58, color: '#dbe6ff' },
  { name: 'Betelgeuse', M: -5.85, color: '#ff9a5c' },
  { name: 'Proxima Centauri', M: 15.6, color: '#ff7a4a' },
];
const magState = { star: BULBS[1] };
picks('magPick', BULBS, (s) => { magState.star = s; })(1);
const magDist = () => logmap(slider('magDist'), 0.1, 1e5);
const SKY = [[-26.7, 'The Sun'], [-12.7, 'Full Moon'], [-4.6, 'Venus'], [6, 'Faintest by eye'], [10, 'Binoculars'], [31, 'Hubble’s limit']];

figure('cMag', 'brightness', (g, w, h) => {
  const s = magState.star, d = magDist();
  const m = s.M + 5 * Math.log10(d) - 5;

  // Top: light spreading out.
  const top = h * 0.56, cy = top / 2 + 4, x0 = 50, unit = (w - 150) / 3, tile = Math.min(26, top / 7.5);
  text(g, 'The same light, spread thinner', 14, 20, { color: INK.faint });
  for (const k of [-1, 1]) line(g, x0, cy, x0 + unit * 3 + 20, cy + k * tile * 1.5 * (1 + 20 / (unit * 3)), INK.line);
  glowDot(g, x0, cy, 8, s.color);
  for (let n = 1; n <= 3; n++) {
    const x = x0 + unit * n, half = (tile * n) / 2;
    g.save(); g.transform(0.32, 0, 0, 1, x, cy);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = s.color; g.globalAlpha = 0.85 / (n * n) + 0.05;
      g.fillRect(-half + i * tile, -half + j * tile, tile - 1.5, tile - 1.5);
    }
    g.restore();
    text(g, `${n}× as far`, x, top - 18, { align: 'center', color: INK.bone });
    text(g, n === 1 ? 'full brightness' : `${n * n} squares: 1/${n * n} as bright`, x, top - 3, { align: 'center', color: INK.faint, size: 11.5 });
  }

  // Bottom: the magnitude ruler.
  const y = h - 46, xa = 26, xb = w - 26;
  const mx = (v) => lerp(xa, xb, (v + 28) / 61);
  line(g, xa, top + 8, xb, top + 8, INK.line);
  g.save(); g.fillStyle = 'rgba(190,205,240,.06)'; g.fillRect(mx(6), y - 26, xb - mx(6), 26); g.restore();
  line(g, xa, y, xb, y, INK.faint);
  for (let v = -25; v <= 30; v += 5) {
    line(g, mx(v), y, mx(v), y + 5, INK.faint);
    text(g, v > 0 ? `+${v}` : v === 0 ? '0' : `−${-v}`, mx(v), y + 18, { align: 'center', color: INK.faint, size: 11.5 });
  }
  text(g, 'brighter', xa, y + 36, { color: INK.faint });
  text(g, 'fainter', xb, y + 36, { color: INK.faint, align: 'right' });
  text(g, 'apparent magnitude', w / 2, y + 36, { color: INK.faint, align: 'center' });
  SKY.forEach(([v, name], i) => {
    line(g, mx(v), y - 4, mx(v), y - (i % 2 ? 30 : 14), INK.line);
    text(g, name, mx(v), y - (i % 2 ? 34 : 18), { align: v > 25 ? 'right' : v < -22 ? 'left' : 'center', size: 11.5 });
  });
  const xm = mx(clamp(m, -28, 33));
  g.save(); g.fillStyle = INK.gold; g.beginPath(); g.moveTo(xm, y - 2); g.lineTo(xm - 6, y - 12); g.lineTo(xm + 6, y - 12); g.fill(); g.restore();
  line(g, xm, y - 12, xm, y - 54, INK.gold, 1.4);
  text(g, `${s.name}: ${mag(m)}`, clamp(xm, 80, w - 80), y - 60, { align: 'center', color: INK.gold, weight: 600, size: 13 });

  const seen = m < 6 ? 'Visible to the naked eye' : m < 10 ? 'Needs binoculars' : m < 31 ? 'Needs a telescope' : 'Too faint for any telescope';
  read('rMag', [
    ['True brightness, M', mag(s.M), 'how it would look from 10 parsecs'],
    ['How it looks, m', mag(m), seen, true],
    ['Distance modulus, m − M', mag(m - s.M)],
    ['Distance', parsecs(d), lightYears(d)],
  ]);
}, magDist);

// Rung 4: Cepheids.
const leavitt = (P) => -2.43 * (Math.log10(P) - 1) - 4.05;
const cephP = () => logmap(slider('cephP'), 1, 100);
const cephM = () => lerp(0, 28, slider('cephM'));
const cephDist = () => Math.pow(10, (cephM() - leavitt(cephP()) + 5) / 5);
const CEPHS = [
  { name: 'Delta Cephei', P: 5.37, m: 3.95 },
  { name: 'Hubble’s V1 in Andromeda', P: 31.4, m: 19.2 },
];
const setCeph = picks('cephPick', CEPHS, (c) => {
  $('cephP').value = unlog(c.P, 1, 100) * 1000;
  $('cephM').value = (c.m / 28) * 1000;
});
for (const id of ['cephP', 'cephM']) $(id).addEventListener('input', () => setCeph(-1));
setCeph(0);
// Brightness through one pulse: a quick rise and a slow fall.
const pulse = (ph) => (ph < 0.25 ? smooth(ph / 0.25) : 1 - smooth((ph - 0.25) / 0.75));
let cephPhase = 0, cephLast = 0;

figure('cCeph', 'cepheid', (g, w, h, time) => {
  const P = cephP(), M = leavitt(P), m = cephM();
  const L = Math.pow(10, (4.83 - M) / 2.5), d = cephDist();
  const dt = Math.min(0.1, time - cephLast); cephLast = time;
  if (!still) cephPhase = (cephPhase + dt / lerp(1.1, 4.5, slider('cephP'))) % 1;
  const b = pulse(cephPhase);

  // The star.
  const a = w * 0.2, cy = h * 0.5;
  const R = lerp(16, 34, slider('cephP')) * (1 + 0.1 * Math.sin((cephPhase - 0.3) * Math.PI * 2));
  const col = `rgb(255,${Math.round(lerp(196, 240, b))},${Math.round(lerp(120, 205, b))})`;
  glowDot(g, a / 2 + 10, cy, R, col, 0.45 + 0.55 * b);
  text(g, 'Swelling and shrinking', a / 2 + 10, h - 16, { align: 'center', color: INK.faint });

  // Light curve over two pulses.
  const x0 = a + 40, x1 = w * 0.6, y0 = 46, y1 = h - 50;
  text(g, 'Brightness over time', x0, 22, { color: INK.faint });
  line(g, x0, y1, x1, y1, INK.faint); line(g, x0, y0 - 8, x0, y1, INK.faint);
  g.save(); g.strokeStyle = INK.bone; g.lineWidth = 1.6; g.beginPath();
  for (let i = 0; i <= 120; i++) {
    const ph = (i / 120) * 2;
    const xx = lerp(x0, x1, i / 120), yy = lerp(y1 - 8, y0, pulse(ph % 1));
    i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
  }
  g.stroke(); g.restore();
  glowDot(g, lerp(x0, x1, cephPhase / 2), lerp(y1 - 8, y0, b), 4, INK.gold);
  const half = (x1 - x0) / 2;
  line(g, x0 + half * 0.25, y1 + 12, x0 + half * 1.25, y1 + 12, INK.gold);
  for (const k of [0.25, 1.25]) line(g, x0 + half * k, y1 + 7, x0 + half * k, y1 + 17, INK.gold);
  text(g, `one pulse: ${sig(P)} days`, x0 + half * 0.75, y1 + 32, { align: 'center', color: INK.gold });

  // Period–luminosity relation.
  const u0 = w * 0.68, u1 = w - 18;
  const ux = (p) => lerp(u0, u1, Math.log10(p) / 2), uy = (MM) => lerp(y1, y0, (MM + 1) / -6.5);
  text(g, 'The Leavitt law', u0, 22, { color: INK.faint });
  line(g, u0, y1, u1, y1, INK.faint); line(g, u0, y0 - 8, u0, y1, INK.faint);
  for (const p of [1, 10, 100]) text(g, `${p} d`, ux(p), y1 + 16, { align: 'center', color: INK.faint, size: 11.5 });
  for (const s of [1000, 10000]) {
    const yy = uy(4.83 - 2.5 * Math.log10(s));
    line(g, u0, yy, u1, yy, INK.line, 1, [2, 4]);
    text(g, `${s.toLocaleString('en-US')} Suns`, u1, yy - 5, { align: 'right', color: INK.faint, size: 11.5 });
  }
  line(g, ux(1), uy(leavitt(1)), ux(100), uy(leavitt(100)), INK.bone, 1.6);
  line(g, ux(P), y1, ux(P), uy(M), INK.gold, 1, [3, 3]);
  glowDot(g, ux(P), uy(M), 4.5, INK.gold);
  text(g, 'period', (u0 + u1) / 2, y1 + 32, { align: 'center', color: INK.faint });

  read('rCeph', [
    ['Period', `${sig(P)} days`],
    ['So its true brightness is', `${big(L, 2)} Suns`, `absolute magnitude ${mag(M)}`],
    ['It looks like', `magnitude ${mag(m)}`],
    ['So it must be', parsecs(d), lightYears(d), true],
  ]);
}, cephDist);

// Rung 5: Type Ia supernovae.
const SN_M = -19.3;
const snM = () => lerp(6, 24.5, slider('snM'));
const snDist = () => Math.pow(10, (snM() - SN_M + 5) / 5);
const SNE = [
  { name: 'SN 2011fe, Pinwheel Galaxy', m: 9.9 },
  { name: 'SN 1994D, Virgo Cluster', m: 11.8 },
];
const setSn = picks('snPick', SNE, (s) => { $('snM').value = ((s.m - 6) / 18.5) * 1000; });
$('snM').addEventListener('input', () => setSn(-1));
// Magnitudes below peak, t days from peak.
const fade = (t) => (t < 0 ? 3.2 * (t / 18) ** 2 : 2.6 * (1 - Math.exp(-((t / 20) ** 1.7))) + 0.012 * t);

figure('cSn', 'sn', (g, w, h, time) => {
  const m = snM(), d = snDist(), t = slider('snM');
  const day = still ? 0 : -18 + ((time * 14) % 98);
  const drop = fade(day);
  const bright = Math.pow(10, -0.4 * drop);

  // The host galaxy, smaller the further away it is.
  const gx = w * 0.19, gy = h * 0.5, size = lerp(84, 16, t);
  g.save(); g.translate(gx, gy); g.rotate(-0.5); g.scale(1, 0.42);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, size);
  grad.addColorStop(0, 'rgba(255,236,200,.75)'); grad.addColorStop(0.3, 'rgba(190,200,255,.28)'); grad.addColorStop(1, 'rgba(120,140,255,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(0, 0, size, 0, 7); g.fill(); g.restore();
  glowDot(g, gx + size * 0.42, gy - size * 0.2, lerp(1.2, lerp(7, 3.2, t), Math.sqrt(bright)), '#eaf2ff', 0.25 + 0.75 * bright);
  text(g, 'Host galaxy', gx, h - 16, { align: 'center', color: INK.faint });

  // Light curve.
  const x0 = w * 0.44, x1 = w - 20, y0 = 44, y1 = h - 44;
  const X = (dd) => lerp(x0, x1, (dd + 20) / 100), Y = (dm) => lerp(y0, y1, dm / 4);
  text(g, 'Brightness of the supernova', x0, 22, { color: INK.faint });
  line(g, x0, y1, x1, y1, INK.faint); line(g, x0, y0 - 8, x0, y1, INK.faint);
  for (let k = 0; k <= 3; k++) {
    line(g, x0, Y(k), x1, Y(k), INK.line, 1, [2, 4]);
    text(g, mag(m + k), x0 - 8, Y(k) + 4, { align: 'right', color: k ? INK.faint : INK.gold, size: 11.5 });
  }
  for (const dd of [0, 20, 40, 60, 80]) text(g, dd ? `${dd}` : 'peak', X(dd), y1 + 16, { align: 'center', color: INK.faint, size: 11.5 });
  text(g, 'days after peak', (x0 + x1) / 2, y1 + 32, { align: 'center', color: INK.faint });
  g.save(); g.strokeStyle = INK.bone; g.lineWidth = 1.6; g.beginPath();
  for (let dd = -20; dd <= 80; dd++) { const yy = Math.min(y1, Y(fade(dd))); dd === -20 ? g.moveTo(X(dd), yy) : g.lineTo(X(dd), yy); }
  g.stroke(); g.restore();
  glowDot(g, X(day), Math.min(y1, Y(drop)), 4, INK.gold);

  read('rSn', [
    ['True peak brightness', '5 billion Suns', `absolute magnitude ${mag(SN_M)}, always`],
    ['Peak as we see it', `magnitude ${mag(m)}`],
    ['So it must be', parsecs(d), lightYears(d), true],
  ]);
}, snDist);

// Rung 6: redshift.
const LINES = [[393.4, 'Ca'], [396.8, ''], [486.1, 'Hβ'], [517.5, 'Mg'], [589.3, 'Na'], [656.3, 'Hα']];
const redZ = () => Math.max(0.0005, slider('redZ') * 0.3);
const redDist = () => ((C_KMS * redZ()) / H0) * 1e6;
function rainbow(nm) {
  let r = 0, gg = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { gg = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { gg = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; gg = 1; }
  else if (nm < 645) { r = 1; gg = (645 - nm) / 65; } else r = 1;
  const k = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 700 ? 0.35 + (0.65 * (760 - nm)) / 60 : 1;
  return `rgb(${[r, gg, b].map((v) => Math.round(255 * clamp(v, 0, 1) * k * 0.92)).join(',')})`;
}

figure('cRed', 'redshift', (g, w, h) => {
  const z = redZ(), x0 = 20, x1 = w - 20, bh = h * 0.24;
  const X = (nm) => lerp(x0, x1, (nm - 380) / 380);
  const ya = 34, yb = h - bh - 36;
  const band = (y) => {
    const grad = g.createLinearGradient(x0, 0, x1, 0);
    for (let nm = 380; nm <= 760; nm += 10) grad.addColorStop((nm - 380) / 380, rainbow(nm));
    g.fillStyle = grad; g.beginPath(); g.roundRect(x0, y, x1 - x0, bh, 4); g.fill();
  };
  text(g, 'The same elements in a lab on Earth', x0, ya - 10, { color: INK.faint });
  band(ya);
  text(g, 'Light from the galaxy', x0, yb - 10, { color: INK.faint });
  band(yb);
  for (const [nm, name] of LINES) {
    const xa = X(nm), sh = nm * (1 + z), xb = X(sh), on = sh <= 760;
    line(g, xa, ya, xa, ya + bh, '#03040a', 2.5);
    if (name) text(g, name, xa, ya + bh + 14, { align: 'center', size: 11.5, color: name === 'Hα' ? INK.gold : INK.dim });
    if (on) {
      line(g, xb, yb, xb, yb + bh, '#03040a', 2.5);
      line(g, xa, ya + bh + 18, xb, yb - 2, name === 'Hα' ? 'rgba(255,198,92,.7)' : 'rgba(190,205,240,.25)');
    }
  }
  for (let nm = 400; nm <= 750; nm += 50) text(g, `${nm}`, X(nm), h - 8, { align: 'center', color: INK.faint, size: 11.5 });
  text(g, 'nm', x1, h - 8, { align: 'right', color: INK.faint, size: 11.5 });
  const ha = 656.3 * (1 + z);
  if (ha > 760) text(g, 'Hα has moved into the infrared', x1 - 6, yb + bh / 2 + 4, { align: 'right', color: '#03040a', weight: 600 });

  const v = C_KMS * z, d = redDist();
  read('rRed', [
    ['Redshift, z', z.toFixed(3), `every wavelength is ${sig(z * 100)}% longer`],
    ['Hα line seen at', `${ha.toFixed(1)} nm`, 'it starts at 656.3 nm'],
    ['Moving away at', `${big(v)} km/s`, `${sig(z * 100)}% of the speed of light`],
    ['Distance = speed ÷ H₀', parsecs(d), lightYears(d), true],
  ]);
}, redDist);

// ---------- the ruler ----------

const LO = -11.4, HI = 10.5;
const railY = (logPc) => `${clamp(100 - ((logPc - LO) / (HI - LO)) * 100, 0, 100)}%`;
const METHODS = [
  ['radar', 'Radar', -11, -4.2], ['parallax', 'Parallax', 0, 4], ['brightness', 'Brightness of ordinary stars', 1, 5],
  ['cepheid', 'Cepheids', 2.4, 7.6], ['sn', 'Type Ia supernovae', 6, 9.8], ['redshift', 'Redshift', 7, 10.16],
];
const TICKS = [[-8.01, '1 light-second'], [-5.314, '1 AU'], [0, '1 parsec'], [3, '1,000 pc'], [6, '1 million pc'], [9, '1 billion pc']];
const PLACES = [
  [-10.9, 'The Moon'], [-5.314, 'The Sun'], [-3.84, 'Neptune'], [0.114, 'Proxima Centauri'], [2.23, 'Betelgeuse'],
  [3.91, 'Centre of our galaxy'], [4.7, 'Large Magellanic Cloud'], [5.89, 'Andromeda Galaxy'], [7.22, 'Virgo Cluster'],
  [8.0, 'Coma Cluster'], [10.16, 'Edge of the visible universe'],
];
const rail = $('rail');
rail.innerHTML = `<div class="axis"></div>
  ${TICKS.map(([v, t]) => `<span class="tick" style="top:${railY(v)}">${t}</span>`).join('')}
  ${PLACES.map(([v, t]) => `<span class="place" style="top:${railY(v)}">${t}</span>`).join('')}
  ${METHODS.map(([id, name, lo, hi], i) => `<button class="method" type="button" data-id="${id}" title="${name}" aria-label="Go to ${name}"
     style="left:${84 + i * 8}px; top:${railY(hi)}; bottom:calc(100% - ${railY(lo)})"></button>`).join('')}
  <div class="mark" id="mark" hidden></div>`;
rail.addEventListener('click', (e) => {
  const b = e.target.closest('.method');
  if (b) $(b.dataset.id).scrollIntoView({ block: 'start' });
});

const scroller = $('scroll');
let active = null;
function findActive() {
  const probe = innerHeight * 0.45;
  let best = null;
  for (const f of figures) if (f.section.getBoundingClientRect().top < probe) best = f;
  if (best !== active) {
    active = best;
    for (const b of rail.querySelectorAll('.method')) {
      if (active && b.dataset.id === active.section.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
  }
}
scroller.addEventListener('scroll', findActive, { passive: true });

for (const f of figures) {
  new IntersectionObserver(([e]) => { f.visible = e.isIntersecting; }, { root: scroller, rootMargin: '100px' }).observe(f.canvas);
}

// ---------- the sky behind ----------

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

const mark = $('mark');
const t0 = performance.now();
function frame() {
  const time = (performance.now() - t0) / 1000;
  // The sky drifts slowly, and tilts as you climb.
  const depth = scroller.scrollTop / Math.max(1, scroller.scrollHeight - innerHeight);
  camera.rotation.set(0.25 - depth * 0.9, (still ? 0 : time * 0.004) + 0.6, 0, 'YXZ');
  background.update(time, renderer.getPixelRatio(), still);
  renderer.render(scene, camera);

  for (const f of figures) if (f.visible) f.paint(time);
  const pc = active ? active.dist() : 0;
  mark.hidden = !(pc > 0);
  if (pc > 0) mark.style.top = railY(Math.log10(pc));
  requestAnimationFrame(frame);
}
findActive();
frame();
