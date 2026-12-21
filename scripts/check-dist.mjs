// Checks the built pages in dist/: markers filled in, stylesheets in the order site.js lists them, files all there.
import { existsSync, readFileSync } from 'node:fs';
import { PAGES } from '../site.js';

const root = new URL('../', import.meta.url), bad = [];
const read = (p) => readFileSync(new URL(p, root), 'utf8');

for (const [file, page] of Object.entries(PAGES)) {
  if (!existsSync(new URL(`dist/${file}`, root))) { bad.push(`${file} was not built`); continue; }
  const html = read(`dist/${file}`);
  for (const mark of ['<!-- head -->', '<!-- nav -->', '<!-- cards -->', '<!-- stars -->']) if (html.includes(mark)) bad.push(`${file}: ${mark} was not filled in`);
  for (const [, href] of html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)) if (!existsSync(new URL(`dist/${href}`, root))) bad.push(`${file}: no file ${href}`);

  // Each stylesheet builds on the ones listed before it, so they have to load in that order. A listed
  // stylesheet is recognized in the build as the linked file that has the most of the names only it uses.
  const links = [...html.matchAll(/<link[^>]+href="\.\/(assets\/[^"]+\.css)"/g)].map((m) => names(read(`dist/${m[1]}`)));
  let last = -1;
  for (const css of page.css) {
    const mine = onlyIn(css);
    if (!mine.length) continue; // nothing to recognize it by
    const found = links.map((l) => mine.filter((n) => l.has(n)).length), most = Math.max(0, ...found), at = found.indexOf(most);
    if (most < mine.length / 2) { bad.push(`${file}: ${css} is not in the built page`); continue; }
    if (at < last) bad.push(`${file}: ${css} loads before a stylesheet it builds on`);
    last = Math.max(last, at);
  }
}

/** The class and id names a stylesheet uses. */
function names(text) {
  return new Set(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, '{}').match(/[.#][A-Za-z][\w-]*/g) ?? []);
}

/** The names only this stylesheet uses. */
function onlyIn(css) {
  const others = new Set(['/src/style.css', ...Object.values(PAGES).flatMap((p) => p.css)].filter((f) => f !== css).flatMap((f) => [...names(read(f.slice(1)))]));
  return [...names(read(css.slice(1)))].filter((n) => !others.has(n));
}

if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`${Object.keys(PAGES).length} built pages are complete.`);
