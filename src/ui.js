import { R_SUN_KM, FUELS } from './data/model.js';
import { thumbHtml } from './photo.js';
import { rampCss, layerCss, blackbodyCss } from './scene/star.js';

const $ = (id) => document.getElementById(id);
const nf = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sig = (n, s = 3) => Number(n.toPrecision(s));

export function fmtTemp(T) {
  if (T >= 1e9) return `${sig(T / 1e9, 2)} billion K`;
  if (T >= 1e6) return `${sig(T / 1e6, 3)} million K`;
  if (T >= 1e4) return `${nf(sig(T, 2))} K`;
  return `${nf(sig(T, 4))} K`;
}
// Durations and ages are in billions of years.
function fmtDuration(gyr) {
  if (gyr >= 1000) return `${nf(gyr / 1000, 1)} trillion years`;
  if (gyr >= 1) return `${nf(gyr, 1)} billion years`;
  if (gyr >= 0.001) return `${nf(sig(gyr * 1000, 2))} million years`;
  const yr = gyr * 1e9;
  if (yr >= 1.5) return `${nf(sig(yr, 2))} years`;
  const days = yr * 365;
  if (days >= 1.5) return `${nf(sig(days, 2))} days`;
  const hours = days * 24;
  if (hours >= 1.5) return `${nf(sig(hours, 2))} hours`;
  return 'under an hour';
}
function fmtAge(gyr) {
  if (gyr < 1e-7) return 'Newly formed';
  if (gyr >= 1000) return `${nf(gyr / 1000, 2)} trillion years`;
  if (gyr >= 1) return `${nf(gyr, 2)} billion years`;
  if (gyr >= 0.001) return `${nf(gyr * 1000, gyr >= 0.1 ? 0 : 2)} million years`;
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
const dot = (fuel) => `<i class="dot" style="background:${FUELS[fuel].color};color:${FUELS[fuel].color}"></i>`;

// --- Hertzsprung–Russell diagram -------------------------------------------
const HR = { x0: 40, x1: 292, y0: 8, y1: 190, tMax: 4.7, tMin: 3.35, lMin: -5.4, lMax: 6.4 };
const hx = (T) => {
  const f = (HR.tMax - Math.log10(T)) / (HR.tMax - HR.tMin);
  return HR.x0 + Math.min(1, Math.max(0, f)) * (HR.x1 - HR.x0);
};
const hy = (L) => {
  const f = (Math.log10(L) - HR.lMin) / (HR.lMax - HR.lMin);
  return HR.y1 - Math.min(1, Math.max(0, f)) * (HR.y1 - HR.y0);
};
const pathOf = (pts) => pts.map(([T, L], i) => `${i ? 'L' : 'M'}${hx(T).toFixed(1)},${hy(L).toFixed(1)}`).join('');

function hrFrame(stars) {
  const band = (pts, cls) => `<path class="${cls}" d="${pathOf(pts)}"/>`;
  const label = (T, L, text, rot = 0) =>
    `<text class="region" x="${hx(T)}" y="${hy(L)}" transform="rotate(${rot} ${hx(T)} ${hy(L)})">${text}</text>`;
  const temps = [[30000, '30,000'], [10000, '10,000'], [5000, '5,000'], [3000, '3,000 K']];
  const lums = [[1e-4, '0.0001'], [0.01, '0.01'], [1, '1'], [100, '100'], [1e4, '10,000'], [1e6, '1 million']];
  const stops = [50000, 30000, 15000, 10000, 7500, 6000, 5000, 4000, 3000, 2240];
  const midY = (HR.y0 + HR.y1) / 2;
  return `
    <defs><linearGradient id="spec" x1="0" x2="1">${stops.map((T) =>
      `<stop offset="${((hx(T) - HR.x0) / (HR.x1 - HR.x0)).toFixed(3)}" stop-color="${blackbodyCss(T)}"/>`).join('')}
    </linearGradient></defs>
    <rect class="plot" x="${HR.x0}" y="${HR.y0}" width="${HR.x1 - HR.x0}" height="${HR.y1 - HR.y0}"/>
    ${lums.map(([L, t]) => `<path class="grid" d="M${HR.x0},${hy(L)}H${HR.x1}"/><text class="tick" x="${HR.x0 - 4}" y="${hy(L) + 3}" text-anchor="end">${t}</text>`).join('')}
    ${temps.map(([T, t]) => `<path class="grid" d="M${hx(T)},${HR.y0}V${HR.y1}"/><text class="tick" x="${hx(T)}" y="${HR.y1 + 19}" text-anchor="middle">${t}</text>`).join('')}
    <rect x="${HR.x0}" y="${HR.y1 + 2}" width="${HR.x1 - HR.x0}" height="5" fill="url(#spec)"/>
    <text class="axis" x="${HR.x0}" y="${HR.y1 + 33}">← hotter surface</text>
    <text class="axis" x="${HR.x1}" y="${HR.y1 + 33}" text-anchor="end">cooler →</text>
    <text class="axis" x="-2" y="${midY}" text-anchor="middle" transform="rotate(-90 -2 ${midY})">brightness, Sun = 1</text>
    ${band([[45000, 4e5], [30000, 4e4], [20000, 3000], [10000, 40], [7500, 7], [5772, 1], [4500, 0.18], [3600, 0.02], [2800, 0.0007]], 'ms')}
    ${band([[5200, 40], [4500, 150], [3800, 900], [3300, 4000]], 'zone')}
    ${band([[30000, 0.3], [15000, 0.012], [8000, 0.0008], [5000, 0.00009]], 'zone')}
    ${band([[20000, 2e5], [8000, 1.6e5], [3600, 1.2e5]], 'zone thin')}
    ${label(16500, 500, 'main sequence', 37)}
    ${label(5300, 3000, 'giants')}
    ${label(22000, 1.3e6, 'supergiants')}
    ${label(34000, 0.001, 'white dwarfs', 30)}
    <path id="hrFuture" class="future"/>
    <path id="hrPast" class="past"/>
    ${stars.map((st) => {
      const { Teff, L } = st.today;
      const left = hx(Teff) > 200;
      return `<g class="star" data-star="${st.id}" tabindex="0" role="button" aria-label="Go to ${st.name}">
        <circle class="hit" cx="${hx(Teff)}" cy="${hy(L)}" r="11"/>
        <circle cx="${hx(Teff)}" cy="${hy(L)}" r="3.2" fill="${blackbodyCss(Teff)}"/>
        <text x="${hx(Teff) + (left ? -7 : 7)}" y="${hy(L) + 3.5}" text-anchor="${left ? 'end' : 'start'}">${st.short.replace(/^the /, '')}</text>
      </g>`;
    }).join('')}
    <circle id="hrRing" r="7.5" class="ring"/>
    <circle id="hrDot" r="4.5" class="now"/>`;
}

export function createUI({ stars, groups, onStar, onScrub, onCut, onSelect, onPlay }) {
  const scrub = $('scrub'), cut = $('cut'), play = $('play');
  let listKey = '', detailKey = '';

  // The star picker: one button showing the current star, and a menu grouped by stage of life.
  const chip = (st) => `<i class="chip" style="background:${st.today.hole ? '#000' : blackbodyCss(st.today.Teff)}"></i>`;
  const nav = $('starNav'), menu = $('starMenu');
  $('starBtn').title = `Choose one of the ${stars.length} stars`;
  $('starAll').textContent = `All ${stars.length} stars`;
  menu.innerHTML = groups.map((g) => `
    <section><h4>${g}</h4>${stars.filter((st) => st.group === g).map((st) => `
      <button type="button" data-star="${st.id}">
        <strong>${chip(st)}${st.name}</strong>
        <span>${st.kind} · ${st.born} at birth</span>
      </button>`).join('')}
    </section>`).join('');
  const order = groups.flatMap((g) => stars.filter((st) => st.group === g));
  let current = stars[0];
  const openMenu = (open) => {
    // The menu opens just under the name, wherever the name is.
    if (open) {
      const top = $('starBtn').getBoundingClientRect().bottom + 10;
      menu.style.top = `${top}px`;
      menu.style.maxHeight = `${innerHeight - top - 14}px`;
    }
    menu.hidden = !open;
    $('starBtn').setAttribute('aria-expanded', String(open));
    $('starAll').setAttribute('aria-expanded', String(open));
  };
  $('starBtn').addEventListener('click', () => openMenu(menu.hidden));
  $('starAll').addEventListener('click', () => openMenu(menu.hidden));
  const step = (d) => onStar(order[(order.indexOf(current) + d + order.length) % order.length].id);
  $('starPrev').addEventListener('click', () => step(-1));
  $('starNext').addEventListener('click', () => step(1));
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-star]');
    if (b) { openMenu(false); onStar(b.dataset.star); }
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') openMenu(false); });
  addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !nav.contains(e.target)) openMenu(false); });

  $('hr').innerHTML = hrFrame(stars);
  const pickStar = (e) => {
    const g = e.target.closest('g[data-star]');
    if (g && (e.type === 'click' || e.key === 'Enter' || e.key === ' ')) onStar(g.dataset.star);
  };
  $('hr').addEventListener('click', pickStar);
  $('hr').addEventListener('keydown', pickStar);

  scrub.addEventListener('input', () => onScrub(scrub.value / 1000));
  cut.addEventListener('input', () => onCut(Number(cut.value)));
  play.addEventListener('click', () => onPlay());
  $('today').addEventListener('click', () => onScrub(null));

  $('layerList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-slot]');
    if (b) onSelect(b.dataset.slot);
  });
  $('detail').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-go]');
    if (b) onSelect(b.dataset.go || null);
  });

  // The notes card: one note at a time, stepped with the arrows. The panel above it leaves room for it.
  let notes = [], noteAt = 0;
  function showNote(i) {
    noteAt = (i + notes.length) % notes.length;
    $('notes').querySelectorAll(':scope > div').forEach((d, j) => d.setAttribute('aria-hidden', String(j !== noteAt)));
    $('noteCount').textContent = `${noteAt + 1} of ${notes.length}`;
  }
  $('notePrev').addEventListener('click', () => showNote(noteAt - 1));
  $('noteNext').addEventListener('click', () => showNote(noteAt + 1));
  new ResizeObserver(() => {
    const card = $('notable');
    const h = card.offsetHeight && getComputedStyle(card).position === 'fixed' ? card.offsetHeight + 12 : 0;
    document.documentElement.style.setProperty('--noteH', `${h}px`);
  }).observe($('notable'));

  /** Rebuild the parts that only change when the star changes. */
  function setStar(st) {
    notes = st.notable || [];
    $('notable').hidden = !notes.length;
    $('notes').innerHTML = notes.map(([title, text, photo]) => `<div>${photo ? thumbHtml(photo, 'note') : ''}<h3>${title}</h3><p>${text}</p></div>`).join('');
    if (notes.length) showNote(0);
    $('starName').textContent = st.name;
    $('tagline').textContent = st.tagline;
    $('panelTitle').textContent = `Inside ${st.short}`;
    $('unit').textContent = st.isSun ? '× compares with the Sun today.' : '× compares with the Sun.';
    $('track').innerHTML = st.groups.map(([label, a, b]) =>
      `<div class="seg" style="flex:${b - a} 0 0"><span>${label}</span></div>`).join('')
      + `<i class="nowTick" style="left:${st.nowU * 100}%"></i>`;
    $('legend').innerHTML = st.fuels.map((f) => `<span>${dot(f)}${FUELS[f].label}</span>`).join('');
    current = st;
    $('origin').textContent = st.origin;
    for (const b of menu.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.star === st.id);
    for (const g of $('hr').querySelectorAll('g.star')) g.classList.toggle('current', g.dataset.star === st.id);
    $('hrFuture').setAttribute('d', pathOf(st.track));
  }

  function countdown(st, s) {
    return st.milestones.map(({ age, before, after }) => {
      const dt = age - s.age;
      return dt > 0
        ? `<p>${before} <strong>${fmtDuration(dt)}</strong></p>`
        : `<p>${after} <strong>${dt > -1e-12 ? 'just now' : `${fmtDuration(-dt)} ago`}</strong></p>`;
    }).join('');
  }

  function render(st, s, selected, trueSize = false) {
    scrub.value = Math.round(s.u * 1000);
    $('ageBubble').textContent = fmtAge(s.age);
    $('ageBubble').style.left = `${s.u * 100}%`;
    $('ageBubble').dataset.edge = s.u < 0.08 ? 'l' : s.u > 0.92 ? 'r' : '';

    $('phase').textContent = s.phase.name + (Math.abs(s.u - st.nowU) < 0.002 ? ', today' : '');
    $('blurb').textContent = s.phase.blurb;
    $('vAge').textContent = fmtAge(s.age);
    $('vL').textContent = fmtTimes(s.L);
    $('vR').textContent = fmtTimes(s.R);
    // A black hole has no surface, no measurable inside and gives off no light of its own.
    $('vT').innerHTML = s.hole ? 'no surface' : `<i class="chip" style="background:${blackbodyCss(s.Teff)}"></i>${fmtTemp(s.Teff)}`;
    $('vTc').textContent = s.hole ? 'unknown' : fmtTemp(s.Tc);
    if (s.hole) $('vL').textContent = 'none of its own';
    $('vM').textContent = fmtTimes(s.M);
    $('countdown').innerHTML = countdown(st, s);
    $('scaleNote').hidden = !s.notToScale || trueSize;
    $('trueNote').hidden = !trueSize;
    if (trueSize) {
      const inner = s.layers[0];
      const share = inner.rOut / s.R;
      $('trueNote').textContent = s.hole
        ? 'True size: the black circle is the event horizon, the edge nothing escapes from.'
        : s.layers.length > 1 && share < 0.02
          ? `True size: the ${inner.info.name.toLowerCase()} is only ${fmtPct(share)} of the star’s width, too small to see here. Switch true size off to look inside.`
          : 'True size: every layer is drawn at its real thickness.';
    }

    // HR diagram: the path so far, and where the star is now.
    const n = Math.floor(s.u * (st.track.length - 1));
    $('hrPast').setAttribute('d', pathOf(st.track.slice(0, n + 1).concat(st.holeU != null && s.u > st.shedU ? [] : [[s.Teff, s.L]])));
    for (const id of ['hrDot', 'hrRing']) {
      $(id).setAttribute('cx', hx(s.Teff));
      $(id).setAttribute('cy', hy(s.L));
    }
    $('hrDot').style.fill = blackbodyCss(s.Teff);
    const gone = s.hole || (st.holeU != null && s.u > st.shedU);
    $('hrDot').style.display = $('hrRing').style.display = gone ? 'none' : '';

    // Layer list, outermost first, the order you would dissect it in.
    const layers = [...s.layers].reverse();
    const key = st.id + s.phase.set + layers.map((l) => l.slot).join() + selected;
    if (key !== listKey) {
      listKey = key;
      $('layerList').innerHTML = layers.map((l) => `
        <li><button type="button" data-slot="${l.slot}" aria-pressed="${l.slot === selected}">
          <i class="swatch" data-sw="${l.slot}"></i>
          <span class="nm">${l.info.name}${l.info.fuel ? dot(l.info.fuel) : ''}</span>
          <span class="tm" data-tm="${l.slot}"></span>
        </button></li>`).join('');
    }
    const top = s.layers[s.layers.length - 1];
    for (const l of layers) {
      const outer = l === top ? blackbodyCss(l.tOut) : layerCss(l.tOut, l.info);
      document.querySelector(`[data-sw="${l.slot}"]`).style.background = s.hole ? '#000' :
        `linear-gradient(90deg, ${layerCss(l.tIn, l.info)}, ${layerCss(Math.sqrt(l.tIn * l.tOut), l.info)}, ${outer})`;
      document.querySelector(`[data-tm="${l.slot}"]`).textContent = s.hole ? '' : fmtTemp(l === top ? l.tOut : l.tIn);
    }

    // Detail for the selected layer.
    const idx = layers.findIndex((l) => l.slot === selected);
    const L = layers[idx];
    const dKey = L ? st.id + s.phase.set + L.slot + layers.length : '';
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
          ${L.info.fuel ? `<div><dt>Fusing</dt><dd>${dot(L.info.fuel)}${FUELS[L.info.fuel].makes}</dd></div>` : ''}
        </dl>
        ${L.info.comp ? '<h4>Made of, by mass</h4><div id="comp"></div>' : ''}
        ${L.info.compNote ? `<p class="note">${L.info.compNote}</p>` : ''}
        <nav>
          <button type="button" data-go="${layers[idx - 1]?.slot ?? ''}" ${idx === 0 ? 'disabled' : ''}>Outward</button>
          <button type="button" data-go="${layers[idx + 1]?.slot ?? ''}" ${idx === layers.length - 1 ? 'disabled' : ''}>Deeper</button>
        </nav>` : '';
    }
    $('hint').hidden = !!L;
    document.body.classList.toggle('layerOpen', !!L);
    if (L) {
      $('dT').textContent = s.hole ? 'cannot be measured' : `${fmtTemp(L.tIn)} inside, ${fmtTemp(L.tOut)} at its outer edge`;
      $('dR').textContent = L.rIn < 1e-7
        ? `the center out to ${fmtRadius(L.rOut)}`
        : `${fmtRadius(L.rIn)} to ${fmtRadius(L.rOut)}`;
      const comp = L.info.comp ? L.info.comp(s).filter(([, f]) => f > 0.00005) : [];
      const max = Math.max(...comp.map(([, f]) => f));
      if (L.info.comp) $('comp').innerHTML = comp.map(([el, f]) => `
        <div class="bar"><span>${el}</span><b><i style="width:${Math.max(1.5, (f / max) * 100)}%"></i></b><em>${fmtPct(f)}</em></div>`).join('');
    }
  }

  return {
    setStar,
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
