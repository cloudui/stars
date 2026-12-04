// The remnants page: white dwarfs, neutron stars and black holes as objects.
// One slider for the mass decides the kind; the second is the age (cooling,
// freezing, spinning down) or, for a black hole, its spin. The panel is the
// mass–radius chart and the real ones.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createBackground } from '../scene/background.js';
import { layerCss, blackbodyCss } from '../scene/star.js';
import { fadeWhenMore } from '../fade.js';
import { thumbHtml } from '../photo.js';
import {
  KINDS, FLAVORS, RANGE, EXAMPLES, FACTS, LINKS, M_LO, M_HI, UNIVERSE,
  CHANDRASEKHAR, NS_MIN, NS_MAX, NS_MAX_RANGE, LAYERS, kindFor, remnant, describe,
} from './model.js';
import { whiteDwarfRadiusKm, neutronStarRadiusKm, horizonKm, NS_SPREAD_KM } from '../data/remnants.js';
import { drawRemnant, fit, layout, holeScale } from './stage.js';
import { createHole } from './hole.js';
import { createBody, bodyState } from './body.js';

// TEMP: try alternatives to the chosen layer's gold bar (?sel=none|ring|outline|tint).
{ const v = new URLSearchParams(location.search).get('sel'); if (v) document.body.dataset.sel = v; }

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 860px)');
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sig = (x, n = 2) => Number(Number(x).toPrecision(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });

// ---------- formatting ----------

function big(x, n = 2) {
  if (x >= 1e15) return `${sig(x / 1e15, n)} quadrillion`;
  if (x >= 1e12) return `${sig(x / 1e12, n)} trillion`;
  if (x >= 1e9) return `${sig(x / 1e9, n)} billion`;
  if (x >= 1e6) return `${sig(x / 1e6, n)} million`;
  return sig(x, x >= 1000 ? Math.max(n, 2) : n);
}
function years(y) {
  if (y >= 1e9) return `${sig(y / 1e9, y >= 1e10 ? 3 : 2)} billion years`;
  if (y >= 1e6) return `${sig(y / 1e6)} million years`;
  if (y >= 1e4) return `${big(y)} years`;
  if (y >= 1) return `${sig(y, 3)} years`;
  return `${sig(y * 365.25)} days`;
}
function kelvin(T) {
  if (T >= 1e6) return `${sig(T / 1e6)} million K`;
  return `${sig(T, T >= 1e4 ? 2 : 3)} K`;
}
function km(x) {
  if (x >= 100) return `${sig(x, 2)} km`;
  return `${sig(x, x >= 10 ? 2 : 2)} km`;
}
const mass = (m) => `${sig(m, m < 10 ? 3 : 2)} Suns`.replace(/^1 Suns/, '1 Sun');
/** A weight in metric tons, with something familiar that weighs as much. */
function tons(t) {
  const like = t >= 3e6 ? `as much as ${big(t / 6e6, 1)} Great Pyramids`
    : t >= 300 ? `as much as ${big(t / 150, 1)} blue whales`
      : t >= 3 ? `as much as ${big(t / 1.5, 1)} cars`
        : t >= 0.5 ? 'about as much as a car' : '';
  return `${big(t, 2)} tons${like ? ` <small>${like}</small>` : ''}`;
}
function spin(P) {
  if (P < 1) return `${sig(1 / P, 2)} times a second <small>once every ${P < 0.01 ? `${sig(P * 1000, 2)} thousandths` : `${sig(P, 2)}`} of a second</small>`;
  return `once every ${sig(P, 2)} seconds`;
}
/** A small number as words or, when very small, as a power of ten. */
function tiny(x) {
  if (x >= 0.001) return sig(x, 2);
  const e = Math.floor(Math.log10(x)), m = x / 10 ** e;
  const sup = String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  return `${sig(m, 2)} × 10${sup}`;
}
function slowing(Pdot) {
  const perDay = Pdot * 86400 * 1e9;
  if (perDay >= 0.01) return `${sig(perDay, 2)} billionths of a second a day`;
  return `one billionth of a second every ${years(1e-9 / Pdot / 3.156e7)}`;
}
function field(B) {
  return `${big(B, 1)} gauss, ${big(B / 0.5, 1)} times Earth’s <small>${B >= 1e14 ? 'strong enough to distort atoms out of shape' : B >= 1e11 ? 'typical for a young pulsar' : 'weak for a neutron star'}</small>`;
}

// ---------- state ----------

const age = { wd: 1e9, ns: 1000 };
const S = { kind: 'wd', m: 0.6, flavor: 'pulsar', a: 0, ex: null, playing: false };
// The remnant as last worked out, which the stage draws every frame, and the same thing as a body to draw in 3D.
let current = null, solid = null;
// The change from one kind to another: what is on its way out, and how far along (0 to 1; 1 is done).
let leaving = null, trans = 1;
// The cutaway: how far it is opened, and the layer picked out.
let cutDeg = 100, selected = null;
// A black hole: how much its gravity bends the light in the picture, 0 (a model) to 1 (a view).
let bend = 1;

const logScale = (lo, hi) => ({ at: (v) => lo * (hi / lo) ** v, of: (x) => Math.log(x / lo) / Math.log(hi / lo) });
const massScale = logScale(M_LO, M_HI);
const ageRange = () => (S.kind === 'wd' ? [1e5, UNIVERSE] : [FLAVORS[S.flavor].lo, FLAVORS[S.flavor].hi]);

function now() {
  return remnant({ kind: S.kind, m: S.m, t: age[S.kind] ?? 0, a: S.a, flavor: S.flavor });
}

// ---------- the mass–radius chart ----------

const CX0 = 36, CX1 = 292, CY0 = 8, CY1 = 182;
const W_LO = 3, W_HI = 60000;
const chx = (m) => CX0 + (Math.log(m / M_LO) / Math.log(M_HI / M_LO)) * (CX1 - CX0);
const chy = (w) => CY1 - (Math.log(w / W_LO) / Math.log(W_HI / W_LO)) * (CY1 - CY0);
const mOfX = (x) => M_LO * (M_HI / M_LO) ** clamp((x - CX0) / (CX1 - CX0));
const pts = (lo, hi, f, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const m = lo * (hi / lo) ** (i / n); return `${chx(m).toFixed(1)},${chy(f(m)).toFixed(1)}`; }).join(' ');

// Widths of the real ones as measured, for their dots on the chart.
const MEASURED_W = { siriusb: 11300, eri40b: 18200, procyonb: 17100, ztf1901: 4800, crab: 24, vela: 24, j0740: 25, sgr1806: 24 };
function chartStatic() {
  const xt = [0.2, 0.5, 1, 2, 5, 10, 20, 50], yt = [[10, '10'], [100, '100'], [1000, '1,000'], [10000, '10,000']];
  const nsBand = Array.from({ length: 21 }, (_, i) => NS_MIN + (NS_MAX - NS_MIN) * i / 20);
  const bandPath = `${nsBand.map((m) => `${chx(m).toFixed(1)},${chy(2 * (neutronStarRadiusKm(m) + NS_SPREAD_KM)).toFixed(1)}`).join(' ')} ${nsBand.slice().reverse().map((m) => `${chx(m).toFixed(1)},${chy(2 * (neutronStarRadiusKm(m) - NS_SPREAD_KM)).toFixed(1)}`).join(' ')}`;
  const ref = (w, text, left) => `<line class="ref" x1="${CX0}" x2="${CX1}" y1="${chy(w)}" y2="${chy(w)}"/><text class="refT" x="${left ? CX0 + 3 : CX1 - 2}" y="${chy(w) - 3}" text-anchor="${left ? 'start' : 'end'}">${text}</text>`;
  return `
    <rect class="plot" x="${CX0}" y="${CY0}" width="${CX1 - CX0}" height="${CY1 - CY0}"/>
    <rect class="gap" x="${chx(NS_MAX_RANGE[1])}" y="${CY0}" width="${chx(5) - chx(NS_MAX_RANGE[1])}" height="${CY1 - CY0}"/>
    <rect class="limBand" x="${chx(NS_MAX_RANGE[0])}" y="${CY0}" width="${chx(NS_MAX_RANGE[1]) - chx(NS_MAX_RANGE[0])}" height="${CY1 - CY0}"/>
    <line class="lim" x1="${chx(CHANDRASEKHAR)}" x2="${chx(CHANDRASEKHAR)}" y1="${CY0}" y2="${CY1}"/>
    ${yt.map(([w, t]) => `<text x="${CX0 - 4}" y="${chy(w) + 3.5}" text-anchor="end">${t}</text><line class="tick" x1="${CX0}" x2="${CX0 + 3}" y1="${chy(w)}" y2="${chy(w)}"/>`).join('')}
    ${xt.map((m) => `<text x="${chx(m)}" y="${CY1 + 12}" text-anchor="middle">${m}</text><line class="tick" x1="${chx(m)}" x2="${chx(m)}" y1="${CY1}" y2="${CY1 - 3}"/>`).join('')}
    <text class="axisT" x="${(CX0 + CX1) / 2}" y="${CY1 + 25}" text-anchor="middle">mass, in Suns</text>
    <text class="axisT" transform="translate(10 ${(CY0 + CY1) / 2}) rotate(-90)" text-anchor="middle">width, km</text>
    ${ref(12742, 'Earth')}${ref(3474, 'the Moon')}${ref(21.6, 'Manhattan, end to end', true)}
    <polygon class="nsBand" points="${bandPath}"/>
    <polyline class="curve wd" points="${pts(M_LO, CHANDRASEKHAR - 0.002, (m) => 2 * whiteDwarfRadiusKm(m), 90)}"/>
    <polyline class="curve ns" points="${pts(NS_MIN, NS_MAX, (m) => 2 * neutronStarRadiusKm(m), 20)}"/>
    <polyline class="curve bh" points="${pts(NS_MAX, M_HI, (m) => 2 * horizonKm(m), 20)}"/>
    <polyline class="curve bh spun" points="${pts(NS_MAX, M_HI, (m) => 2 * horizonKm(m, 1), 20)}"/>
    <text class="lab" x="${chx(0.25)}" y="${chy(2 * whiteDwarfRadiusKm(0.25)) + 14}">white dwarfs</text>
    <text class="lab" x="${chx(1.6)}" y="${chy(7.5)}" text-anchor="middle">neutron stars</text>
    <text class="lab" x="${chx(5.5)}" y="${chy(2 * horizonKm(5.5)) - 9}" text-anchor="middle">black holes</text>
    <text class="faintT" x="${CX1 - 3}" y="${chy(2 * horizonKm(M_HI, 1)) + 12}" text-anchor="end">spinning fastest</text>
    <text class="limT" x="${chx(CHANDRASEKHAR) - 3}" y="${CY0 + 10}" text-anchor="end">1.44</text>
    <text class="limT" x="${chx(NS_MAX_RANGE[1]) + 3}" y="${CY0 + 10}">2.2–2.5?</text>
    <text class="faintT" x="${(chx(NS_MAX_RANGE[1]) + chx(5)) / 2}" y="${CY0 + 22}" text-anchor="middle">gap?</text>
    ${EXAMPLES.map((e) => {
      const w = e.kind === 'bh' ? 2 * horizonKm(e.m, e.a) : MEASURED_W[e.id];
      return `<circle class="known" data-ex="${e.id}" cx="${chx(e.m).toFixed(1)}" cy="${chy(w).toFixed(1)}" r="2.3"><title>${e.name}</title></circle>`;
    }).join('')}
    <g id="mrHere"></g>`;
}
$('mr').innerHTML = chartStatic();

function drawChartHere(o) {
  const x = chx(o.m), y = chy(2 * o.radiusKm);
  $('mrHere').innerHTML = `<line class="hereLine" x1="${x}" x2="${x}" y1="${CY0}" y2="${CY1}"/><circle class="here" cx="${x}" cy="${y}" r="4.5"/>`;
  for (const c of $('mr').querySelectorAll('.known')) c.classList.toggle('on', c.dataset.ex === S.ex);
}
function chartNote(o) {
  if (o.kind === 'wd') return o.m > 1.2
    ? 'Near the limit the curve plunges: each extra bit of mass squeezes the star much smaller. At 1.44 Suns it would reach zero width, which is another way of saying no white dwarf can be that heavy.'
    : 'White dwarfs shrink as they gain mass, the opposite of ordinary stars and planets: one of 1 Sun is smaller than one of 0.6, and one of 1.3 is under half its width.';
  if (o.kind === 'ns') return 'Past the 1.44 limit the width drops by a factor of about a thousand, from thousands of kilometers to about 24 km. Neutron stars barely change width with mass. The shaded band is the spread between models of their matter; the striped band is where the heaviest possible one probably lies.';
  return 'A black hole’s horizon grows in step with its mass: twice the mass, twice the width. The dashed line is a hole spinning as fast as it can, whose horizon is half as wide. Few remnants are known between about 2.5 and 5 Suns; whether that gap is real is still argued over.';
}

// ---------- the panels ----------

$('kinds').innerHTML = Object.entries(KINDS).map(([id, k]) => `<button type="button" data-kind="${id}" aria-pressed="false">${k.short}</button>`).join('');
$('flavors').innerHTML = Object.entries(FLAVORS).map(([id, f]) => `<button type="button" data-flavor="${id}" aria-pressed="false">${f.name}</button>`).join('');
$('rows').innerHTML = EXAMPLES.map((e) => `
  <li${e.photo ? ' class="withPhoto"' : ''}><button type="button" data-ex="${e.id}" aria-pressed="false">
    <i style="background:${KINDS[e.kind].color}"></i>
    <span>${e.name}<small>${e.sub}</small></span><em>${mass(e.m)}</em>
  </button>${e.photo ? thumbHtml(e.photo) : ''}</li>`).join('');

let shownKind = '', shownEx = undefined;
function render() {
  const o = now(), d = describe(o);

  // The dock.
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', String(b.dataset.kind === S.kind));
  for (const b of $('flavors').children) b.setAttribute('aria-pressed', String(b.dataset.flavor === S.flavor));
  $('flavors').hidden = S.kind !== 'ns';
  $('m').value = massScale.of(S.m) * 1000;
  $('mOut').textContent = mass(S.m);
  $('play').hidden = S.kind === 'bh';
  $('ctlCut').hidden = S.kind === 'bh';
  $('ctlBend').hidden = S.kind !== 'bh';
  $('bendOut').textContent = bend < 0.03 ? 'off' : bend > 0.97 ? 'in full' : `${Math.round(bend * 100)}%: a blend`;
  $('play').textContent = S.playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(S.playing));
  $('ctlB').classList.toggle('spinCtl', S.kind === 'bh');
  if (S.kind === 'bh') {
    $('bLabel').textContent = 'Spin';
    $('b').value = (S.a / 0.998) * 1000;
    $('bOut').textContent = S.a < 0.005 ? 'none' : S.a > 0.997 ? 'nearly the most possible' : `${Math.round(S.a * 100)}% of the most possible`;
  } else {
    const [lo, hi] = ageRange();
    $('bLabel').textContent = S.kind === 'wd' ? 'Time since it formed' : S.flavor === 'recycled' ? 'Time since it was spun up' : 'Time since the supernova';
    $('b').value = logScale(lo, hi).of(age[S.kind]) * 1000;
    $('bOut').textContent = years(age[S.kind]);
  }

  // The left column.
  $('name').textContent = KINDS[S.kind].name;
  $('lit').textContent = d.phase;
  $('what').textContent = d.what;
  $('text').textContent = d.why;
  const vit = [['Mass', mass(o.m)]];
  if (o.kind === 'wd') {
    const w = 2 * o.radiusKm;
    vit.push(['Width', `${km(w)} <small>${w > 12742 ? `${sig(w / 12742)} times Earth` : `${sig(w / 12742)} of Earth’s width`}</small>`]);
    vit.push(['Surface', `${o.T <= 2001 ? 'below about 2,000 K <small>extrapolated</small>' : kelvin(o.T)} <small>it shines only by stored heat: ${tiny(o.L)} times the Sun’s light</small>`]);
    vit.push(['Frozen solid', o.crystal > 0 ? `${Math.round(o.crystal * 100)}% of its mass` : o.freezeAge === Infinity ? 'none: helium freezes only far colder' : `not yet <small>its center starts to freeze after about ${years(o.freezeAge)}${o.freezeAge > UNIVERSE ? ', longer than the universe has existed' : ''}</small>`]);
    vit.push(['A teaspoon of it weighs', tons(o.teaspoonTons)]);
    vit.push(['Gravity at the surface', `${big(o.gravity, 2)} times Earth’s`]);
    vit.push(['Speed to escape', `${big(o.escape * 299792, 2)} km/s <small>${sig(o.escape * 100, 2)}% of the speed of light</small>`]);
  } else if (o.kind === 'ns') {
    vit.push(['Width', `about ${Math.round(2 * o.radiusKm)} km <small>a city, with more mass than the Sun</small>`]);
    vit.push(['Spins', spin(o.P)]);
    vit.push(['Slowing by', slowing(o.Pdot)]);
    vit.push(['Magnetic field', field(o.B)]);
    if (o.flavor === 'pulsar') vit.push(['Beams', o.beams ? `on <small>they switch off after about ${years(o.deathAge)}, when the spin is too slow</small>` : 'off: too slow to make them']);
    if (o.flavor === 'magnetar') vit.push(['Bursts', o.bursting ? 'yes: its field cracks the crust in starquakes' : 'over: its field has decayed']);
    if (o.flavor === 'recycled') vit.push(['Beams', 'on, for longer than the universe has existed <small>its field is weak, so it slows hardly at all</small>']);
    vit.push(['Surface', `${kelvin(o.T)}${o.T > 2e5 ? ' <small>glowing in X-rays</small>' : ''}`]);
    vit.push(['A teaspoon of it weighs', tons(o.teaspoonTons)]);
    vit.push(['Gravity at the surface', `${big(o.gravity, 2)} times Earth’s`]);
    vit.push(['Speed to escape', `${Math.round(o.escape * 100)}% of the speed of light`]);
  } else {
    vit.push(['Event horizon', `${km(2 * o.radiusKm)} across`]);
    vit.push(['Inner edge of the disk', `${km(2 * o.geo.isco * o.gmKm)} across <small>${sig(o.geo.isco / o.geo.horizon, 2)} times the horizon’s width</small>`]);
    vit.push(['Light from gas falling in', `${Math.round(o.geo.efficiency * 100)}% of its mass turned to energy <small>fusion manages 0.7%</small>`]);
    vit.push(['Its mass, per teaspoon of the space inside the horizon', `${tons(o.teaspoonTons)} <small>not a real density: nothing is spread through that space. It falls as the hole grows</small>`]);
    vit.push(['Stretch at the horizon', `${big(o.tidal, 2)} times Earth’s gravity <small>between the head and feet of someone falling in, feet first</small>`]);
  }
  $('vitals').innerHTML = vit.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('honest').textContent = d.honest;
  $('links').innerHTML = `${LINKS[S.kind].map(([href, t]) => `<a href="${href}">${t}</a>`).join(' · ')}.`;

  // The right panel.
  drawChartHere(o);
  $('mrNote').textContent = chartNote(o);
  if (shownKind !== S.kind) {
    shownKind = S.kind;
    $('know').innerHTML = FACTS[S.kind].map((t) => `<li>${t}</li>`).join('');
  }
  for (const b of $('rows').querySelectorAll('button[data-ex]')) b.setAttribute('aria-pressed', String(b.dataset.ex === S.ex));
  if (shownEx !== S.ex) {
    shownEx = S.ex;
    const e = EXAMPLES.find((x) => x.id === S.ex);
    $('real').innerHTML = e ? `${e.photo ? thumbHtml(e.photo) : ''}<b>${e.name}.</b> ${e.text}
      <dl>${e.measured.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${e.links ? `<p>${e.links.map(([h, t]) => `<a href="${h}">${t}</a>`).join(' · ')}</p>` : ''}`
      : '<p>Choose one to set the sliders to match it. Its measured figures appear here; the panel on the left shows the model’s.</p>';
  }

  if (!S.playing) {
    const url = new URL(location.href);
    url.search = S.ex ? `?r=${S.ex}` : `?m=${+S.m.toPrecision(3)}${S.kind === 'ns' && S.m < CHANDRASEKHAR ? '&k=ns' : ''}${S.kind === 'ns' && S.flavor !== 'pulsar' ? `&f=${S.flavor}` : ''}${S.kind === 'bh' ? `&a=${+S.a.toFixed(3)}` : `&t=${+age[S.kind].toPrecision(2)}`}`;
    history.replaceState(null, '', url);
  }
  // A change of kind is a change of view (another scale, and for a black hole another kind of drawing),
  // so the old one shrinks to a point and the new one grows out of it, instead of one frame cutting to the next.
  if (current && current.kind !== o.kind && !still) {
    const showingOld = trans < 0.5 && leaving;
    if (!showingOld) leaving = { o: current, solid };
    trans = trans >= 1 ? 0 : trans < 0.5 ? trans : 1 - trans;
  }
  current = o;
  solid = o.kind === 'bh' ? null : bodyState(o);
  renderLayers(o);
  return o;
}

// ---------- the layers, listed beside the body ----------

let layersKey = '';
function renderLayers(o) {
  $('layerBox').hidden = false;
  $('layerHint').textContent = solid ? 'Drag to turn it. Click a layer, on it or here, to read about it.' : 'Drag to turn it. Click a part to read about it. With “Bend the light” off it is a model, each part at its true size; in full it is how the hole would look.';
  if (!solid) {
    // A black hole's parts, from the outside in. The ergosphere exists only around one that spins.
    const parts = Object.entries(LAYERS.bh).filter(([id]) => id !== 'ergo' || o.a > 0.02);
    if (selected && !parts.some(([id]) => id === selected)) selected = null;
    const key = `bh${parts.length}${selected}`;
    if (key !== layersKey) {
      layersKey = key;
      $('layers').innerHTML = parts.map(([id, [name, sub, color, text]]) => `
        <li><button type="button" data-slot="${id}" aria-pressed="${id === selected}">
          <i style="background:${color}"></i>
          <span>${name}<small>${id === selected ? text : sub}</small></span>
        </button></li>`).join('');
    }
    return;
  }
  if (selected && !solid.layers.some((l) => l.slot === selected)) selected = null;
  const list = solid.layers.slice().reverse(), top = list[0];
  const frozen = Math.round(o.crystal * 100);
  const key = `${o.kind}${o.type || ''}${list.map((l) => l.slot).join('')}${selected}${frozen}`;
  if (key !== layersKey) {
    layersKey = key;
    $('layers').innerHTML = list.map((l) => `
      <li><button type="button" data-slot="${l.slot}" aria-pressed="${l.slot === selected}">
        <i data-sw="${l.slot}"></i>
        <span>${l.info.name}${l.info.look === 'crystal' ? `: ${frozen < 1 ? 'under 1' : frozen}% of the mass` : ''}<small>${l.slot === selected ? l.info.text : l.info.sub}</small></span>
      </button></li>`).join('');
  }
  for (const l of list) {
    $('layers').querySelector(`[data-sw="${l.slot}"]`).style.background = l === top ? blackbodyCss(l.tOut) : layerCss(Math.sqrt(l.tIn * l.tOut), l.info);
  }
}
function select(slot) {
  selected = slot && slot !== selected ? slot : null;
  if (selected && solid && cutDeg < 20) { cutDeg = 100; $('cut').value = 100; }
  renderLayers(current);
}
$('layers').addEventListener('click', (e) => { const b = e.target.closest('button[data-slot]'); if (b) select(b.dataset.slot); });
$('cut').addEventListener('input', () => { cutDeg = Number($('cut').value); });
$('bend').addEventListener('input', () => { bend = $('bend').value / 100; render(); });

// ---------- controls ----------

/** Choosing a kind sets a typical one of that kind. */
function setKind(kind) {
  S.kind = kind; S.ex = null; S.playing = false;
  S.m = { wd: 0.6, ns: 1.4, bh: 10 }[kind];
  if (kind === 'ns' && S.flavor === 'recycled') S.flavor = 'pulsar';
  if (kind === 'ns') age.ns = 1000;
  render();
}
function setMass(m) {
  S.m = clamp(m, M_LO, M_HI);
  const k = kindFor(S.m, S.kind);
  if (k !== S.kind) { S.kind = k; S.playing = false; if (k === 'bh') S.a = 0; }
  S.ex = null;
  render();
}
function load(id) {
  const e = EXAMPLES.find((x) => x.id === id);
  if (!e) return;
  S.kind = e.kind; S.m = e.m; S.ex = id; S.playing = false;
  if (e.kind === 'bh') S.a = e.a;
  else { if (e.flavor) S.flavor = e.flavor; age[e.kind] = e.t; }
  render();
}

$('kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setKind(b.dataset.kind); });
$('flavors').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  S.flavor = b.dataset.flavor; S.ex = null; S.playing = false;
  age.ns = { pulsar: 1000, magnetar: 1000, recycled: 1e9 }[S.flavor];
  if (S.flavor === 'recycled' && S.m < 1.3) S.m = 1.6;
  render();
});
$('rows').addEventListener('click', (e) => { const b = e.target.closest('button[data-ex]'); if (b) load(b.dataset.ex); });
$('m').addEventListener('input', () => setMass(massScale.at($('m').value / 1000)));
$('b').addEventListener('input', () => {
  const v = $('b').value / 1000;
  S.playing = false; S.ex = null;
  if (S.kind === 'bh') S.a = Math.round(v * 0.998 * 1000) / 1000;
  else age[S.kind] = logScale(...ageRange()).at(v);
  render();
});
$('play').addEventListener('click', () => {
  if (S.kind === 'bh') return;
  const [lo, hi] = ageRange();
  if (!S.playing && age[S.kind] >= hi * 0.999) age[S.kind] = lo;
  S.playing = !S.playing; S.ex = null;
  render();
});
// Dragging across the chart chooses a mass.
const mr = $('mr');
function chartAt(e) {
  const r = mr.getBoundingClientRect();
  setMass(mOfX(((e.clientX - r.left) / r.width) * 300));
}
mr.addEventListener('pointerdown', (e) => { mr.setPointerCapture(e.pointerId); chartAt(e); });
mr.addEventListener('pointermove', (e) => { if (mr.hasPointerCapture(e.pointerId)) chartAt(e); });

// ---------- the sky and the stage ----------

const sky = $('sky');
const renderer = new THREE.WebGLRenderer({ canvas: sky, antialias: true });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 3000);
// The same view of the cutaway as the star page's, from a little farther off.
const CAM_DIST = 9;
camera.position.set(5.7, 2.1, 3.3).setLength(CAM_DIST);
const controls = new OrbitControls(camera, sky);
controls.enableDamping = true;
controls.enablePan = false;
controls.enableZoom = false; // the body is drawn to a scale, with a ruler
controls.rotateSpeed = 0.7;

// The same glow as the star page.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.35, 0.6, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const background = createBackground(scene);
const body = createBody(scene);
const hole = createHole(scene);

// Clicking a layer on the body.
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(e) {
  if (!solid) return null;
  const r = sky.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return body.star.pick(raycaster);
}
let down = null;
sky.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
sky.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
  down = null;
  if (moved > 5) return;
  const hit = pickAt(e);
  if (hit) { if (hit.layer.slot !== selected) select(hit.layer.slot); } else if (selected) select(null);
});
sky.addEventListener('pointermove', (e) => { if (!e.buttons) sky.style.cursor = !solid ? '' : pickAt(e) ? 'pointer' : 'grab'; });

const stage = $('stage');
const ctx = stage.getContext('2d');
let W = 0, H = 0;
const box = { x0: 0, x1: 0, y0: 0, y1: 0 };
function place() {
  const dock = document.querySelector('.dock').getBoundingClientRect();
  if (phone.matches) {
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    box.x0 = 12; box.x1 = W - 12; box.y0 = top + 8; box.y1 = dock.top - 12;
  } else {
    box.x0 = document.querySelector('.ident').getBoundingClientRect().right + 16;
    box.x1 = $('panel').getBoundingClientRect().left - 16;
    box.y0 = 24; box.y1 = dock.top - 16;
  }
}
// The list of layers: beside the body, or under it on a phone.
let placed = '';
function placeLayers(L) {
  const el = $('layerBox');
  const css = L.below
    ? `left:${box.x0 + 4}px;width:${box.x1 - box.x0 - 8}px;top:${L.below.top - 20}px;max-height:${Math.max(60, box.y1 - L.below.top + 20)}px`
    : `left:${L.lx - 6}px;width:${Math.min(300, L.lw)}px;top:${L.cy}px;max-height:${box.y1 - box.y0 - 20}px;transform:translateY(-50%)`;
  if (css !== placed) { const o = el.style.opacity; el.style.cssText = placed = css; el.style.opacity = o; el.classList.toggle('below', !!L.below); }
}
function resize() {
  const dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(dpr);
  composer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  place();
}
addEventListener('resize', resize);
new ResizeObserver(place).observe(document.querySelector('.dock'));

const t0 = performance.now();
let last = t0;
function frame(t) {
  const time = (t - t0) / 1000, dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
  last = t;
  if (S.playing && S.kind !== 'bh') {
    // A whole life in about 18 seconds, at an even pace along the slider.
    const sc = logScale(...ageRange()), v = Math.min(1, sc.of(age[S.kind]) + dt / 18);
    age[S.kind] = sc.at(v);
    if (v >= 1) S.playing = false;
    render();
  }
  if (trans < 1) trans = Math.min(1, trans + dt / 0.7);
  // What is drawn this frame, and at what share of its size: the one leaving for the first half of a change.
  const out = trans < 0.5 && leaving;
  const d = out ? leaving : { o: current, solid };
  const e = trans >= 1 ? 1 : out ? 1 - trans * 2 : trans * 2 - 1, grow = e * e * (3 - 2 * e);
  const listAlpha = String(out ? 0 : +grow.toFixed(2));
  controls.update();
  background.update(time, renderer.getPixelRatio(), still);
  const ready = W > 0 && H > 0 && current && box.x1 > box.x0;
  const pxPerUnit = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * CAM_DIST);
  if (!d.solid && ready) {
    // A black hole: its disk fills the room, and the ruler under it is drawn to the same scale.
    const L = layout(box, 270), U = holeScale(L);
    camera.setViewOffset(W, H, W / 2 - L.cx, H / 2 - L.cy, W, H);
    hole.draw(d.o, (U / pxPerUnit) * Math.max(grow, 0.002), grow, still ? 0 : time, bend, out ? null : selected, U * Math.max(grow, 0.002));
    if (!out) placeLayers(L);
  } else hole.hide();
  // Less glow around a black hole, so the light of its disk does not gray the shadow.
  bloom.strength = d.solid ? 0.35 : 0.16;
  if (d.solid && ready) {
    // The body sits in the middle of the free space, at the size the ruler and Earth's outline are drawn to.
    const f = fit(box, d.o);
    camera.setViewOffset(W, H, W / 2 - f.L.cx, H / 2 - f.L.cy, W, H);
    // A ball this close looks a little wider than it is; the radius is shrunk so its outline comes out at f.R.
    const size = CAM_DIST * Math.sin(Math.atan(f.R / pxPerUnit / CAM_DIST)) * Math.max(grow, 0.002);
    body.draw(d.solid, d.o, size, cutDeg, time, out ? null : selected, still, renderer.getPixelRatio());
    if (!out) placeLayers(f.L);
  } else body.hide();
  if ($('layerBox').style.opacity !== listAlpha) $('layerBox').style.opacity = listAlpha;
  composer.render();
  ctx.clearRect(0, 0, W, H);
  if (ready) drawRemnant(ctx, box, d.o, still ? 0 : time, grow);
  requestAnimationFrame(frame);
}

// ---------- start ----------

const q = new URLSearchParams(location.search);
if (q.get('r') && EXAMPLES.some((e) => e.id === q.get('r'))) load(q.get('r'));
else {
  const m = Number(q.get('m'));
  if (m > 0) {
    S.m = clamp(m, M_LO, M_HI);
    S.kind = q.get('k') === 'ns' && S.m >= NS_MIN && S.m <= NS_MAX ? 'ns' : kindFor(S.m, 'wd');
    if (FLAVORS[q.get('f')]) S.flavor = q.get('f');
    if (S.kind === 'bh') S.a = clamp(Number(q.get('a')) || 0, 0, 0.998);
    else if (Number(q.get('t')) > 0) { const [lo, hi] = ageRange(); age[S.kind] = clamp(Number(q.get('t')), lo, hi); }
  }
}
render();
resize();
requestAnimationFrame(frame);

fadeWhenMore(document.querySelector('.about'));
window.__remnants = {
  setKind, setMass, load,
  set(p) {
    if (p.kind) S.kind = p.kind;
    if (p.m) S.m = p.m;
    if (p.flavor) S.flavor = p.flavor;
    if (p.a != null) S.a = p.a;
    if (p.t) age[S.kind === 'bh' ? 'wd' : S.kind] = p.t;
    S.ex = null; render();
  },
  get state() { return now(); },
  get S() { return { ...S, age: { ...age } }; },
  select, body, hole, camera,
  setBend(b) { bend = clamp(b); $('bend').value = bend * 100; render(); },
  get solid() { return solid; },
};
