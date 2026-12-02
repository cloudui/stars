// Shared by the three views of the compare page: formatting, the panels, and
// how a star is drawn on the 2D stage.

import { blackbody, surfaceGain } from '../scene/star.js';

export const $ = (id) => document.getElementById(id);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const nf = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const sig = (n, s = 2) => Number(n.toPrecision(s));
const num = (n, s = 2) => sig(n, s).toLocaleString('en-US', { maximumFractionDigits: 6 });

export const BONE = '#efe8d8', DIM = '#a9b0c4', FAINT = '#6f7893', GOLD = '#ffc65c';
export const font = (px, weight = 400) => `${weight} ${px}px "Instrument Sans Variable", system-ui, sans-serif`;

export const LY_KM = 9.4607e12;
export const AU_KM = 1.495979e8;
export const AU_LY = AU_KM / LY_KM;
export const PC_LY = 3.2616;

export function fmtKm(km) {
  if (km >= 1e9) return `${num(km / 1e9)} billion km`;
  if (km >= 1e6) return `${num(km / 1e6, 3)} million km`;
  return `${num(km, 3)} km`;
}
/** A length of time given in billions of years. */
export function fmtYears(gyr, s = 2) {
  if (gyr >= 1000) return `${num(gyr / 1000, s)} trillion years`;
  if (gyr >= 1) return `${num(gyr, s)} billion years`;
  if (gyr >= 0.001) return `${num(gyr * 1000, s)} million years`;
  return `${num(gyr * 1e9, s)} years`;
}
/** How many times something, for ratios from tiny to huge. */
export function fmtRatio(x) {
  if (x >= 1e15) return `${num(x / 1e15)} quadrillion`;
  if (x >= 1e12) return `${num(x / 1e12)} trillion`;
  if (x >= 1e9) return `${num(x / 1e9)} billion`;
  if (x >= 1e6) return `${num(x / 1e6)} million`;
  if (x >= 100 || x < 2) return num(x, 3);
  return num(x, 2);
}
/** "12× the Sun" or "1/120 of the Sun". */
export function versus(x, thing) {
  if (x > 0.995 && x < 1.005) return `the same as ${thing}`;
  return x >= 1 ? `${fmtRatio(x)}× ${thing}` : `1/${fmtRatio(1 / x)} of ${thing}`;
}
export function fmtTemp(T) {
  if (T >= 1e6) return `${num(T / 1e6)} million K`;
  return `${nf(sig(T, T >= 1e4 ? 2 : 3))} K`;
}
export function fmtDist(ly) {
  if (ly < 0.01) {
    const au = ly / AU_LY;
    return au < 1.02 ? '1 AU, where the Sun is' : `${num(au)} AU`;
  }
  return `${num(ly, ly < 100 ? 3 : 2)} light-years`;
}
export const fmtMag = (m) => `${m < -0.05 ? '−' : '+'}${Math.abs(m).toFixed(1)}`;

/** Fill the left column. vitals is a list of [label, value]. */
export function put({ title, sub, text, vitals, honest }) {
  if (title != null) $('title').textContent = title;
  if (sub != null) $('sub').textContent = sub;
  if (text != null) $('text').innerHTML = text;
  if (vitals) $('vitals').innerHTML = vitals.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  if (honest != null) $('honest').textContent = honest;
}
/** Fill the fixed parts of the right panel. */
export function putPanel({ title, hint, know }) {
  $('panelTitle').textContent = title;
  $('panelHint').textContent = hint;
  $('know').innerHTML = know.map((k) => `<li>${k}</li>`).join('');
}

// Phases in which a star is a remnant: its life as a star is over.
const REMNANT = new Set(['wd', 'xtal', 'remnant', 'ns', 'bh', 'young', 'psr', 'old']);
export const isRemnant = (s) => REMNANT.has(s.phaseId);
/** The age (billion years) at which a star becomes a remnant. */
export const deathAge = (st) => st.keyframes.find((k) => REMNANT.has(k.phase)).age;

/** A star's state at an age in billions of years. Past the end of its data it stays as it ended. */
export function stateAtAge(st, age) {
  const K = st.keyframes;
  if (age >= K[K.length - 1].age) return st.stateAt(1);
  let i = 0;
  while (i < K.length - 2 && age >= K[i + 1].age) i++;
  const a = K[i], b = K[i + 1];
  // Just short of the next keyframe, so the star keeps this phase's name until it is reached.
  return st.stateAt(Math.min(lerp(a.u, b.u, (age - a.age) / (b.age - a.age)), b.u - 1e-6));
}

/** Surface color for the stage, 0..255. Cooler stars are dimmer, the hottest wash toward white. */
export function starRgb(T) {
  const c = blackbody(T), gain = surfaceGain(T);
  const k = Math.min(1, 0.42 + 0.58 * gain), white = clamp((gain - 1) * 0.35, 0, 0.5);
  return c.map((v) => 255 * (v * k * (1 - white) + white));
}
export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/** A star's disk with a sharp edge, darker toward the limb, and a halo that grows with temperature. */
export function drawStar(g, x, y, r, T, alpha = 1) {
  const c = starRgb(T), gain = surfaceGain(T);
  // The halo is a fixed-width fringe, so a star far wider than the window does not fog the whole view.
  const halo = r + clamp(r * 0.6, 4, 70) * (0.6 + 0.4 * gain);
  let gr = g.createRadialGradient(x, y, r * 0.96, x, y, halo);
  gr.addColorStop(0, rgba(c, 0.3 * Math.min(gain, 1.6) * alpha)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, halo, 0, 7); g.fill();
  gr = g.createRadialGradient(x, y, 0, x, y, r);
  const hot = c.map((v) => v + (255 - v) * 0.3);
  gr.addColorStop(0, rgba(hot, alpha)); gr.addColorStop(0.65, rgba(c, alpha)); gr.addColorStop(1, rgba(c.map((v) => v * 0.7), alpha));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
/** A black hole: a dark disk with a thin warm ring. */
export function drawHole(g, x, y, r) {
  g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,171,92,.9)'; g.lineWidth = 1.2; g.stroke();
}
/** Text with a dark shadow, so it reads over a bright disk. */
export function label(g, text, x, y, color = BONE, f = font(12.5), align = 'center') {
  g.font = f; g.textAlign = align;
  g.shadowColor = 'rgba(3,4,10,.95)'; g.shadowBlur = 5;
  g.fillStyle = color;
  g.fillText(text, x, y); g.fillText(text, x, y);
  g.shadowBlur = 0;
}
