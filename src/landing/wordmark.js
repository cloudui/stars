// The landing page's wordmark: "Cosmodex" in Righteous, with the o drawn as a black hole like M87*:
// a glowing ring brighter on one side, gas spiraling in, and a one-sided jet whose knots drift outward.
// On the first visit of a session it opens with a star collapsing into the hole, and the flash lights the page.
// Click the wordmark to see that again; hover to speed the gas up. The design pages are scripts/wordmarks.html.
import '@fontsource/righteous';

const NS = 'http://www.w3.org/2000/svg';
const FONT = '400 400px Righteous';
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x) => Math.pow(clamp01(x), 3);
const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
const COOL = [150, 52, 32], HOT = [255, 226, 176];

// The o's outline box, advance width and stroke, measured from the font so the hole sits exactly where the o would.
function measureO() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 600;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.font = FONT;
  const m = cx.measureText('o');
  const L = -m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight, A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent;
  cx.fillStyle = '#fff'; cx.fillText('o', 100, 450);
  const row = cx.getImageData(0, Math.round(450 - (A - D) / 2), 600, 1).data;
  let a = -1, b = -1;
  for (let x = 0; x < 600; x++) { const on = row[x * 4 + 3] > 128; if (on && a < 0) a = x; if (a >= 0 && !on) { b = x; break; } }
  const w = R - L;
  return { adv: m.width / 400, left: L / 400, w: w / 400, h: (A + D) / 400, desc: D / 400, t: Math.min(26, ((b - a) / w) * 75) };
}

// Drawn in a box from -50 to 50 (the o's outline). Things spill outside it on purpose.
function holeSvg(t) {
  const knot = (p) => `cy="${-(14 + p * 112)}" rx="${3 + 3 * p}" ry="${5 + 4 * p}"`;
  return `<defs>
    <linearGradient id="wm-ring" x1="0" y1="-50" x2="0" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a2410"/><stop offset=".55" stop-color="#e8762e"/><stop offset="1" stop-color="#ffe0a0"/></linearGradient>
    <linearGradient id="wm-jet" x1="0" y1="0" x2="0" y2="-130" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#b8c8ff"/><stop offset=".75" stop-color="#7b6cff" stop-opacity=".6"/><stop offset="1" stop-color="#6a5cff" stop-opacity="0"/></linearGradient>
    <radialGradient id="wm-star"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e8f0ff"/><stop offset=".85" stop-color="#b9cfff"/><stop offset="1" stop-color="#8fb0ff"/></radialGradient>
    <radialGradient id="wm-halo"><stop offset=".5" stop-color="#cfe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient>
    <filter id="wm-b" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="${t * 0.3}"/></filter>
    <filter id="wm-s" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
  <g class="hole">
    <circle r="${50 - t / 2}" fill="none" stroke="url(#wm-ring)" stroke-width="${t * 1.3}" filter="url(#wm-b)" opacity=".85"/>
    <circle r="${50 - t / 2}" fill="none" stroke="url(#wm-ring)" stroke-width="${t * 0.8}"/>
    <g class="gas"></g>
    <circle r="${50 - t * 0.95}" fill="#000"/>
  </g>
  <g transform="rotate(32)"><g class="jet">
    <path d="M-3,-8L-12,-130L12,-130L3,-8Z" fill="url(#wm-jet)" filter="url(#wm-s)" opacity=".8"/>
    <path d="M-1.6,-6L-6,-128L6,-128L1.6,-6Z" fill="url(#wm-jet)"/>
    ${[0.12, 0.43, 0.64, 0.86].map((p) => `<ellipse class="knot" data-p0="${p}" ${knot(p)} fill="#dfe6ff"/>`).join('')}
  </g></g>
  <circle class="core" r="5" fill="#fff" opacity=".9" filter="url(#wm-s)"/>
  <g class="star"><circle class="starHalo" r="90" fill="url(#wm-halo)"/><circle class="starDisk" r="50" fill="url(#wm-star)"/></g>
  <circle class="shock" r="0" fill="none" stroke="#ffe9c4"/>`;
}

export async function mountWordmark(h1, { still, ready }) {
  // Without the font there is no wordmark to open with, so show the page at once.
  try { if (!(await document.fonts.load('400 100px Righteous', 'Cosmodex')).length) throw 0; } catch {
    document.documentElement.classList.remove('intro');
    h1.querySelector('.wmO')?.classList.remove('wmO');   // no hole to draw, so show the plain o
    return;
  }
  // The flash's layer exists from the start, too faint to see, so its blending is ready before the flash (see main.js).
  const flash = document.createElement('div');
  flash.className = 'wmFlash';
  flash.style.opacity = '0.004';
  document.body.appendChild(flash);
  await ready;   // the sky's costly first frame, the page settling and the text's fonts (see main.js)
  const o = measureO();
  h1.setAttribute('aria-label', 'Cosmodex');
  h1.innerHTML = `<span aria-hidden="true">C<span class="wmSlot" style="width:${o.adv}em"><svg viewBox="-50 -50 100 100" preserveAspectRatio="none"
    style="left:${o.left}em;bottom:${-o.desc}em;width:${o.w}em;height:${o.h}em">${holeSvg(o.t)}</svg></span>smodex</span>`;
  const svg = h1.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const hole = q('.hole'), jet = q('.jet'), core = q('.core'), star = q('.star'), shock = q('.shock');
  const halo = q('.starHalo'), disk = q('.starDisk');
  const knots = [...svg.querySelectorAll('.knot')];

  // Gas on an inward spiral: it orbits faster and heats up as it falls, and vanishes behind the shadow.
  const inner = 50 - o.t * 0.95, outer = 80;
  const parts = Array.from({ length: 30 }, () => {
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('fill', 'none'); el.setAttribute('stroke-linecap', 'round');
    q('.gas').appendChild(el);
    return { el, r: inner + Math.random() * (outer - inner), th: Math.random() * Math.PI * 2 };
  });

  let speed = 1, time = 0;
  function step(dt) {
    speed += ((h1.matches(':hover') ? 4 : 1) - speed) * Math.min(1, dt * 3);
    const sdt = dt * speed;
    time += sdt;
    for (const g of parts) {
      const w = 0.5 * Math.pow(g.r / 50, -1.5);
      g.th += w * sdt;
      g.r -= 5 * (50 / g.r) * sdt;
      if (g.r < inner) { g.r = outer - Math.random() * 8; g.th = Math.random() * Math.PI * 2; }
      const f = clamp01((outer - g.r) / (outer - inner));
      const lit = Math.min(1, (outer - g.r) / 10) * (0.55 + 0.45 * Math.sin(g.th));  // brighter on the ring's bright side
      const a0 = g.th - Math.min(1.1, w * 0.6), r = g.r.toFixed(2);
      g.el.setAttribute('d', `M${(g.r * Math.cos(a0)).toFixed(2)},${(g.r * Math.sin(a0)).toFixed(2)}A${r},${r} 0 0 1 ${(g.r * Math.cos(g.th)).toFixed(2)},${(g.r * Math.sin(g.th)).toFixed(2)}`);
      g.el.setAttribute('stroke', `rgb(${mix(COOL, HOT, f)})`);
      g.el.setAttribute('stroke-width', (2 + 1.8 * f).toFixed(2));
      g.el.setAttribute('stroke-opacity', ((0.2 + 0.7 * f) * lit).toFixed(3));
    }
    for (const k of knots) {
      const p = (+k.dataset.p0 + time * 0.045) % 1;
      k.setAttribute('cy', -(14 + p * 112)); k.setAttribute('rx', 3 + 3 * p); k.setAttribute('ry', 5 + 4 * p);
      k.setAttribute('opacity', (0.9 * Math.pow(Math.sin(Math.PI * p), 0.7) * (1 - 0.4 * p)).toFixed(3));
    }
  }

  // ---------- the opening: a star collapses, flashes, and leaves the hole ----------
  let introStart = null;     // when the opening began (ms), or null when it is not playing

  // Times in seconds. The page starts dark (the `intro` class on <html>, set by a script in index.html's head
  // so it is dark from the first paint); the star fades in, swells, falls in on itself, and its flash lights the page.
  const BOOM = 1.15, END = 2.8;
  const root = document.documentElement;
  let revealed = true;
  function reveal() { if (!revealed) { revealed = true; root.classList.remove('intro'); } }

  function pose(s) {
    // 0 to 0.3 s the star fades in out of the dark; it swells until 0.9 s, then collapses by BOOM.
    const swell = 1 + 0.07 * easeOut(s / 0.9);
    const fall = 1 - easeIn((s - 0.9) / (BOOM - 0.9));
    star.setAttribute('opacity', s < BOOM ? clamp01(s / 0.3).toFixed(3) : 0);
    disk.setAttribute('r', (50 * swell * fall).toFixed(2));
    halo.setAttribute('r', (90 * swell * (0.3 + 0.7 * fall)).toFixed(2));
    halo.setAttribute('opacity', (0.7 + 0.3 * (1 - fall)).toFixed(3));
    // BOOM: a shell races out, the flash washes over the page and the page comes up out of the dark.
    if (s >= BOOM) reveal();
    const k = (s - BOOM) / 1.1;
    shock.setAttribute('opacity', k > 0 && k < 1 ? (0.8 * (1 - k)).toFixed(3) : 0);
    shock.setAttribute('r', (8 + 300 * easeOut(k)).toFixed(1));
    shock.setAttribute('stroke-width', (10 * (1 - k) + 1).toFixed(2));
    const fl = s < BOOM ? 0 : s < BOOM + 0.1 ? (s - BOOM) / 0.1 : Math.pow(1 - clamp01((s - BOOM - 0.1) / 1.5), 2);
    flash.style.opacity = s < END ? Math.max(0.004, fl).toFixed(3) : 0;   // kept faintly on while playing, off after
    // The hole and its ring settle in just after; the jet launches a moment later.
    const h = easeOut((s - BOOM - 0.05) / 0.7);
    hole.setAttribute('opacity', h.toFixed(3));
    hole.setAttribute('transform', `scale(${(0.55 + 0.45 * h).toFixed(3)})`);
    core.setAttribute('opacity', (0.9 * h).toFixed(3));
    jet.setAttribute('transform', `scale(1,${easeOut((s - BOOM - 0.45) / 0.7).toFixed(3)})`);
  }
  function play() {
    const r = svg.getBoundingClientRect();
    flash.style.setProperty('--x', `${r.left + r.width / 2}px`);
    flash.style.setProperty('--y', `${r.top + r.height / 2}px`);
    root.classList.add('intro');
    revealed = false;
    introStart = performance.now();
    pose(0);
  }
  // Any click, key, scroll or touch skips to the finished page.
  let skippedAt = 0;
  function skip() {
    if (introStart == null) return;
    introStart = null; skippedAt = performance.now();
    pose(END); reveal();
  }
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, skip, { passive: true });

  if (still) { root.classList.remove('intro'); step(0); pose(END); return; }
  try { sessionStorage.setItem('cosmodex-intro', '1'); } catch {}
  if (root.classList.contains('intro')) play(); else pose(END);
  // Clicking the wordmark plays it again (but not the click that just skipped it).
  h1.addEventListener('click', () => { if (introStart == null && performance.now() - skippedAt > 400) play(); });

  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    // The opening runs on the clock, not frame by frame, so a slow device skips frames rather than playing in slow motion.
    if (introStart != null) { const s = (now - introStart) / 1000; pose(Math.min(s, END)); if (s >= END) introStart = null; }
    step(dt);
    requestAnimationFrame(frame);
  });
}
