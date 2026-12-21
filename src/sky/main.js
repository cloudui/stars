// Constellations: the real sky, every star the eye can see, from a place on Earth at a date and an hour, with
// the 88 constellations drawn on it. A list of things to see sets the view up for one idea at a time: the sky
// turning through the night and through the year, the Sun's path, another latitude, the drifting pole, and two
// that leave the ground (the figures seen from somewhere else, and at another time). Clicking a figure opens it on
// its own (`want.plate`): a chart with no ground, the other figures stepped back, its stars named, and the two
// sliders that take it apart in space and in time.
//
// Address: ?c=<constellation, e.g. Ori>&f=<night|year|zodiac|lat|pole|depth|motion>&d=<month-day, 01-14>
// &p=1 (that constellation opened on its own) &h=<hour, 0 to 24>&lat=<degrees>&y=<year, negative for BC>&away=<light-years>&kyr=<thousand years>
// &w=<view width in degrees>, &az=&alt= (from the ground) or &ra=&dec= (free of it), and &off=<l, n, g, d, p: lines,
// names, ground, daylight, planets and Moon> and &on=b (borders). d is the evening the night begins on, so d=03-21&h=1 is 1 am on March 22.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/instrument-sans';
import '../chrome.js';

import * as THREE from 'three';
import { fadeWhenMore } from '../fade.js';
import * as A from './astro.js';
import {
  createSky, frames, daylight, caption, loreOf, conStars, fitAlone, bodiesAt, bodyText, zoneLongitude, limitFor, vitals, conNow, conFacts, bestDay, placeNow, starText, whenText, fitFov, feature,
  WHOLE, FEATURES, FACTS, HONEST, LINKS, ORIGINS, NOW_YEAR, FOV_LO, FOV_HI, YEAR_LO, YEAR_HI, KYR, AWAY_HI, LIMIT,
  clamp, dateText, hourText, yearText, latText, two,
} from './model.js';
import { buildSky, drawOverlay, drawUp, drawDepth, upFrame } from './stage.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 860px)');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const log10 = Math.log10, RAD = Math.PI / 180;

// ---------- state ----------

// Today as a day of the page's 365-day year (February 29 counts as the 28th).
const todayDay = () => { const t = new Date(); return A.dayOf(t.getMonth(), Math.min(t.getDate(), t.getMonth() === 1 ? 28 : 31)); };
const want = {
  day: todayDay(), hour: 22, lat: 40, year: NOW_YEAR, away: 0, kyr: 0,
  feature: null, con: null, plate: false, lines: true, names: true, borders: false, daylight: true, planets: true,
  cam: { mode: 'ground', lon: 180, lat: 44, fov: 105, follow: null },
};
try { const saved = Number(localStorage.getItem('cosmodex.lat')); if (localStorage.getItem('cosmodex.lat') !== null && Number.isFinite(saved)) want.lat = clamp(saved, -90, 90); } catch { /* private mode */ }
let sky = null, body = null, fr = frames(want), playing = false, dirty = true, star = -1, hover = null, hoverObject = null, bodies = null, hoverBody = null;
const LON = zoneLongitude();
// The two things to see that leave the ground, and the view of one constellation on its own, all follow a figure
// and can leave the Sun or the present.
const featureSpace = () => want.feature === 'depth' || want.feature === 'motion';
const spaceView = () => want.plate || featureSpace();
const isMoved = () => spaceView() && (want.away > 0 || want.kyr !== 0);
let back = null; // the view to return to from a constellation opened on its own
const con = () => (sky && want.con ? sky.con(want.con) : null);

$('honest').textContent = HONEST;
$('know').innerHTML = FACTS.map((f) => `<li>${f}</li>`).join('');
$('links').innerHTML = `${LINKS.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}.`;
/*
 * The things to see are chosen from the page's title, as a star is on the star page: the title opens a menu of
 * all of them, and the arrows beside it step through. (They were a column beside the picture, then rows of round
 * chips, then a two-column list above the title, which took the top of the text; and a row of chips on phones.)
 */
const ORDER = [WHOLE, ...FEATURES];
const viewMenu = $('viewMenu');
$('viewBtn').title = 'Choose what to see';
$('viewAll').textContent = `${ORDER.length} things to see`;
viewMenu.innerHTML = ORDER.map((p) => `<button type="button" data-id="${p.id ?? ''}" aria-pressed="false"><strong>${p.name}</strong><span>${p.size[0].toUpperCase()}${p.size.slice(1)}</span></button>`).join('');
function openMenu(open) {
  // The menu opens just under the title and its arrows, wherever they are.
  if (open) {
    const top = $('viewNav').getBoundingClientRect().bottom + 8;
    viewMenu.style.top = `${top}px`;
    viewMenu.style.maxHeight = `${innerHeight - top - 14}px`;
  }
  viewMenu.hidden = !open;
  $('viewBtn').setAttribute('aria-expanded', String(open));
  $('viewAll').setAttribute('aria-expanded', String(open));
}
const stepView = (d) => { openMenu(false); setFeature(ORDER[(ORDER.findIndex((p) => p.id === want.feature) + d + ORDER.length) % ORDER.length].id); };
$('viewBtn').addEventListener('click', () => openMenu(viewMenu.hidden));
$('viewAll').addEventListener('click', () => openMenu(viewMenu.hidden));
$('viewPrev').addEventListener('click', () => stepView(-1));
$('viewNext').addEventListener('click', () => stepView(1));
viewMenu.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { openMenu(false); setFeature(b.dataset.id || null); } });
// A press anywhere else closes the menu. On the sky it does only that: it is kept from the sky, where it would
// have opened the constellation under it.
addEventListener('pointerdown', (e) => {
  if (viewMenu.hidden || viewMenu.contains(e.target) || $('viewNav').contains(e.target)) return;
  openMenu(false);
  if (e.target.id === 'stage') e.stopPropagation();
}, true);

// "Leave the Sun" is finer near the start, where the nearest stars do all their moving.
const awayOf = (v) => AWAY_HI * (v / 1000) ** 2.2, awayTo = (ly) => Math.round(1000 * (ly / AWAY_HI) ** (1 / 2.2));
/** Where the viewpoint is, in parsecs from the Sun: off to one side of the chosen figure. */
function eyeNow() {
  const c = con();
  if (!spaceView() || !c || want.away <= 0) return [0, 0, 0];
  const side = A.norm(A.cross([0, 0, 1], c.center));
  return side.map((v) => v * want.away / A.LY);
}
const kyrNow = () => (spaceView() ? want.kyr : 0);

// ---------- the panels ----------

let shownText = '', cardKey = '', factsKey = '', shownAlone = '', needPlace = false;
function card() {
  const c = con();
  if (!c) return;
  if (cardKey !== c.id) {
    cardKey = c.id;
    $('cName').textContent = c.name;
    $('cSub').textContent = `${c.means[0].toUpperCase()}${c.means.slice(1)} · ${c.gen} (${c.id}) · ${ORIGINS[c.by].name.replace(/^The /, 'the ')}`;
    $('cText').textContent = c.story;
    $('cMore').textContent = loreOf(c);
    const stars = conStars(sky, c);
    $('cStars').innerHTML = stars.length ? `<h4>Its named stars</h4><ul class="conStars">${stars.map((t) => `<li data-i="${t.i}"><b>${t.name}</b>${t.also ? ` <i>${t.also}</i>` : ''}${t.meaning ? `<em>${t.meaning}</em>` : ''}<small>${t.line}</small></li>`).join('')}</ul>` : '';
    $('cSite').innerHTML = c.objects.length ? `<h4>In it, on this site</h4><ul class="onSite">${c.objects.map((o) => `<li data-id="${o.id}"><b>${o.name}</b>${o.eye ? '' : ' <i>needs a telescope</i>'}<small>${o.sub}</small><span>${o.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(' · ')}</span></li>`).join('')}</ul>` : '';
    for (const b of $('allList').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === c.id));
  }
  const key = `${c.id}|${want.year}`;
  if (factsKey !== key) {
    factsKey = key;
    $('cFacts').innerHTML = conFacts(sky, c, want).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  $('cNow').textContent = featureSpace() || isMoved() ? 'Seen from off the Earth: no horizon, no hour.' : conNow(sky, c, want, fr);
}

const DIALS = {
  hour: { ctl: 'ctlHour', rate: 1.4 }, day: { ctl: 'ctlDay', rate: 13 }, lat: { ctl: 'ctlLat', rate: 9 },
  year: { ctl: 'ctlYear', rate: 420 }, away: { ctl: 'ctlAway', rate: 0.085 }, kyr: { ctl: 'ctlKyr', rate: 14 },
};
function shownDials() {
  if (spaceView()) return ['away', 'kyr'];
  if (want.feature === 'pole') return ['year'];
  if (want.cam.mode === 'chart') return ['day', 'year'];
  return ['hour', 'day', 'lat', 'year'];
}

function render() {
  fr = frames(want);
  const F = feature(want.feature);
  for (const b of viewMenu.children) b.setAttribute('aria-pressed', String(b.dataset.id === (want.feature ?? '')));
  const dials = shownDials();
  for (const [id, d] of Object.entries(DIALS)) { $(d.ctl).hidden = !dials.includes(id); $(d.ctl).classList.toggle('run', id === F.dial); }
  $('hour').value = want.hour; $('hourOut').textContent = hourText(want.hour);
  $('day').value = want.day; $('dayOut').textContent = dateText(want.day);
  // From the ground the slider is the evening the night begins on: after midnight the date above is the next day's.
  $('dayName').textContent = want.cam.mode === 'ground' ? 'Night of' : 'Date';
  $('lat').value = want.lat; $('latOut').textContent = latText(want.lat);
  $('year').value = want.year; $('yearOut').textContent = yearText(want.year);
  $('away').value = awayTo(want.away); $('awayOut').textContent = want.away < 0.5 ? 'at the Sun' : `${two(want.away)} light-years`;
  $('kyr').value = want.kyr; $('kyrOut').textContent = Math.abs(want.kyr) < 0.5 ? 'now' : `${Math.abs(Math.round(want.kyr * 1000)).toLocaleString('en-US')} ${want.kyr > 0 ? 'ahead' : 'ago'}`;
  for (const b of $('show').children) {
    const k = b.dataset.k, on = k === 'ground' ? want.cam.mode === 'ground' : want[k];
    b.setAttribute('aria-pressed', String(on));
    b.disabled = (k === 'ground' && spaceView()) || (k === 'daylight' && want.cam.mode !== 'ground') || (k === 'planets' && (featureSpace() || isMoved() || want.year !== NOW_YEAR));
  }
  $('play').textContent = playing ? 'Pause' : 'Play'; $('play').setAttribute('aria-pressed', String(playing));
  $('play').title = `Runs ${({ hour: 'the hours of the night', day: 'the nights of the year', lat: 'the latitude, from pole to pole', year: 'the centuries', away: 'the viewpoint away from the Sun', kyr: 'the stars forward in time' })[F.dial]}`;
  // One constellation on its own: the left text gives way to its name, and the sky gets the room.
  const alone = want.plate ? con() : null, aloneKey = `${want.plate}|${alone?.id}`;
  document.body.classList.toggle('plate', want.plate);
  $('backRow').hidden = !want.plate;
  // With one constellation opened the title is its name: the picker is off until the whole sky is back.
  $('viewBtn').disabled = want.plate;
  if (want.plate && !viewMenu.hidden) openMenu(false);
  $('name').textContent = alone ? alone.name : F.title;
  $('lit').textContent = alone ? `${alone.means[0].toUpperCase()}${alone.means.slice(1)}` : spaceView() ? (want.away > 0.5 || !want.kyr ? 'Off the Earth, among the stars' : `${Math.round(Math.abs(want.kyr) * 1000).toLocaleString('en-US')} years ${want.kyr > 0 ? 'from now' : 'ago'}`) : want.cam.mode === 'chart' ? `${dateText(Math.floor(want.day))} · ${yearText(want.year)}` : `${whenText(want)} · ${latText(want.lat)}${want.year === NOW_YEAR ? '' : ` · ${yearText(want.year)}`}`;
  if (sky) {
    bodies = want.planets && !isMoved() ? bodiesAt(sky, want, fr, LON) : null;
    $('then').textContent = caption(sky, want, fr, con(), { eye: eyeNow(), bodies });
    $('vitals').innerHTML = vitals(sky, want, fr).map(([k, a, b]) => `<div><dt>${k}</dt><dd>${a}<small>${b}</small></dd></div>`).join('');
    card();
  }
  if (shownText !== String(want.feature)) {
    shownText = String(want.feature);
    $('what').textContent = F.what;
    $('text').textContent = F.text;
    $('facts').innerHTML = F.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  // The free space changes when a constellation opens or closes. It is measured again in `aim`, at the moment the
  // picture changes, not here: done at once, the old view jumped sideways before the new one came up.
  if (aloneKey !== shownAlone) { shownAlone = aloneKey; needPlace = true; }
  address();
  dirty = true;
}

let addressTimer = 0;
function address() {
  clearTimeout(addressTimer);
  addressTimer = setTimeout(() => {
    const q = new URLSearchParams(), c = want.cam, [m, d] = A.monthDay(want.day), two2 = (v) => String(v).padStart(2, '0');
    if (want.con) q.set('c', want.con);
    if (want.plate) q.set('p', '1');
    if (want.feature) q.set('f', want.feature);
    q.set('d', `${two2(m + 1)}-${two2(d)}`); q.set('h', String(Math.round((want.hour % 24) * 100) / 100)); q.set('lat', String(want.lat));
    if (want.year !== NOW_YEAR) q.set('y', String(Math.round(want.year)));
    if (spaceView()) { if (want.away > 0) q.set('away', String(Math.round(want.away))); if (want.kyr) q.set('kyr', String(Math.round(want.kyr))); }
    q.set('w', String(Math.round(c.fov)));
    if (!c.follow) { q.set(c.mode === 'ground' ? 'az' : 'ra', String(Math.round(A.wrap(c.lon)))); q.set(c.mode === 'ground' ? 'alt' : 'dec', String(Math.round(c.lat))); }
    const off = `${want.lines ? '' : 'l'}${want.names ? '' : 'n'}${c.mode === 'ground' || want.plate || F_CHART.has(want.feature) ? '' : 'g'}${want.daylight ? '' : 'd'}${want.planets ? '' : 'p'}`;
    if (off) q.set('off', off);
    if (want.borders) q.set('on', 'b');
    const url = new URL(location.href); url.search = q.toString();
    history.replaceState(null, '', url);
  }, 250);
}
const F_CHART = new Set(['zodiac', 'pole', 'depth', 'motion']);

// ---------- choosing ----------

/** Turn the view to a J2000 direction, keeping the kind of view. */
function lookAt(d, fov) {
  const c = want.cam;
  c.follow = null;
  if (c.mode === 'ground') { const [az, alt] = A.azAlt(A.apply(fr.JH, d)); c.lon = az; c.lat = clamp(alt, -60, 89); } else { const [ra, dec] = A.lonLat(d); c.lon = ra; c.lat = dec; }
  if (fov) c.fov = clamp(fov, FOV_LO, FOV_HI);
}
function select(id, fly = true) {
  const c = sky?.con(id);
  if (!c) return;
  want.con = c.id; star = -1;
  if (spaceView()) want.cam.fov = want.plate ? fitAlone(c) : fitFov(c);
  else if (fly && want.cam.follow !== 'sun' && want.feature !== 'pole') lookAt(c.center, Math.max(fitFov(c), want.cam.mode === 'ground' ? 58 : 0));
  render();
}
/** Open a constellation on its own: a chart of it, with everything else stepped back. */
function openAlone(id) {
  const c = sky?.con(id);
  if (!c) return;
  if (!want.plate) back = { feature: want.feature, cam: { ...want.cam } };
  Object.assign(want, { plate: true, feature: null, con: c.id, away: 0, kyr: 0 });
  playing = false; star = -1; tip.hidden = true;
  const [ra, dec] = A.lonLat(c.center);
  want.cam = { mode: 'chart', follow: 'con', lon: ra, lat: dec, fov: fitAlone(c) };
  render();
}
/** Back to the sky as it was, with the constellation still chosen. */
function closeAlone() {
  if (!want.plate) return;
  Object.assign(want, { plate: false, away: 0, kyr: 0 });
  if (back) { want.feature = back.feature; want.cam = { ...back.cam }; back = null; render(); } else {
    // Opened from a link: there is no earlier view, so stand on the ground and look at it.
    const c = con();
    setFeature(null);
    if (c && placeNow(c.center, want, fr).alt > 10) { lookAt(c.center, Math.max(fitFov(c), 58)); render(); }
  }
}
/** Choose a constellation the way the current view does: on its own, or as the figure a view off the Earth follows. */
const choose = (id) => (featureSpace() ? select(id) : openAlone(id));
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!viewMenu.hidden) openMenu(false); else if (want.plate) closeAlone(); });
$('back').addEventListener('click', closeAlone);

function setFeature(id) {
  const F = feature(id), was = want.feature;
  want.plate = false; back = null;
  want.feature = F.id; playing = false; star = -1;
  if (!spaceView()) { want.away = 0; want.kyr = 0; }
  const c = want.cam, north = want.lat >= 0;
  c.mode = F.cam.mode; c.follow = F.cam.follow ?? null;
  if (F.hour) want.hour = F.hour;
  if (c.mode === 'ground') {
    c.lon = F.cam.az === 'pole' ? (north ? 0 : 180) : F.cam.az === 'away' ? (north ? 180 : 0) : (north ? F.cam.az : A.wrap(F.cam.az + 180));
    c.lat = F.cam.alt === 'pole' ? clamp(Math.abs(want.lat), 22, 68) : F.cam.alt;
    c.fov = F.cam.fov;
  } else if (c.follow === 'con') {
    if (!want.con || (was !== 'depth' && was !== 'motion' && F.cam.con)) want.con = F.cam.con;
    c.fov = fitFov(sky.con(want.con));
  } else { if (F.cam.ra !== undefined) { c.lon = F.cam.ra; c.lat = F.cam.dec; } c.fov = F.cam.fov; }
  render();
}
/** Put a constellation where it is best seen: the evening it stands highest at 9 pm. The latitude is kept unless it barely rises there. */
function best() {
  const c = con();
  if (!c) return;
  if (spaceView() || want.feature === 'zodiac' || want.feature === 'pole') { want.feature = null; want.plate = false; back = null; want.away = 0; want.kyr = 0; }
  want.cam.mode = 'ground'; want.cam.follow = null; playing = false;
  want.day = bestDay(c.center, want.year); want.hour = 21;
  fr = frames(want);
  const p = placeNow(c.center, want, fr);
  if (p.top < 15) { want.lat = Math.round(clamp(p.dec + (p.dec > 0 ? -35 : 35), -90, 90)); fr = frames(want); }
  lookAt(c.center, Math.max(fitFov(c), 62));
  render();
}

$('best').addEventListener('click', best);
$('play').addEventListener('click', () => { playing = !playing; if (playing) restart(); render(); });
$('tonight').addEventListener('click', () => {
  Object.assign(want, { day: todayDay(), hour: 22, year: NOW_YEAR, away: 0, kyr: 0 });
  playing = false; render();
});
/** Play starts over when the slider is already at its end. */
function restart() {
  const d = feature(want.feature).dial;
  if (d === 'away' && want.away >= AWAY_HI - 1) want.away = 0;
  if (d === 'kyr' && want.kyr >= KYR - 0.5) want.kyr = -KYR;
  if (d === 'lat' && want.lat <= -89.5) want.lat = 90;
  if (d === 'year' && want.year >= YEAR_HI - 1) want.year = YEAR_LO;
}
const onInput = (id, set) => $(id).addEventListener('input', () => { playing = false; set(Number($(id).value)); render(); });
onInput('hour', (v) => { want.hour = v; });
onInput('day', (v) => { want.day = v; });
onInput('lat', (v) => { want.lat = v; try { localStorage.setItem('cosmodex.lat', String(v)); } catch { /* private mode */ } });
onInput('year', (v) => { want.year = Math.abs(v - NOW_YEAR) < 30 ? NOW_YEAR : v; });
onInput('away', (v) => { want.away = awayOf(v); });
onInput('kyr', (v) => { want.kyr = v; });
$('show').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const k = b.dataset.k;
  if (k === 'ground') {
    // The same direction stays in the middle; only what counts as "up" changes.
    const c = want.cam, d = centerJ();
    if (c.mode === 'ground') { c.mode = 'chart'; const [ra, dec] = A.lonLat(d); c.lon = ra; c.lat = dec; } else {
      if (F_CHART.has(want.feature)) want.feature = null;
      c.mode = 'ground'; c.follow = null; const [az, alt] = A.azAlt(A.apply(fr.JH, d)); c.lon = az; c.lat = clamp(alt, -30, 89);
    }
  } else want[k] = !want[k];
  render();
});

function allList() {
  const groups = Object.entries(ORIGINS).map(([key, o]) => {
    const list = sky.cons.filter((c) => c.by === key).sort((a, b) => a.name.localeCompare(b.name));
    return `<p class="groupName">${o.name} <span>${list.length}</span></p><p class="hint">${o.note}</p><div class="places">${list.map((c) => `<button type="button" data-id="${c.id}" aria-pressed="false" title="${c.name}: ${c.means}">${c.name}</button>`).join('')}</div>`;
  });
  $('allList').innerHTML = groups.join('');
}
$('allList').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b.dataset.id); });
// Pointing at a star in the list rings it on the sky.
$('cStars').addEventListener('pointerover', (e) => { const li = e.target.closest('li'); star = li ? Number(li.dataset.i) : -1; dirty = true; });
$('cStars').addEventListener('pointerleave', () => { star = -1; dirty = true; });
$('cSite').addEventListener('pointerover', (e) => { const li = e.target.closest('li'); hoverObject = li ? sky.objects.find((o) => o.id === li.dataset.id) : null; dirty = true; });
$('cSite').addEventListener('pointerleave', () => { hoverObject = null; dirty = true; });

// ---------- the sky ----------

const stage = $('stage'), ctx = stage.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: false });
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene(), flat = new THREE.Camera();

let W = 0, H = 0, dpr = 1;
const box = { cx: 0, cy: 0, U: 100, x0: 0, x1: 0, top: 0, bottom: 0 };
let keep = [];
// Where the picture is drawn now: it slides to the free space when that changes with the picture still showing.
const seat = { cx: 0, cy: 0, U: 0 };
// Whether the picture is drawn as one constellation on its own. It follows `want.plate`, but only once the view has
// changed kind, so the old view is not restyled for a moment on its way out.
let plateNow = false;
const up = $('up'), upG = up.getContext('2d'), depth = $('depth'), depthG = depth.getContext('2d');
const sized = new Map();
function fitCanvas(c, g) {
  const r = c.getBoundingClientRect(), key = `${Math.round(r.width)}x${Math.round(r.height)}x${dpr}`;
  if (!r.width || sized.get(c) === key) return;
  sized.set(c, key);
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function place(slide = false) {
  if (!slide) seat.U = 0;
  const dock = document.querySelector('.dock').getBoundingClientRect();
  let x0, x1, y0, y1;
  if (phone.matches) {
    const top = document.querySelector('.sheetTabs')?.getBoundingClientRect().bottom ?? 150;
    x0 = 0; x1 = W; y0 = top + 6; y1 = dock.top - 30;
  } else {
    // The sky has the window from the left text to the panel; with one constellation opened, from the window's edge.
    const ident = document.querySelector('.ident').getBoundingClientRect();
    x0 = want.plate ? ident.left : ident.right + 18;
    x1 = $('panel').getBoundingClientRect().left - 10;
    y0 = 20; y1 = dock.top - 30;
  }
  // Names on the sky keep out from under the title when it sits over the picture.
  keep = want.plate && !phone.matches ? [document.querySelector('.pages'), $('backRow'), $('name'), $('lit')].filter(Boolean).map((el) => { const r = el.getBoundingClientRect(); return [r.left - 8, r.top - 4, r.width + 16, r.height + 8]; }) : [];
  document.body.style.setProperty('--dockH', `${Math.round(dock.height)}px`);
  Object.assign(box, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x0, x1, top: y0, bottom: y1 + 8 });
  box.U = Math.max(60, Math.min((x1 - x0) / 2, (y1 - y0) / 2));
  fitCanvas(up, upG); fitCanvas(depth, depthG);
  dirty = true;
}
function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  place();
}
addEventListener('resize', resize);
phone.addEventListener('change', () => place());
new ResizeObserver(place).observe(up);
new ResizeObserver(place).observe(document.querySelector('.dock'));
// The title takes one line or two, and on a phone the sky starts under it.
new ResizeObserver(place).observe($('viewNav'));
$('all').addEventListener('toggle', () => { dirty = true; });

// The view: a direction in the middle (in the horizon's frame from the ground, among the stars when free of it)
// and a width in degrees across the free space. It glides to where the controls say.
const now = { mode: 'ground', c: A.unit(90 - want.cam.lon, want.cam.lat), logFov: log10(want.cam.fov) };
let fade = 1, view = null;
/** The direction the controls want in the middle, in the wanted mode's frame. */
function target() {
  const c = want.cam, who = con();
  if (c.follow === 'sun') return fr.sunJ;
  if (c.follow === 'con' && who) {
    if (want.feature === 'motion') return A.norm(who.stars.map((i) => A.seen(sky.S, i, eyeNow(), kyrNow())[0]).reduce((t, v) => [t[0] + v[0], t[1] + v[1], t[2] + v[2]], [0, 0, 0]));
    // Keep looking at one point in space: the figure's direction, at the middle distance of its stars.
    const ds = who.stars.filter((i) => !sky.S.far[i]).map((i) => sky.S.dist[i]).sort((a, b) => a - b), mid = ds[ds.length >> 1] ?? 100, eye = eyeNow();
    return A.norm(who.center.map((v, j) => v * mid - eye[j]));
  }
  return c.mode === 'ground' ? A.unit(90 - c.lon, c.lat) : A.unit(c.lon, c.lat);
}
/** The middle of the view as a J2000 direction. */
function centerJ() { return now.mode === 'ground' ? A.apply(A.transpose(fr.JH), now.c) : now.c; }
function snap() { now.mode = want.cam.mode; now.c = target(); now.logFov = log10(want.cam.fov); }

function aim(dt) {
  const ease = still ? 1 : 1 - Math.exp(-dt * 5.5), c = want.cam;
  let moving = false;
  if (now.mode !== c.mode) {
    fade -= dt * 5; moving = true;
    if (fade <= 0 || still) { fade = still ? 1 : 0; snap(); }
  } else {
    if (fade < 1) { fade = Math.min(1, fade + dt * 4); moving = true; }
    const t = target(), gap = A.sep(now.c, t);
    if (gap > 0.01) { now.c = A.norm(now.c.map((v, j) => v + (t[j] - v) * (gap > 150 ? 1 : ease))); moving = true; } else now.c = t;
    const lf = log10(c.fov);
    if (Math.abs(now.logFov - lf) > 1e-4) { now.logFov += (lf - now.logFov) * ease; moving = true; } else now.logFov = lf;
  }
  if (now.mode === c.mode) {
    if (needPlace) { needPlace = false; place(true); }
    plateNow = want.plate;
  }
  const kb = seat.U === 0 || still || fade < 0.05 ? 1 : ease;
  for (const k of ['cx', 'cy', 'U']) { if (Math.abs(box[k] - seat[k]) > 0.3) { seat[k] += (box[k] - seat[k]) * kb; moving = true; } else seat[k] = box[k]; }
  const [lon, lat] = A.lonLat(now.c), V = A.look(lon, lat), ground = now.mode === 'ground';
  const fov = 10 ** now.logFov, scale = A.scaleFor(fov, 2 * seat.U);
  view = { V, M: ground ? A.mul(V, fr.JH) : V, JH: fr.JH, scale, fov, ground, cx: seat.cx, cy: seat.cy };
  return moving;
}
/** The J2000 direction under a point of the screen. */
function dirAt(x, y) { return A.apply(A.transpose(view.M), A.unproject((x - view.cx) / view.scale, -(y - view.cy) / view.scale)); }
function screenOf(d) {
  const v = A.apply(view.M, d);
  if (v[2] < -0.9) return null;
  const k = 2 * view.scale / (1 + v[2]);
  return [view.cx + v[0] * k, view.cy - v[1] * k];
}

// ---------- pointing, turning, zooming ----------

const tip = $('tip');
/** What is under a point: an object of the site's, a star, and the constellation. */
function under(x, y) {
  const eye = eyeNow(), kyr = kyrNow(), moved = Math.hypot(...eye) > 0.01 || kyr !== 0, { S } = sky;
  let ob = null, od = 13;
  for (const o of sky.objects) { const p = sky.objectShown(o, kyr) ? screenOf(sky.objectDir(o, eye, kyr)) : null; if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < od) { od = d; ob = o; } }
  let wanderer = null;
  for (const b of bodies ?? []) if (b._at && Math.hypot(b._at[0] - x, b._at[1] - y) < b._r) wanderer = b;
  let st = -1, sd = 1e9;
  const here = dirAt(x, y), reach = Math.cos(Math.min(40, (10 ** now.logFov) / 12) * RAD), lim = Math.min(limitFor(view.fov), view.ground && want.daylight ? daylight(fr.sunAlt).limit : LIMIT);
  for (let i = 0; i < sky.n; i++) {
    const d = moved ? A.seen(S, i, eye, kyr)[0] : sky.dir(i);
    if (A.dot(d, here) < reach || S.mag[i] > lim) continue;
    const p = screenOf(d); if (!p) continue;
    // A brighter star wins over a slightly nearer faint one.
    const score = Math.hypot(p[0] - x, p[1] - y) + S.mag[i] * 1.4;
    if (score < sd && Math.hypot(p[0] - x, p[1] - y) < 14) { sd = score; st = i; }
  }
  const [ra, dec] = A.lonLat(here);
  if (wanderer) return { ob: null, star: -1, body: wanderer, con: sky.con(sky.find(ra, dec)), eye, kyr };
  return { ob, star: st, con: moved ? null : sky.con(sky.find(ra, dec)), eye, kyr };
}
function showTip(x, y, u) {
  let html = '';
  if (u.body) { const t = bodyText(sky, u.body); html = `<b>${t.name}</b>${t.lines.map((l) => `<span>${l}</span>`).join('')}<i>${t.note}</i>`; }
  else if (u.ob) html = `<b>${u.ob.name}</b><span>${u.ob.sub}</span><i>On this site: ${u.ob.links[0][1].toLowerCase().startsWith('inside') ? u.ob.links[0][1] : 'click for its pages'}</i>`;
  else if (u.star >= 0) { const t = starText(sky, u.star, u.eye, u.kyr); html = `<b>${t.name}</b>${t.also ? `<em>${t.also}</em>` : ''}${t.lines.map((l) => `<span>${l}</span>`).join('')}${t.meaning ? `<i>${t.meaning}</i>` : ''}`; }
  else if (u.con) html = `<b>${u.con.name}</b><span>${u.con.means}</span>${!featureSpace() && !(want.plate && u.con.id === want.con) ? '<i>Click to open it</i>' : ''}`;
  tip.hidden = !html;
  if (!html) return;
  tip.innerHTML = html;
  const r = tip.getBoundingClientRect();
  // Beside the pointer, and kept off the panel: it flips to the pointer's left where it would run under it.
  const right = phone.matches ? W - 8 : box.x1;
  tip.style.left = `${clamp(x + 16 + r.width > right ? x - 16 - r.width : x + 16, 8, W - r.width - 8)}px`; tip.style.top = `${clamp(y + 18, 8, H - r.height - 8)}px`;
}

/** Point out an object of the site's in the constellation's list. */
function flash(ob) {
  const li = ob && $('cSite').querySelector(`li[data-id="${ob.id}"]`);
  if (!li) return;
  li.classList.add('flash'); setTimeout(() => li.classList.remove('flash'), 1600);
  if (!phone.matches) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

const pointers = new Map();
let pinch = 0, travel = 0, hoverAt = null, tipTimer = 0;
function zoom(k) { want.cam.fov = clamp(want.cam.fov * k, FOV_LO, FOV_HI); now.logFov = log10(want.cam.fov); render(); }
stage.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); pinch = 0; travel = 0; tip.hidden = true; });
stage.addEventListener('pointermove', (e) => {
  const was = pointers.get(e.pointerId);
  if (!was) { if (e.pointerType === 'mouse') hoverAt = [e.clientX, e.clientY]; return; }
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(pinch / d);
    pinch = d; travel = 99;
    return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  travel += Math.abs(dx) + Math.abs(dy);
  if (travel < 5 || !view) return;
  // Dragging lets go of whatever the view was following, and turns it by as much as the pointer moved on the sky.
  const c = want.cam, k = 1 / (view.scale * RAD);
  if (c.follow) { const [lon, lat] = A.lonLat(now.c); c.follow = null; c.lon = c.mode === 'ground' ? 90 - lon : lon; c.lat = lat; }
  const turn = dx * k / Math.max(0.3, Math.cos(c.lat * RAD));
  c.lon = A.wrap(c.lon + (c.mode === 'ground' ? -turn : turn));
  c.lat = clamp(c.lat + dy * k, c.mode === 'ground' ? -40 : -89.5, 89.5);
  now.c = target();
  render();
});
stage.addEventListener('pointerup', (e) => {
  const had = pointers.delete(e.pointerId); pinch = 0;
  if (!had || travel >= 5 || !sky || !view) return;
  const u = under(e.clientX, e.clientY);
  const id = u.ob?.con ?? (u.star >= 0 && !u.ob ? sky.cons[sky.S.con[u.star]]?.id : null) ?? u.con?.id;
  // A click opens the constellation under it on its own. In the two views off the Earth it only changes which
  // figure the view follows, and a planet or the Moon is not a way into the constellation behind it.
  const opened = id && !u.body && !featureSpace() && !isMoved() && (id !== want.con || !want.plate);
  if (opened) openAlone(id);
  else if (id && id !== want.con && featureSpace() && (u.ob || u.star >= 0)) select(id, false);
  star = opened ? -1 : u.star;
  render();
  if (opened) { flash(u.ob); return; }
  if (u.ob || u.body || u.star >= 0 || e.pointerType !== 'mouse') {
    showTip(e.clientX, e.clientY, u);
    clearTimeout(tipTimer);
    if (e.pointerType !== 'mouse') tipTimer = setTimeout(() => { tip.hidden = true; }, 4000);
  }
  flash(u.ob);
});
stage.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); pinch = 0; });
stage.addEventListener('pointerleave', () => { hoverAt = null; if (hover || hoverBody) { hover = null; hoverBody = null; dirty = true; } tip.hidden = true; });
// A trackpad pinch arrives as a wheel event with ctrlKey set and much smaller numbers than a scroll.
stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(10 ** (clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.004 : 0.0012))); }, { passive: false });

// The chart of when it is up: drag to set the date and the hour together.
{
  let held = false;
  const move = (e) => { const r = up.getBoundingClientRect(), F = upFrame(r.width, r.height); playing = false; want.day = F.dayAt(e.clientX - r.left); want.hour = Math.round(F.hourAt(e.clientY - r.top) * 10) / 10; render(); };
  up.addEventListener('pointerdown', (e) => { held = true; up.setPointerCapture(e.pointerId); move(e); });
  up.addEventListener('pointermove', (e) => { if (held) move(e); });
  for (const type of ['pointerup', 'pointercancel']) up.addEventListener(type, () => { held = false; });
}

// ---------- the loop ----------

let last = 0, drawnDepth = '';
function frame(ms) { draw(ms); requestAnimationFrame(frame); }
function draw(ms) {
  const sec = ms / 1000, dt = Math.min(0.05, sec - last || 0.016);
  last = sec;
  if (!sky) return;
  if (playing) {
    const d = feature(want.feature).dial, rate = DIALS[d].rate * dt;
    if (d === 'hour') { want.hour += rate; if (want.hour >= 36) { want.hour -= 24; want.day = (want.day + 1) % 365; } }
    if (d === 'day') want.day = (want.day + rate) % 365;
    if (d === 'lat') { want.lat = Math.max(-90, want.lat - rate); if (want.lat <= -90) playing = false; }
    if (d === 'year') { want.year = Math.min(YEAR_HI, want.year + rate); if (want.year >= YEAR_HI) playing = false; }
    if (d === 'away') { want.away = awayOf(Math.min(1000, awayTo(want.away) + Math.max(1, rate * 1000))); if (want.away >= AWAY_HI - 0.5) playing = false; }
    if (d === 'kyr') { want.kyr = Math.min(KYR, want.kyr + rate); if (want.kyr >= KYR) playing = false; }
    render();
  }
  const moving = aim(dt), eye = eyeNow(), kyr = kyrNow(), light = view.ground && want.daylight ? daylight(fr.sunAlt) : { day: 0, twilight: 0, limit: LIMIT };
  body.update({ ...view, W, H, dpr, eye, kyr, ground: view.ground ? 1 : 0, sunH: fr.sunH, day: light.day, twilight: light.twilight, limit: Math.min(light.limit, limitFor(view.fov)), twinkle: still ? 0 : 1, time: sec % 1000, focus: plateNow && con() ? con().k : -1 });
  renderer.render(scene, flat);

  if (hoverAt && !pointers.size) {
    const u = under(hoverAt[0], hoverAt[1]);
    if ((u.con ?? null) !== hover) { hover = u.con ?? null; dirty = true; }
    if ((u.body ?? null) !== hoverBody) { hoverBody = u.body ?? null; dirty = true; }
    showTip(hoverAt[0], hoverAt[1], u);
    stage.style.cursor = u.ob || u.body || u.star >= 0 || u.con ? 'pointer' : '';
    hoverAt = null;
  }
  if (dirty || moving) {
    ctx.clearRect(0, 0, W, H);
    drawOverlay(ctx, {
      W, H, box, sky, s: want, fr, M: view.M, JH: fr.JH, scale: view.scale, fov: view.fov, ground: view.ground, eye, kyr,
      moved: Math.hypot(...eye) > 0.01 || kyr !== 0, sel: con(), hover: hover === con() ? null : hover, hoverObject, star, dayAmt: light.day, phone: phone.matches,
      bodies, hoverBody, limit: light.limit, plate: plateNow, keep, textRight: box.x0 - 70,
    });
    if (fade < 1) { ctx.fillStyle = `rgba(3,4,10,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
  }
  if (dirty) {
    dirty = false;
    const c = con(), ur = up.getBoundingClientRect(), dr = depth.getBoundingClientRect();
    if (c && ur.width) drawUp(upG, ur.width, ur.height, dpr, sky, c, want);
    const key = `${c?.id}|${Math.round(want.away)}|${dr.width}`;
    if (c && dr.width && key !== drawnDepth) { drawnDepth = key; drawDepth(depthG, dr.width, dr.height, sky, c, null); }
  }
}

// ---------- start ----------

resize();
render();
fadeWhenMore(document.querySelector('.about'));

fetch('skydata/stars.bin').then((r) => r.arrayBuffer()).then((buffer) => {
  sky = createSky(buffer);
  body = buildSky(scene, sky, () => { dirty = true; });
  allList();
  fr = frames(want);

  const q = new URLSearchParams(location.search), num = (k) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
  const dm = /^(\d\d)-(\d\d)$/.exec(q.get('d') ?? '');
  if (dm && +dm[1] >= 1 && +dm[1] <= 12) want.day = clamp(A.dayOf(+dm[1] - 1, +dm[2]), 0, 364);
  if (num('h') !== null) { const h = ((num('h') % 24) + 24) % 24; want.hour = h < 12 ? h + 24 : h; }
  if (num('lat') !== null) want.lat = clamp(num('lat'), -90, 90);
  if (num('y') !== null) want.year = clamp(num('y'), YEAR_LO, YEAR_HI);
  fr = frames(want);
  if (sky.con(q.get('c'))) want.con = q.get('c');
  if (FEATURES.some((f) => f.id === q.get('f'))) setFeature(q.get('f'));
  // A view that brings its own figure (Orion, the Great Bear) gives way to the one the link names.
  if (sky.con(q.get('c')) && want.con !== q.get('c')) { want.con = q.get('c'); if (spaceView()) want.cam.fov = fitFov(con()); }
  if (q.get('p') === '1' && want.con && !featureSpace()) { openAlone(want.con); back = null; }
  if (spaceView()) { if (num('away') !== null) want.away = clamp(num('away'), 0, AWAY_HI); if (num('kyr') !== null) want.kyr = clamp(num('kyr'), -KYR, KYR); }
  const off = q.get('off') ?? '';
  want.lines = !off.includes('l'); want.names = !off.includes('n'); want.daylight = !off.includes('d'); want.planets = !off.includes('p'); want.borders = (q.get('on') ?? '').includes('b');
  if (off.includes('g') && want.cam.mode === 'ground') want.cam.mode = 'chart';
  if (!want.con) {
    // Open on the best-known figure that is well up in the direction the view faces.
    const upNow = sky.cons.map((c) => ({ c, p: placeNow(c.center, want, fr) })).filter((x) => x.p.alt > 15 && sky.S.mag[x.c.brightest] < 2.6);
    const facing = upNow.filter((x) => Math.abs(A.fold(x.p.az - want.cam.lon)) < 50).sort((a, b) => sky.S.mag[a.c.brightest] - sky.S.mag[b.c.brightest])[0] ?? upNow[0];
    want.con = (FEATURES.find((f) => f.id === want.feature)?.cam.con) ?? facing?.c.id ?? 'UMa';
    if (want.cam.mode === 'chart' && !want.cam.follow && want.feature !== 'pole') { const [ra, dec] = A.lonLat(sky.con(want.con).center); want.cam.lon = ra; want.cam.lat = dec; }
  } else if (!want.plate && !q.has('f') && num('az') === null && num('ra') === null) lookAt(sky.con(want.con).center, Math.max(fitFov(sky.con(want.con)), 58));
  const c = want.cam;
  if (num('w') !== null) c.fov = clamp(num('w'), FOV_LO, FOV_HI);
  if (c.mode === 'ground' && num('az') !== null) { c.follow = null; c.lon = num('az'); c.lat = clamp(num('alt') ?? c.lat, -40, 89.5); }
  if (c.mode === 'chart' && num('ra') !== null) { c.follow = null; c.lon = num('ra'); c.lat = clamp(num('dec') ?? 0, -89.5, 89.5); }
  snap();
  render();
});
requestAnimationFrame(frame);

window.__sky = {
  set(o) { const { cam, feature: f, con: c, ...rest } = o; if (f !== undefined) setFeature(f); Object.assign(want, rest); if (c) select(c); if (cam) Object.assign(want.cam, cam); render(); },
  select, setFeature, best, open: openAlone, close: closeAlone,
  get state() { return { ...want, cam: { ...want.cam }, playing, star, when: whenText(want), sunAlt: fr.sunAlt }; },
  get view() { return view; },
  get sky() { return sky; },
  get body() { return body; },
  get bodies() { return bodies; },
  renderer,
  /** Skip the glide and the fade: be where the controls say, now. */
  jump() { snap(); fade = 1; seat.U = 0; dirty = true; },
  /** Draw one frame by hand (the preview pane's own frames can stall). */
  frame: draw,
};
