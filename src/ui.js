import {
  stateAt, NOW_U, NOW_AGE, MS_END_AGE, RGB_START_AGE, TIMELINE_GROUPS, R_SUN_KM,
} from './data/sun.js';
import { rampCss, blackbodyCss, FUEL_COLORS } from './scene/star.js';

const $ = (id) => document.getElementById(id);
const nf = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sig = (n, s = 3) => Number(n.toPrecision(s));

export function fmtTemp(T) {
  if (T >= 1e6) return `${sig(T / 1e6, 3)} million K`;
  if (T >= 1e4) return `${nf(sig(T, 2))} K`;
  return `${nf(sig(T, 4))} K`;
}
function fmtDuration(gyr) {
  if (gyr >= 1) return `${nf(gyr, 1)} billion years`;
  if (gyr >= 0.001) return `${nf(sig(gyr * 1000, 2))} million years`;
  return `${nf(sig(gyr * 1e9, 2))} years`;
}
function fmtTimes(x) {
  if (x >= 100) return `${nf(sig(x, 3))}×`;
  if (x >= 10) return `${nf(x, 1)}×`;
  if (x >= 0.1) return `${nf(x, 2)}×`;
  return `${sig(x, 2)}×`;
}
export function fmtRadius(r) {
  const km = r * R_SUN_KM;
  const rs = r >= 10 ? nf(sig(r, 3)) : String(sig(r, 2));
  return `${rs} R☉ (${nf(sig(km, 2))} km)`;
}
function fmtPct(f) {
  const p = f * 100;
  if (p >= 10) return `${nf(p, 0)}%`;
  if (p >= 1) return `${nf(p, 1)}%`;
  return `${nf(p, 2)}%`;
}

export function createUI({ onScrub, onCut, onSelect, onPlay }) {
  const scrub = $('scrub'), cut = $('cut'), play = $('play');
  let listKey = '', detailKey = '';

  // Timeline groups.
  $('track').innerHTML = TIMELINE_GROUPS.map(([label, a, b]) =>
    `<div class="seg" style="flex:${b - a} 0 0"><span>${label}</span></div>`).join('')
    + `<i class="nowTick" style="left:${NOW_U * 100}%"></i>`;

  scrub.addEventListener('input', () => onScrub(scrub.value / 1000));
  cut.addEventListener('input', () => onCut(Number(cut.value)));
  play.addEventListener('click', () => onPlay());
  $('today').addEventListener('click', () => onScrub(NOW_U));

  // HR diagram: the whole track once, then a moving dot.
  const hx = (T) => 14 + ((5.15 - Math.log10(T)) / (5.15 - 3.35)) * 212;
  const hy = (L) => 140 - ((Math.log10(L) + 2.2) / 6.2) * 130;
  let d = '';
  for (let i = 0; i <= 300; i++) {
    const s = stateAt(i / 300);
    d += `${i ? 'L' : 'M'}${hx(s.Teff).toFixed(1)},${hy(s.L).toFixed(1)}`;
  }
  $('hr').innerHTML = `
    <path class="axis" d="M14,6V140H228"/>
    <path class="ms" d="M${hx(30000)},${hy(2e4)}L${hx(10000)},${hy(50)}L${hx(5772)},${hy(1)}L${hx(3500)},${hy(0.02)}"/>
    <path class="track" d="${d}"/>
    <circle id="hrDot" r="4.5"/>`;
  const hrDot = $('hrDot');

  $('layerList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-slot]');
    if (b) onSelect(b.dataset.slot);
  });
  $('detail').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-go]');
    if (b) onSelect(b.dataset.go || null);
  });

  function countdown(s) {
    const rows = [];
    const row = (age, before, after) => {
      const dt = age - s.age;
      rows.push(dt > 0
        ? `<p>${before} <strong>${fmtDuration(dt)}</strong></p>`
        : `<p>${after} <strong>${fmtDuration(-dt)} ago</strong></p>`);
    };
    row(MS_END_AGE, 'Core hydrogen runs out in', 'Core hydrogen ran out');
    row(RGB_START_AGE, 'Becomes a red giant in', 'Became a red giant');
    return rows.join('');
  }

  function render(s, selected) {
    scrub.value = Math.round(s.u * 1000);
    $('ageBubble').textContent = `${nf(s.age, 2)} billion years`;
    $('ageBubble').style.left = `${s.u * 100}%`;
    $('ageBubble').dataset.edge = s.u < 0.08 ? 'l' : s.u > 0.92 ? 'r' : '';

    $('phase').textContent = s.phase.name + (Math.abs(s.age - NOW_AGE) < 0.02 ? ', today' : '');
    $('blurb').textContent = s.phase.blurb;
    $('vAge').textContent = `${nf(s.age, 2)} billion years`;
    $('vL').textContent = `${fmtTimes(s.L)} today`;
    $('vR').textContent = `${fmtTimes(s.R)} today`;
    $('vT').innerHTML = `<i class="chip" style="background:${blackbodyCss(s.Teff)}"></i>${fmtTemp(s.Teff)}`;
    $('vTc').textContent = fmtTemp(s.Tc);
    $('vM').textContent = `${nf(s.M * 100, s.M > 0.99 ? 1 : 0)}% of today`;
    $('countdown').innerHTML = countdown(s);
    hrDot.setAttribute('cx', hx(s.Teff));
    hrDot.setAttribute('cy', hy(s.L));
    hrDot.style.fill = blackbodyCss(s.Teff);
    $('scaleNote').hidden = !s.notToScale;

    // Layer list, outermost first, the order you would dissect it in.
    const layers = [...s.layers].reverse();
    const key = s.phase.set + layers.map((l) => l.slot).join() + selected;
    if (key !== listKey) {
      listKey = key;
      $('layerList').innerHTML = layers.map((l) => `
        <li><button type="button" data-slot="${l.slot}" aria-pressed="${l.slot === selected}">
          <i class="swatch" data-sw="${l.slot}"></i>
          <span class="nm">${l.info.name}${l.info.fuel ? `<i class="dot" style="background:${FUEL_COLORS[l.info.fuel]}"></i>` : ''}</span>
          <span class="tm" data-tm="${l.slot}"></span>
        </button></li>`).join('');
    }
    const top = s.layers[s.layers.length - 1];
    for (const l of layers) {
      const outer = l === top ? blackbodyCss(l.tOut) : rampCss(l.tOut);
      document.querySelector(`[data-sw="${l.slot}"]`).style.background =
        `linear-gradient(90deg, ${rampCss(l.tIn)}, ${rampCss(Math.sqrt(l.tIn * l.tOut))}, ${outer})`;
      document.querySelector(`[data-tm="${l.slot}"]`).textContent = fmtTemp(l === top ? l.tOut : l.tIn);
    }

    // Detail for the selected layer.
    const idx = layers.findIndex((l) => l.slot === selected);
    const L = layers[idx];
    const dKey = L ? s.phase.set + L.slot + layers.length : '';
    if (dKey !== detailKey) {
      detailKey = dKey;
      $('detail').innerHTML = L ? `
        <header>
          <h3>${L.info.name}</h3>
          <button type="button" class="x" data-go="" aria-label="Close layer details">Close</button>
        </header>
        <p class="txt">${L.info.text}</p>
        <dl class="facts">
          <div><dt>Temperature</dt><dd id="dT"></dd></div>
          <div><dt>Reaches from</dt><dd id="dR"></dd></div>
          <div><dt>Energy moves by</dt><dd>${L.info.transport}</dd></div>
          ${L.info.fuel ? `<div><dt>Fusing</dt><dd><i class="dot" style="background:${FUEL_COLORS[L.info.fuel]}"></i>${L.info.fuel === 'H' ? 'Hydrogen into helium' : 'Helium into carbon and oxygen'}</dd></div>` : ''}
        </dl>
        <h4>Made of, by mass</h4>
        <div id="comp"></div>
        ${L.info.compNote ? `<p class="note">${L.info.compNote}</p>` : ''}
        <nav>
          <button type="button" data-go="${layers[idx - 1]?.slot ?? ''}" ${idx === 0 ? 'disabled' : ''}>Outward</button>
          <button type="button" data-go="${layers[idx + 1]?.slot ?? ''}" ${idx === layers.length - 1 ? 'disabled' : ''}>Deeper</button>
        </nav>` : '';
    }
    $('hint').hidden = !!L;
    if (L) {
      $('dT').textContent = `${fmtTemp(L.tIn)} inside, ${fmtTemp(L.tOut)} at its outer edge`;
      $('dR').textContent = L.rIn < 1e-4
        ? `the centre out to ${fmtRadius(L.rOut)}`
        : `${fmtRadius(L.rIn)} to ${fmtRadius(L.rOut)}`;
      const comp = L.info.comp(s).filter(([, f]) => f > 0.00005);
      const max = Math.max(...comp.map(([, f]) => f));
      $('comp').innerHTML = comp.map(([el, f]) => `
        <div class="bar"><span>${el}</span><b><i style="width:${Math.max(1.5, (f / max) * 100)}%"></i></b><em>${fmtPct(f)}</em></div>`).join('');
    }
  }

  return {
    render,
    setPlaying(on) {
      play.textContent = on ? 'Pause' : 'Play';
      play.setAttribute('aria-pressed', on);
    },
    tip(text, x, y) {
      const t = $('tip');
      t.hidden = !text;
      if (!text) return;
      t.innerHTML = text;
      t.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
    },
  };
}
