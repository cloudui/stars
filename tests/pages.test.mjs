// The site's own bookkeeping: every page is listed everywhere it should be, and every link and photo leads somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { ROOT, load, loadSky, read } from './help.mjs';

const at = (p) => new URL(p, ROOT);
const { PAGES } = await import(at('site.js'));
const { CARDS, GROUPS_OF_PAGES } = await load('landing/content.js');
const { PHOTOS, photoSrc, thumbSrc } = await load('data/photos.js');
const walk = (dir) => readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
const html = readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const code = [...html, ...walk('src/').filter((f) => /\.(js|css)$/.test(f)), 'site.js'];

test('every page is in site.js, the sitemap, the nav and the cards', () => {
  assert.deepEqual(html.slice().sort(), Object.keys(PAGES).sort());
  const map = read('public/sitemap.xml'), nav = JSON.stringify(GROUPS_OF_PAGES), cards = CARDS.map((c) => c.href);
  for (const [file, p] of Object.entries(PAGES)) {
    const src = read(file);
    assert.ok(src.includes('<!-- head -->') && src.includes('<!-- nav -->'), `${file} is missing a marker`);
    assert.ok(map.includes(`https://stars.echen.io/${p.path}<`), `${file} is not in public/sitemap.xml`);
    for (const css of p.css) assert.ok(existsSync(at(css.slice(1))), `${file}: no stylesheet ${css}`);
    if (['', 'about'].includes(p.path)) continue;
    assert.ok(nav.includes(`"${p.path}"`), `${p.path} is not in GROUPS_OF_PAGES`);
    assert.ok(cards.includes(p.path), `${p.path} has no card`);
    assert.ok(existsSync(at(`public/og/${p.path}.jpg`)), `${p.path} has no preview image: run node scripts/og.mjs`);
  }
});

test('links to a star, pair, cluster or other example name one that exists', async () => {
  const ids = async (f, key) => new Set((await load(f))[key].map((x) => x.id));
  const known = {
    'star?star': await ids('data/index.js', 'STARS'), 'binary?pair': await ids('binary/model.js', 'PAIRS'), 'cluster?c': await ids('cluster/model.js', 'REAL'),
    'remnants?r': await ids('remnants/model.js', 'EXAMPLES'), 'galaxies?g': await ids('galaxies/model.js', 'REAL'), 'active?r': await ids('active/model.js', 'REAL'),
    'mergers?r': await ids('mergers/model.js', 'REAL'), 'sun?r': await ids('sun/model.js', 'REAL'), 'moon?r': await ids('moon/model.js', 'REAL'),
    'constellations?c': new Set((await loadSky()).sky.cons.map((c) => c.id)),
  };
  const bad = [];
  for (const f of code) for (const [all, key, id] of read(f).matchAll(/\b([a-z]+\?[a-z]+)=([\w-]+)(?!\$)/g)) if (known[key] && !known[key].has(id)) bad.push(`${f}: ${all}`);
  assert.deepEqual(bad, []);
});

test('links between pages leave off .html', () => {
  const bad = code.flatMap((f) => [...read(f).matchAll(/href=["'](?:\.?\/)?[a-z]+\.html[^"']*/g)].map((m) => `${f}: ${m[0]}`));
  assert.deepEqual(bad, []);
});

test('every photo has its files, a credit, and a sensible size', () => {
  const file = (src) => at(`public/${src.replace(/^\.?\//, '')}`);
  for (const id of Object.keys(PHOTOS)) {
    assert.ok(PHOTOS[id].credit, `${id} has no credit`);
    for (const src of [photoSrc(id), thumbSrc(id)]) assert.ok(existsSync(file(src)), `${id}: no file ${src}`);
    const kb = statSync(file(photoSrc(id))).size / 1024;
    assert.ok(kb < 1200, `${id} is ${Math.round(kb)} KB; aim for about 400`);
  }
});

test('American spelling', () => {
  // The Third Reference Catalogue of Bright Galaxies is a title, and keeps its own.
  const british = /\b(?:colour|centre[ds]?|grey|kilomet(?:re|res)|crystallis\w*|ionis\w*|analys(?:e|ed|es)|neighbour\w*|metres?|favour\w*|catalogue[ds]?)\b/gi;
  const bad = code.flatMap((f) => [...read(f).replaceAll('Reference Catalogue', '').matchAll(british)].map((m) => `${f}: ${m[0]}`));
  assert.deepEqual(bad, []);
});
