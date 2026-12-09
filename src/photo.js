// Real photographs beside the models: a small thumbnail that opens a full
// view with what the picture shows, how it was taken and who took it.
// Pages put thumbHtml(id) wherever they want one; a click anywhere on a
// [data-photo] element opens the viewer. Styles are in photo.css, which each
// page that uses this links from its HTML.

import { PHOTOS, photoSrc, thumbSrc } from './data/photos.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** A thumbnail button for one photo. */
export function thumbHtml(id, cls = '') {
  const p = PHOTOS[id];
  if (!p) return '';
  const focus = p.focus ? ` style="object-position:${p.focus}"` : '';
  // An object with more than one picture is drawn as a small stack.
  if (p.also) cls += ' many';
  return `<button type="button" class="photoThumb ${cls}" data-photo="${id}" aria-label="Photograph of ${esc(p.name)}" title="Photograph of ${esc(p.name)}"><img src="${thumbSrc(id)}" alt=""${focus} loading="lazy" decoding="async"></button>`;
}

/** A row of labeled thumbnails: items are [id, label]. */
export function stripHtml(items) {
  return items.map(([id, label]) => `<figure>${thumbHtml(id)}<figcaption>${label}</figcaption></figure>`).join('');
}

let view, opener = null;

function build() {
  view = document.createElement('div');
  view.className = 'photoView';
  view.hidden = true;
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-labelledby', 'pvName');
  view.innerHTML = `
    <div class="pvImg"><img alt=""></div>
    <div class="pvText">
      <p class="pvKicker">Through a telescope</p>
      <div class="pvAlt" role="group" aria-label="Other pictures of the same object"></div>
      <h2 id="pvName"></h2>
      <p class="pvSee"></p>
      <dl class="pvFacts"></dl>
      <p class="pvCredit"></p>
    </div>
    <button type="button" class="pvClose" aria-label="Close the photograph">
      <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2,2L12,12M12,2L2,12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>`;
  document.body.append(view);
  view.querySelector('.pvClose').addEventListener('click', close);
  view.querySelector('.pvAlt').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-alt]');
    if (b && b.getAttribute('aria-pressed') !== 'true') { show(b.dataset.alt); view.querySelector('.pvAlt [aria-pressed="true"]').focus(); }
  });
  // A click on the dark around the picture closes it; a click on the picture or the text does not.
  view.addEventListener('click', (e) => { if (e.target === view || e.target.classList.contains('pvImg')) close(); });
  view.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    // Keep keyboard focus inside while it is open.
    if (e.key === 'Tab') {
      const f = [...view.querySelectorAll('a[href], button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

let group = [];

export function openPhoto(id) {
  const p = PHOTOS[id];
  if (!p) return;
  if (!view) build();
  opener = document.activeElement;
  // The pictures of one object: the one asked for first, then its others.
  group = [id, ...(p.also || [])].filter((k) => PHOTOS[k]);
  show(id);
  view.hidden = false;
  document.documentElement.classList.add('photoOpen');
  view.querySelector('.pvClose').focus();
}

function show(id) {
  const p = PHOTOS[id];
  const box = view.querySelector('.pvImg'), img = box.querySelector('img');
  // The thumbnail stands in until the full picture arrives.
  box.style.backgroundImage = `url("${thumbSrc(id)}")`;
  img.classList.remove('in');
  // Once the picture has faded in, the stand-in goes: a thumbnail cropped to a different shape (the panorama's)
  // would otherwise show above and below it.
  const src = photoSrc(id);
  const shown = () => {
    img.classList.add('in');
    setTimeout(() => { if (img.getAttribute('src') === src) box.style.backgroundImage = 'none'; }, 350);
  };
  img.onload = shown;
  img.src = src;
  // The same picture again may not fire another load.
  if (img.complete && img.naturalWidth) shown();
  img.alt = `${p.name}: ${p.light}`;
  view.querySelector('#pvName').textContent = p.name;
  view.querySelector('.pvSee').textContent = p.see;
  view.querySelector('.pvFacts').innerHTML = [[p.widthLabel || 'Width of the picture', p.width], ['Light', p.light], ['Taken with', p.taken]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  view.querySelector('.pvCredit').innerHTML = `Credit: ${esc(p.credit)}. ${p.license.before}<a href="${p.license.url}" target="_blank" rel="noopener">${p.license.name}</a>; resized here. <a href="${p.source}" target="_blank" rel="noopener">The original</a>.`;
  const alt = view.querySelector('.pvAlt');
  alt.hidden = group.length < 2;
  alt.innerHTML = group.length < 2 ? '' : group.map((k) => `<button type="button" data-alt="${k}" aria-pressed="${k === id}">${esc(PHOTOS[k].by || PHOTOS[k].name)}</button>`).join('');
}

function close() {
  view.hidden = true;
  document.documentElement.classList.remove('photoOpen');
  opener?.focus?.();
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-photo]');
  if (!t) return;
  e.stopPropagation();
  openPhoto(t.dataset.photo);
});
